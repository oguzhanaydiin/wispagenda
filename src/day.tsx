import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { applyBackup, parseBackup, wipeDevice, type BackupFile } from "./backup";
import { todayKey } from "./desk";
import {
  canPlantSeries,
  emptyDay,
  isDayKey,
  knownSpaces,
  loadDays,
  renameSpace,
  sameWeekdayKeys,
  saveDays,
  shiftKey,
  weeklyLimit,
  type SavedDay,
} from "./days";
import { fireDueReminders, remindersEnabled } from "./notify";
import { looseTasks, todayBlocks, type Block, type BlockKind, type BlockRepeat, type BlockStatus, type Task } from "./sample";
import { rangeFrom, toMinutes, useMinuteClock } from "./time";

type ScheduleInput = {
  title: string;
  space?: string;
  start: string;
  end: string;
  kind: BlockKind;
  taskId?: string;
  date?: string;
  repeat?: BlockRepeat | "";
};

type BlockInput = {
  title: string;
  start: string;
  end: string;
  kind: BlockKind;
  space?: string;
  date?: string;
  repeat?: BlockRepeat | "";
};

type DayValue = {
  blocks: Block[];
  tasks: Task[];
  days: Record<string, SavedDay>;
  now: Date;
  date: string;
  isToday: boolean;
  selectDate: (key: string) => void;
  previous: () => void;
  next: () => void;
  goToday: () => void;
  setStatus: (id: string, status: BlockStatus, onDate?: string) => void;
  addTask: (title: string, space?: string, date?: string) => void;
  updateTask: (id: string, input: { title: string; space?: string; date?: string }) => boolean;
  removeTask: (id: string) => void;
  setTaskStatus: (id: string) => void;
  moveTask: (id: string, date: string) => boolean;
  schedule: (input: ScheduleInput) => boolean;
  updateBlock: (id: string, input: BlockInput) => boolean;
  removeBlock: (id: string, scope?: "this" | "future") => void;
  spaces: string[];
  replaceSpace: (from: string, to: string) => boolean;
  dataRevision: number;
  wipeAll: () => void;
  importBackup: (raw: string) => void;
};

const DayContext = createContext<DayValue | null>(null);

function seedToday(days: Record<string, SavedDay>, today: string) {
  // Sample only on a blank device. Once any day exists (even empty after wipe), leave it alone.
  if (Object.keys(days).length > 0) return days;
  return {
    [today]: {
      blocks: todayBlocks.map((block) => ({ ...block })),
      tasks: looseTasks.map((task) => ({ ...task })),
    },
  };
}

