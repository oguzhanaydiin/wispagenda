import type { Block, Task } from "./sample";

export type SavedDay = {
  blocks: Block[];
  tasks: Task[];
  skipped?: string[];
  ended?: string[];
};

const storageKey = "wispagenda-days";

export function emptyDay(): SavedDay {
  return { blocks: [], tasks: [] };
}

export function readSavedDay(day: SavedDay | undefined): SavedDay | null {
  if (!day || !Array.isArray(day.blocks) || !Array.isArray(day.tasks)) return null;
  const next: SavedDay = { blocks: day.blocks, tasks: day.tasks };
  const skipped = readIds(day.skipped);
  const ended = readIds(day.ended);
  if (skipped.length) next.skipped = skipped;
  if (ended.length) next.ended = ended;
  return next;
}

export function seriesEnded(days: Record<string, SavedDay>, seriesId: string, key: string) {
  for (const [dayKey, day] of Object.entries(days)) {
    if (dayKey <= key && day.ended?.includes(seriesId)) return true;
  }
  return false;
}

export function canPlantSeries(days: Record<string, SavedDay>, key: string, seriesId: string) {
  if (seriesEnded(days, seriesId, key)) return false;
  return !days[key]?.skipped?.includes(seriesId);
}

export function loadDays(): Record<string, SavedDay> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const saved = JSON.parse(raw) as Record<string, SavedDay>;
    const days: Record<string, SavedDay> = {};
    for (const [key, day] of Object.entries(saved)) {
      const savedDay = readSavedDay(day);
      if (!savedDay) continue;
      days[key] = savedDay;
    }
    return days;
  } catch {
    return {};
  }
}

export function saveDays(days: Record<string, SavedDay>) {
  localStorage.setItem(storageKey, JSON.stringify(days));
}

export function clearDays() {
  localStorage.removeItem(storageKey);
}

export function isDayKey(key: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return false;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

export function shiftKey(key: string, amount: number) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + amount);
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${nextMonth}-${nextDay}`;
}

/** Same weekday including the start day, for weekly recurring blocks. */
export const weeklyHorizon = 8;

export function sameWeekdayKeys(start: string, count = weeklyHorizon) {
  return Array.from({ length: count }, (_, index) => shiftKey(start, index * 7));
}

/** Last day a weekly series should already cover from this anchor. */
export function weeklyLimit(anchor: string) {
  return shiftKey(anchor, (weeklyHorizon - 1) * 7);
}

export function formatDay(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function weekOf(selected: string) {
  const [year, month, day] = selected.split("-").map(Number);
  const start = new Date(year, month - 1, day);
  const weekday = start.getDay();
  start.setDate(start.getDate() + (weekday === 0 ? -6 : 1 - weekday));
  return Array.from({ length: 7 }, (_, index) => shiftKey(toKey(start), index));
}

export function knownSpaces(days: Record<string, SavedDay>) {
  const seen = new Map<string, string>();
  for (const day of Object.values(days)) {
    for (const block of day.blocks) rememberSpace(seen, block.space);
    for (const task of day.tasks) rememberSpace(seen, task.space);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }));
}

export type SearchHit =
  | {
      id: string;
      kind: "block";
      day: string;
      title: string;
      space: string;
      time: string;
      end: string;
      tag: Block["kind"];
      status?: Block["status"];
    }
  | {
      id: string;
      kind: "task";
      day: string;
      title: string;
      space: string;
      status?: Task["status"];
    };

export function searchDays(days: Record<string, SavedDay>, query: string): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const hits: SearchHit[] = [];
  for (const [day, saved] of Object.entries(days)) {
    for (const block of saved.blocks) {
      if (!matches(needle, block.title, block.space)) continue;
      hits.push({
        id: block.id,
        kind: "block",
        day,
        title: block.title,
        space: block.space,
        time: block.time,
        end: block.end,
        tag: block.kind,
        status: block.status,
      });
    }
    for (const task of saved.tasks) {
      if (!matches(needle, task.title, task.space)) continue;
      hits.push({
        id: task.id,
        kind: "task",
        day,
        title: task.title,
        space: task.space,
        status: task.status,
      });
    }
  }

  return hits.sort((a, b) => {
    if (a.day !== b.day) return b.day.localeCompare(a.day);
    if (a.kind === "block" && b.kind === "block") return a.time.localeCompare(b.time);
    if (a.kind === "block") return -1;
    if (b.kind === "block") return 1;
    return a.title.localeCompare(b.title);
  });
}

function matches(needle: string, title: string, space: string) {
  return title.toLowerCase().includes(needle) || space.toLowerCase().includes(needle);
}

export function renameSpace(days: Record<string, SavedDay>, from: string, to: string) {
  const source = from.trim();
  const target = to.trim();
  if (!source || !target) return days;
  const key = source.toLowerCase();
  if (target.toLowerCase() === key && target === source) return days;

  const next: Record<string, SavedDay> = {};
  for (const [dayKey, day] of Object.entries(days)) {
    next[dayKey] = {
      ...day,
      blocks: day.blocks.map((block) =>
        block.space.trim().toLowerCase() === key ? { ...block, space: target } : block,
      ),
      tasks: day.tasks.map((task) =>
        task.space.trim().toLowerCase() === key ? { ...task, space: target } : task,
      ),
    };
  }
  return next;
}

function readIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((item): item is string => typeof item === "string" && item.trim() !== ""))];
}

function rememberSpace(seen: Map<string, string>, space: string) {
  const name = space.trim();
  if (!name) return;
  const key = name.toLowerCase();
  if (!seen.has(key)) seen.set(key, name);
}

function toKey(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}
