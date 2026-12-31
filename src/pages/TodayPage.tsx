import { useEffect, useRef, useState } from "react";
import { WBadge, WButton, WCard } from "wispui";
import { useDay } from "../day";
import { todayKey } from "../desk";
import { landId, takeLand, type LandTarget } from "../land";
import { kindColor, type Block, type BlockKind, type BlockRepeat, type Task } from "../sample";
import { ConfirmDelete, MoveDialog, TimeDialog } from "../TimeDialog";
import { formatClock, toMinutes } from "../time";

export function TodayPage() {
  const {
    blocks,
    tasks,
    now,
    date,
    isToday,
    setStatus,
    addTask,
    updateTask,
    removeTask,
    setTaskStatus,
    moveTask,
    schedule,
    updateBlock,
    removeBlock,
  } = useDay();
  const [addOpen, setAddOpen] = useState(false);
  const [scheduling, setScheduling] = useState<Task | null>(null);
  const [moving, setMoving] = useState<Task | null>(null);
  const [editing, setEditing] = useState<Block | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [removingTask, setRemovingTask] = useState<Task | null>(null);
  const [land] = useState<LandTarget | null>(() => takeLand());
  const label = formatClock(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isOpen = (block: Block) => block.status !== "done" && block.status !== "skipped";
  const holdsNow = (block: Block) => nowMinutes >= toMinutes(block.time) && nowMinutes < toMinutes(block.end);
  const active = isToday ? blocks.find((block) => isOpen(block) && holdsNow(block)) : undefined;
  const next = isToday ? blocks.find((block) => isOpen(block) && toMinutes(block.time) > nowMinutes) : undefined;
  const when = isToday ? "today" : date > todayKey(now) ? "future" : "past";
  const summary = clockSummary(when, blocks, blocks.filter(isOpen).length, active, next);

  useEffect(() => {
    if (!land) return;
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(landId(land))?.scrollIntoView({ block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [land, date, blocks, tasks]);

  function saveItem(value: {
    title: string;
    start: string;
    end: string;
    kind: BlockKind;
    space: string;
    date?: string;
    repeat: BlockRepeat | "";
  }) {
    const day = value.date ?? date;
    if (editingTask) {
      if (updateTask(editingTask.id, { title: value.title, space: value.space, date: day })) setEditingTask(null);
      return;
    }
    if (editing) {
      if (updateBlock(editing.id, { ...value, date: day })) setEditing(null);
      return;
    }
    if (scheduling) {
      const saved = schedule({
        title: scheduling.title,
        space: value.space || scheduling.space,
        start: value.start,
        end: value.end,
        kind: value.kind,
        taskId: scheduling.id,
        date: day,
        repeat: value.repeat,
      });
      if (saved) setScheduling(null);
      return;
    }
    if (value.start.slice(0, 5)) {
      if (
        schedule({
          title: value.title,
          start: value.start,
          end: value.end,
          kind: value.kind,
          space: value.space,
          date: day,
          repeat: value.repeat,
        })
      ) {
        setAddOpen(false);
      }
      return;
    }
    addTask(value.title, value.space, day);
    setAddOpen(false);
  }

  function openAdd() {
    setScheduling(null);
    setEditing(null);
    setEditingTask(null);
    setMoving(null);
    setAddOpen(true);
  }

  function openSchedule(task: Task) {
    setAddOpen(false);
    setEditing(null);
    setEditingTask(null);
    setMoving(null);
    setScheduling(task);
  }

  function openMove(task: Task) {
    setAddOpen(false);
    setEditing(null);
    setEditingTask(null);
    setScheduling(null);
    setMoving(task);
  }

  function openEdit(block: Block) {
    setAddOpen(false);
    setScheduling(null);
    setEditingTask(null);
    setMoving(null);
    setEditing(block);
  }

  function openEditTask(task: Task) {
    setAddOpen(false);
    setScheduling(null);
    setEditing(null);
    setMoving(null);
    setEditingTask(task);
  }

  return (
    <>
      <div className="mx-auto flex max-w-2xl flex-col gap-8">
        <WCard title="On the clock" description={summary} ui={{ body: "p-0" }}>
          <DayGrid
            blocks={blocks}
            nowMinutes={nowMinutes}
            label={label}
            onDone={(id) => setStatus(id, "done")}
            onSkip={(id) => setStatus(id, "skipped")}
            onEdit={openEdit}
            showNow={isToday}
            landId={land?.kind === "block" ? land.id : undefined}
          />
        </WCard>

        <WCard title="Not scheduled" description="A time puts it on a day." ui={{ body: "p-0" }}>
          {tasks.length === 0 ? (
            <p className="px-4 py-3 text-sm text-neutral-400">Nothing waiting.</p>
          ) : (
            <ul>
              {orderedTasks(tasks).map((task) => (
                <li
                  key={task.id}
                  id={landId({ kind: "task", id: task.id })}
                  className={`flex items-center gap-3 border-b border-neutral-200 px-4 py-3 last:border-b-0 dark:border-neutral-800 ${land?.kind === "task" && land.id === task.id ? "bg-primary-500/10 ring-1 ring-inset ring-primary-500" : ""}`}
                >
                  <button type="button" className="min-w-0 flex-1 text-left" aria-label={`Edit ${task.title}`} onClick={() => openEditTask(task)}>
                    <div className={`truncate text-sm ${task.status === "done" ? "text-neutral-400" : "font-medium"}`}>{task.title}</div>
                    {task.space ? (
                      <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">{task.space}</div>
                    ) : null}
                  </button>
                  <WButton
                    size="sm"
                    icon="check"
                    aria-label={task.status === "done" ? `Mark ${task.title} not done` : `Done ${task.title}`}
                    variant={task.status === "done" ? "subtle" : "ghost"}
                    color={task.status === "done" ? "success" : "neutral"}
                    onClick={() => setTaskStatus(task.id)}
                  />
                  <WButton size="sm" variant="subtle" color="neutral" onClick={() => openSchedule(task)}>
                    Schedule
                  </WButton>
                  <WButton size="sm" variant="subtle" color="neutral" onClick={() => openMove(task)}>
                    Move
                  </WButton>
                  <WButton
                    size="sm"
                    variant="subtle"
                    color="error"
                    icon="trash"
                    aria-label={`Remove ${task.title}`}
                    onClick={() => setRemovingTask(task)}
                  />
                </li>
              ))}
            </ul>
          )}
        </WCard>
      </div>

      <WButton
        icon="plus"
        aria-label="Add"
        onClick={openAdd}
        className="fixed right-5 bottom-5 z-30 shadow-lg"
        style={{ width: 56, height: 56, padding: 0, borderRadius: 9999 }}
      />
      <TimeDialog
        open={addOpen || scheduling !== null || editing !== null || editingTask !== null}
        title={editing || editingTask ? "Edit" : scheduling ? "Schedule" : "Add"}
        description={
          editingTask
            ? "Change the title or space. It stays loose until you schedule it."
            : editing
              ? editing.repeat === "weekly"
                ? "Weekly block. Saving with Weekly updates this day and future ones."
                : "Change this block, send it to another day, or take it off the clock."
              : scheduling
                ? scheduling.title
                : "A start and end put it on the clock. Leave both empty and it stays loose."
        }
        initialTitle={editing?.title ?? editingTask?.title ?? ""}
        initialStart={editing?.time ?? ""}
        initialEnd={editing?.end ?? ""}
        initialKind={editing?.kind ?? "Focus"}
        initialSpace={editing?.space ?? editingTask?.space ?? scheduling?.space ?? ""}
        initialRepeat={editing?.repeat ?? ""}
        initialDate={date}
        titleEditable={scheduling === null}
        timeRequired={scheduling !== null || editing !== null}
        showSchedule={editingTask === null}
        submitLabel={editing || editingTask ? "Save" : scheduling ? "Schedule" : "Add"}
        submitIcon={editing || editingTask ? "check" : "plus"}
        weeklyDelete={editing?.repeat === "weekly"}
        onDelete={
          editing
            ? (scope) => removeBlock(editing.id, scope)
            : editingTask
              ? () => removeTask(editingTask.id)
              : undefined
        }
        onOpenChange={(open) => {
          if (open) return;
          setAddOpen(false);
          setScheduling(null);
          setEditing(null);
          setEditingTask(null);
        }}
        onSubmit={saveItem}
      />
      <ConfirmDelete
        open={removingTask !== null}
        title="Delete this task?"
        description={removingTask ? `${removingTask.title} leaves the loose list.` : ""}
        onOpenChange={(open) => {
          if (!open) setRemovingTask(null);
        }}
        onConfirm={() => {
          if (!removingTask) return;
          removeTask(removingTask.id);
          setRemovingTask(null);
        }}
      />
      <MoveDialog
        open={moving !== null}
        initialDate={date}
        description={moving ? `${moving.title} stays loose.` : ""}
        onOpenChange={(open) => {
          if (!open) setMoving(null);
        }}
        onMove={(day) => {
          if (!moving) return;
          if (moveTask(moving.id, day)) setMoving(null);
        }}
      />
    </>
  );
}

const HOUR = 76;
const TOP = 14;
const EDGE = 36;

const kindBlock: Record<BlockKind, string> = {
  Class: "border-info-500/40 bg-info-500/15",
  Focus: "border-primary-500/40 bg-primary-500/15",
  Meeting: "border-secondary-500/40 bg-secondary-500/15",
  Break: "border-neutral-400/50 bg-neutral-500/10",
};

function DayGrid({
  blocks,
  nowMinutes,
  label,
  onDone,
  onSkip,
  onEdit,
  showNow,
  landId: landed,
}: {
  blocks: Block[];
  nowMinutes: number;
  label: string;
  onDone: (id: string) => void;
  onSkip: (id: string) => void;
  onEdit: (block: Block) => void;
  showNow: boolean;
  landId?: string;
}) {
  const nowRef = useRef<HTMLDivElement>(null);
  const placed = placeBlocks(blocks);
  const { start, end } = dayBounds(blocks, nowMinutes);
  const hours: number[] = [];
  for (let hour = start / 60; hour < end / 60; hour += 1) hours.push(hour);
  const edge = !showNow ? "inside" : nowMinutes < start ? "top" : nowMinutes > end ? "bottom" : "inside";
  const y = (minutes: number) => (edge === "top" ? EDGE : 0) + TOP + ((minutes - start) / 60) * HOUR;
  const nowTop = edge === "top" ? 14 : edge === "bottom" ? y(end) + 22 : y(nowMinutes);

  useEffect(() => {
    if (landed) return;
    nowRef.current?.scrollIntoView({ block: "center" });
  }, [landed]);

  return (
    <div className="relative" style={{ height: y(end) + (edge === "bottom" ? EDGE : 12) }}>
      {hours.map((hour) => {
        const hidden = showNow && edge === "inside" && Math.abs(hour * 60 - nowMinutes) < 18;
        return (
          <div key={hour} className="absolute right-0 left-0" style={{ top: y(hour * 60) }}>
            <div className="absolute top-0 left-0 w-14 -translate-y-1/2 pr-2 text-right text-[11px] tabular-nums text-neutral-400">
              {hidden ? null : `${pad(hour)}:00`}
            </div>
            <div className="absolute top-0 right-0 left-14 border-t border-neutral-200 dark:border-neutral-800" />
            <div className="absolute right-0 left-14 border-t border-dashed border-neutral-200/80 dark:border-neutral-800" style={{ top: HOUR / 2 }} />
          </div>
        );
      })}
      <div className="absolute right-0 left-0" style={{ top: y(end) }}>
        <div className="absolute top-0 left-0 w-14 -translate-y-1/2 pr-2 text-right text-[11px] tabular-nums text-neutral-400">
          {`${pad(end / 60)}:00`}
        </div>
        <div className="absolute top-0 right-0 left-14 border-t border-neutral-200 dark:border-neutral-800" />
      </div>

      {placed.map(({ block, col, cols }) => {
        const start = toMinutes(block.time);
        const end = toMinutes(block.end);
        const height = Math.max(((end - start) / 60) * HOUR - 3, 22);
        const open = block.status !== "done" && block.status !== "skipped";
        const current = showNow && open && nowMinutes >= start && nowMinutes < end;
        const quiet = !open || (showNow && end <= nowMinutes);
        const roomy = height >= 48;
        const detail = [
          block.space,
          block.repeat === "weekly" ? "Weekly" : "",
          block.status === "done" ? "Done" : block.status === "skipped" ? "Skipped" : "",
        ]
          .filter(Boolean)
          .join(" · ");
        return (
          <div
            key={block.id}
            id={`block-${block.id}`}
            className={`absolute overflow-hidden rounded-md border ${kindBlock[block.kind]} ${quiet ? "opacity-45" : ""} ${landed === block.id ? "ring-2 ring-primary-500" : current ? "ring-1 ring-primary-500" : ""}`}
            style={{
              top: y(start) + 1,
              height,
              left: `calc(3.5rem + (100% - 3.5rem) * ${col / cols} + 4px)`,
              width: `calc((100% - 3.5rem) / ${cols} - 8px)`,
            }}
            aria-current={current ? "time" : undefined}
          >
            <button
              type="button"
              className="h-full w-full px-2 py-1 text-left"
              aria-label={`Edit ${block.title}`}
              onClick={() => onEdit(block)}
            >
              <div className="flex min-w-0 items-center gap-2 pr-14">
                <div className={`min-w-0 flex-1 truncate text-sm ${quiet ? "font-normal" : "font-medium"}`}>{block.title}</div>
                <WBadge color={kindColor[block.kind]} variant="subtle" size="sm">
                  {block.kind}
                </WBadge>
              </div>
              {roomy ? (
                <div className="truncate pr-14 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                  {block.time}–{block.end}
                </div>
              ) : null}
              {roomy && detail ? <div className="truncate pr-14 text-xs text-neutral-400">{detail}</div> : null}
            </button>
            <div className="absolute top-1 right-1 z-10 flex gap-0.5">
              <WButton
                size="sm"
                icon="check"
                aria-label={block.status === "done" ? "Mark not done" : "Done"}
                variant={block.status === "done" ? "subtle" : "ghost"}
                color={block.status === "done" ? "success" : "neutral"}
                onClick={() => onDone(block.id)}
              />
              <WButton
                size="sm"
                icon="x"
                aria-label={block.status === "skipped" ? "Undo skip" : "Skip"}
                variant={block.status === "skipped" ? "subtle" : "ghost"}
                color="neutral"
                onClick={() => onSkip(block.id)}
              />
            </div>
          </div>
        );
      })}

      {showNow ? (
        <>
          <div
            ref={nowRef}
            className="pointer-events-none absolute right-0 left-14 z-20"
            style={{ top: nowTop }}
            aria-current="time"
          >
            <span className="absolute top-0 left-0 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-500" />
            <span className="absolute inset-x-0 top-0 h-0.5 -translate-y-1/2 bg-primary-500" />
          </div>
          <div className="absolute left-0 z-20 w-14 -translate-y-1/2 pr-2 text-right" style={{ top: nowTop }}>
            <NowTime time={label} />
          </div>
        </>
      ) : null}
    </div>
  );
}

function NowTime({ time }: { time: string }) {
  return (
    <time
      dateTime={time}
      className="inline-flex rounded bg-white px-1 py-0.5 text-[10px] font-semibold tabular-nums leading-none text-primary-600 ring-1 ring-primary-500/40 dark:bg-neutral-900 dark:text-primary-300"
    >
      {time}
    </time>
  );
}

function orderedTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => Number(a.status === "done") - Number(b.status === "done"));
}

function clockSummary(when: "today" | "past" | "future", blocks: Block[], openCount: number, active?: Block, next?: Block) {
  if (when === "today") {
    if (active) return `Now · ${active.title}`;
    if (next) return `Next · ${next.time}–${next.end} ${next.title}`;
    return blocks.length === 0 ? "Nothing on the clock." : "The day is done.";
  }
  if (blocks.length === 0) return "Nothing on the clock.";
  if (openCount === 0) return "The day is closed.";
  if (when === "past") return openCount === 1 ? "1 left unmarked." : `${openCount} left unmarked.`;
  return openCount === 1 ? "1 still to come." : `${openCount} still to come.`;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function dayBounds(blocks: Block[], nowMinutes: number) {
  if (blocks.length === 0) {
    const hour = Math.floor(nowMinutes / 60) * 60;
    return { start: Math.max(0, hour - 60), end: Math.min(24 * 60, hour + 120) };
  }
  const first = Math.min(...blocks.map((block) => toMinutes(block.time)));
  const last = Math.max(...blocks.map((block) => toMinutes(block.end)));
  const start = Math.max(0, Math.floor(first / 60) * 60 - 60);
  const end = Math.min(24 * 60, Math.floor(last / 60) * 60 + 60);
  return { start, end: Math.max(end, start + 60) };
}

function placeBlocks(blocks: Block[]) {
  const sorted = [...blocks].sort((a, b) => toMinutes(a.time) - toMinutes(b.time) || toMinutes(a.end) - toMinutes(b.end));
  const placed: { block: Block; col: number; cols: number }[] = [];
  let cluster: Block[] = [];
  let clusterEnd = -1;

  const flush = () => {
    const columns: number[] = [];
    const columnOf = new Map<string, number>();
    for (const block of cluster) {
      const start = toMinutes(block.time);
      let col = columns.findIndex((end) => end <= start);
      if (col === -1) {
        col = columns.length;
        columns.push(toMinutes(block.end));
      } else columns[col] = toMinutes(block.end);
      columnOf.set(block.id, col);
    }
    for (const block of cluster) placed.push({ block, col: columnOf.get(block.id) ?? 0, cols: Math.max(columns.length, 1) });
    cluster = [];
    clusterEnd = -1;
  };

  for (const block of sorted) {
    const start = toMinutes(block.time);
    if (cluster.length && start >= clusterEnd) flush();
    cluster.push(block);
    clusterEnd = Math.max(clusterEnd, toMinutes(block.end));
  }
  if (cluster.length) flush();
  return placed;
}