export function DayProvider({ children }: { children: ReactNode }) {
  const now = useMinuteClock();
  const today = todayKey(now);
  const [date, setDate] = useState(() => todayKey());
  const [days, setDays] = useState(() => {
    const today = todayKey();
    return extendWeeklySeries(seedToday(loadDays(), today), today);
  });
  const [dataRevision, setDataRevision] = useState(0);
  const current = days[date] ?? emptyDay();
  const weeklyAnchor = date > today ? date : today;
  const seenToday = useRef(today);

  useEffect(() => {
    const previous = seenToday.current;
    seenToday.current = today;
    if (previous === today) return;
    setDate((current) => (current === previous ? today : current));
  }, [today]);

  useEffect(() => {
    setDays((all) => extendWeeklySeries(all, weeklyAnchor));
  }, [weeklyAnchor]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        saveDays(days);
      } catch {
        // The clock is small. A failed write leaves the open day in memory.
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [days]);

  useEffect(() => {
    const tick = () => {
      if (!remindersEnabled()) return;
      void fireDueReminders(days, todayKey(new Date()), new Date());
    };
    tick();
    const timer = window.setInterval(tick, 15_000);
    return () => window.clearInterval(timer);
  }, [days]);

  function change(recipe: (day: SavedDay) => SavedDay) {
    setDays((all) => ({ ...all, [date]: recipe(all[date] ?? emptyDay()) }));
  }

  const value: DayValue = {
    blocks: current.blocks,
    tasks: current.tasks,
    days,
    spaces: knownSpaces(days),
    now,
    date,
    isToday: date === today,
    selectDate(key) {
      setDate(key);
    },
    previous() {
      setDate((current) => shiftKey(current, -1));
    },
    next() {
      setDate((current) => shiftKey(current, 1));
    },
    goToday() {
      setDate(todayKey());
    },
    setStatus(id, status, onDate) {
      const target = picked(onDate, date);
      setDays((all) => {
        const day = all[target] ?? emptyDay();
        if (!day.blocks.some((item) => item.id === id)) return all;
        return {
          ...all,
          [target]: {
            ...day,
            blocks: day.blocks.map((item) =>
              item.id === id ? { ...item, status: item.status === status ? undefined : status } : item,
            ),
          },
        };
      });
    },
    addTask(title, space = "", toDate) {
      const trimmed = title.trim();
      if (!trimmed) return;
      const target = picked(toDate, date);
      const task: Task = { id: crypto.randomUUID(), title: trimmed, space };
      setDays((all) => {
        const there = all[target] ?? emptyDay();
        return { ...all, [target]: { ...there, tasks: [...there.tasks, task] } };
      });
    },
    updateTask(id, input) {
      const title = input.title.trim();
      if (!title) return false;
      const source = days[date] ?? emptyDay();
      const existing = source.tasks.find((item) => item.id === id);
      if (!existing) return false;
      const target = picked(input.date, date);
      const next: Task = {
        ...existing,
        title,
        space: input.space !== undefined ? input.space.trim() : existing.space,
      };
      setDays((all) => {
        const from = all[date] ?? emptyDay();
        if (!from.tasks.some((item) => item.id === id)) return all;
        if (target === date) {
          return {
            ...all,
            [date]: {
              ...from,
              tasks: from.tasks.map((item) => (item.id === id ? next : item)),
            },
          };
        }
        const there = all[target] ?? emptyDay();
        return {
          ...all,
          [date]: { ...from, tasks: from.tasks.filter((item) => item.id !== id) },
          [target]: { ...there, tasks: [...there.tasks.filter((item) => item.id !== id), next] },
        };
      });
      return true;
    },
    removeTask(id) {
      change((day) => ({ ...day, tasks: day.tasks.filter((item) => item.id !== id) }));
    },
    setTaskStatus(id) {
      change((day) => ({
        ...day,
        tasks: day.tasks.map((item) =>
          item.id === id ? { ...item, status: item.status === "done" ? undefined : "done" } : item,
        ),
      }));
    },
    moveTask(id, toDate) {
      if (!isDayKey(toDate)) return false;
      const source = days[date] ?? emptyDay();
      if (!source.tasks.some((item) => item.id === id)) return false;
      if (toDate === date) return true;
      setDays((all) => {
        const from = all[date] ?? emptyDay();
        const task = from.tasks.find((item) => item.id === id);
        if (!task) return all;
        const there = all[toDate] ?? emptyDay();
        return {
          ...all,
          [date]: { ...from, tasks: from.tasks.filter((item) => item.id !== id) },
          [toDate]: { ...there, tasks: [...there.tasks.filter((item) => item.id !== id), task] },
        };
      });
      return true;
    },
    schedule(input) {
      const span = rangeFrom(input.start, input.end);
      const title = input.title.trim();
      if (!span || !title) return false;
      const target = picked(input.date, date);
      const weekly = input.repeat === "weekly";
      const seriesId = weekly ? crypto.randomUUID() : undefined;
      const base: Omit<Block, "id"> = {
        ...span,
        title,
        space: input.space ?? "",
        kind: input.kind,
        ...(weekly ? { repeat: "weekly" as const, seriesId } : {}),
      };
      setDays((all) => {
        const source = all[date] ?? emptyDay();
        const tasks = input.taskId ? source.tasks.filter((item) => item.id !== input.taskId) : source.tasks;
        let next = { ...all, [date]: { ...source, tasks } };
        if (weekly && seriesId) {
          next = plantWeekly(next, target, base, seriesId);
        } else {
          const block: Block = { id: crypto.randomUUID(), ...base };
          const there = next[target] ?? emptyDay();
          next = { ...next, [target]: withBlock(there, block) };
        }
        return weekly ? extendWeeklySeries(next, target > today ? target : today) : next;
      });
      return true;
    },
    updateBlock(id, input) {
      const span = rangeFrom(input.start, input.end);
      const title = input.title.trim();
      if (!span || !title) return false;
      const source = days[date] ?? emptyDay();
      const existing = source.blocks.find((item) => item.id === id);
      if (!existing) return false;
      const target = picked(input.date, date);
      const space = input.space !== undefined ? input.space.trim() : existing.space;
      const weekly = input.repeat === "weekly";
      const seriesId = weekly ? existing.seriesId ?? crypto.randomUUID() : undefined;
      const patch = { ...span, title, space, kind: input.kind };

      setDays((all) => {
        const from = all[date] ?? emptyDay();
        if (!from.blocks.some((item) => item.id === id)) return all;

        // Same-day edit of an existing weekly series: update this day and future.
        if (weekly && existing.seriesId && target === date) {
          return extendWeeklySeries(
            patchWeeklyFuture(all, target, existing.seriesId, patch),
            target > today ? target : today,
          );
        }

        // Turning weekly on (or moving while weekly): drop this occurrence, plant a fresh series.
        if (weekly && seriesId) {
          const cleared = {
            ...all,
            [date]: { ...from, blocks: from.blocks.filter((item) => item.id !== id) },
          };
          return extendWeeklySeries(
            plantWeekly(cleared, target, { ...patch, repeat: "weekly", seriesId }, seriesId),
            target > today ? target : today,
          );
        }

        // One-off edit (also detaches from a series).
        const detached: Block = { ...existing, ...patch };
        delete detached.repeat;
        delete detached.seriesId;
        if (target === date) return { ...all, [date]: withBlock(from, detached) };
        const there = all[target] ?? emptyDay();
        return {
          ...all,
          [date]: { ...from, blocks: from.blocks.filter((item) => item.id !== id) },
          [target]: withBlock(there, detached),
        };
      });
      return true;
    },
    removeBlock(id, scope = "this") {
      const day = days[date] ?? emptyDay();
      const block = day.blocks.find((item) => item.id === id);
      if (!block) return;
      if (block.repeat === "weekly" && block.seriesId) {
        const seriesId = block.seriesId;
        setDays((all) =>
          scope === "future" ? endWeeklyFrom(all, date, seriesId) : skipWeeklyOn(all, date, seriesId, id),
        );
        return;
      }
      change((current) => ({ ...current, blocks: current.blocks.filter((item) => item.id !== id) }));
    },
    replaceSpace(from, to) {
      const next = renameSpace(days, from, to);
      if (next === days) return false;
      setDays(next);
      setDataRevision((value) => value + 1);
      return true;
    },
    dataRevision,
    wipeAll() {
      wipeDevice();
      const today = todayKey();
      const empty = { [today]: emptyDay() };
      try {
        saveDays(empty);
      } catch {
        // Memory still clears even if storage rejects the write.
      }
      setDays(empty);
      setDate(today);
      setDataRevision((value) => value + 1);
    },
    importBackup(raw) {
      const backup: BackupFile = parseBackup(raw);
      const next = extendWeeklySeries(applyBackup(backup), todayKey());
      setDays(next);
      setDate(todayKey());
      setDataRevision((value) => value + 1);
    },
  };

  return <DayContext.Provider value={value}>{children}</DayContext.Provider>;
}

export function useDay() {
  const value = useContext(DayContext);
  if (!value) throw new Error("useDay must be used inside DayProvider");
  return value;
}

function picked(key: string | undefined, fallback: string) {
  return key && isDayKey(key) ? key : fallback;
}

function withBlock(day: SavedDay, block: Block) {
  return {
    ...day,
    blocks: [...day.blocks.filter((item) => item.id !== block.id), block].sort(
      (a, b) => toMinutes(a.time) - toMinutes(b.time),
    ),
  };
}

function plantWeekly(
  days: Record<string, SavedDay>,
  start: string,
  template: Omit<Block, "id" | "status">,
  seriesId: string,
) {
  let next = { ...days };
  for (const key of sameWeekdayKeys(start)) {
    const day = next[key] ?? emptyDay();
    const cleaned = { ...day, blocks: day.blocks.filter((item) => item.seriesId !== seriesId) };
    if (!canPlantSeries(next, key, seriesId)) {
      next = { ...next, [key]: cleaned };
      continue;
    }
    const block: Block = {
      id: crypto.randomUUID(),
      time: template.time,
      end: template.end,
      title: template.title,
      space: template.space,
      kind: template.kind,
      repeat: "weekly",
      seriesId,
    };
    next = { ...next, [key]: withBlock(cleaned, block) };
  }
  return next;
}

function patchWeeklyFuture(
  days: Record<string, SavedDay>,
  fromDay: string,
  seriesId: string,
  patch: { title: string; time: string; end: string; kind: BlockKind; space: string },
) {
  let next: Record<string, SavedDay> = { ...days };
  for (const [key, day] of Object.entries(days)) {
    if (key < fromDay) continue;
    let touched = false;
    const blocks = day.blocks.map((item) => {
      if (item.seriesId !== seriesId) return item;
      touched = true;
      return { ...item, ...patch, repeat: "weekly" as const, seriesId };
    });
    if (!touched) continue;
    next[key] = {
      ...day,
      blocks: [...blocks].sort((a, b) => toMinutes(a.time) - toMinutes(b.time)),
    };
  }
  return plantWeekly(next, fromDay, { ...patch, repeat: "weekly", seriesId }, seriesId);
}

function extendWeeklySeries(days: Record<string, SavedDay>, anchor: string) {
  const limit = weeklyLimit(anchor);
  const latest = new Map<string, { key: string; block: Block }>();
  for (const [key, day] of Object.entries(days)) {
    for (const block of day.blocks) {
      if (block.repeat !== "weekly" || !block.seriesId) continue;
      const current = latest.get(block.seriesId);
      if (!current || key > current.key) latest.set(block.seriesId, { key, block });
    }
  }

  let next = days;
  for (const { key: last, block } of latest.values()) {
    const seriesId = block.seriesId;
    if (!seriesId) continue;
    let cursor = shiftKey(last, 7);
    while (cursor <= limit) {
      if (next === days) next = { ...days };
      const day = next[cursor] ?? emptyDay();
      if (canPlantSeries(next, cursor, seriesId) && !day.blocks.some((item) => item.seriesId === seriesId)) {
        const planted: Block = {
          id: crypto.randomUUID(),
          time: block.time,
          end: block.end,
          title: block.title,
          space: block.space,
          kind: block.kind,
          repeat: "weekly",
          seriesId,
        };
        next = { ...next, [cursor]: withBlock(day, planted) };
      }
      cursor = shiftKey(cursor, 7);
    }
  }
  return next;
}

function skipWeeklyOn(days: Record<string, SavedDay>, key: string, seriesId: string, id: string) {
  const day = days[key] ?? emptyDay();
  const skipped = [...new Set([...(day.skipped ?? []), seriesId])];
  return {
    ...days,
    [key]: {
      ...day,
      skipped,
      blocks: day.blocks.filter((item) => item.id !== id),
    },
  };
}

function endWeeklyFrom(days: Record<string, SavedDay>, fromDay: string, seriesId: string) {
  const next: Record<string, SavedDay> = { ...days };
  for (const [key, day] of Object.entries(days)) {
    if (key < fromDay) continue;
    const blocks = day.blocks.filter((item) => item.seriesId !== seriesId);
    const ended = key === fromDay ? [...new Set([...(day.ended ?? []), seriesId])] : day.ended;
    next[key] = ended ? { ...day, blocks, ended } : { ...day, blocks };
  }
  const here = next[fromDay] ?? emptyDay();
  if (!here.ended?.includes(seriesId)) {
    next[fromDay] = { ...here, ended: [...(here.ended ?? []), seriesId] };
  }
  return next;
}
