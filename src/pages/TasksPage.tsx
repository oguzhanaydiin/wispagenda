import { useId, useState } from "react";
import { WButton, WCard, WInput } from "wispui";
import { useDay } from "../day";
import type { BlockKind, BlockRepeat, Task } from "../sample";
import { ConfirmDelete, MoveDialog, TimeDialog } from "../TimeDialog";

export function TasksPage() {
  const { tasks, date, spaces, addTask, updateTask, removeTask, setTaskStatus, moveTask, schedule } = useDay();
  const spaceListId = useId();
  const [title, setTitle] = useState("");
  const [space, setSpace] = useState("");
  const [scheduling, setScheduling] = useState<Task | null>(null);
  const [moving, setMoving] = useState<Task | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [removingTask, setRemovingTask] = useState<Task | null>(null);

  function save(value: {
    title: string;
    start: string;
    end: string;
    kind: BlockKind;
    space: string;
    date?: string;
    repeat: BlockRepeat | "";
  }) {
    if (editingTask) {
      if (updateTask(editingTask.id, { title: value.title, space: value.space, date: value.date ?? date })) {
        setEditingTask(null);
      }
      return;
    }
    if (!scheduling) return;
    const saved = schedule({
      title: scheduling.title,
      space: value.space || scheduling.space,
      start: value.start,
      end: value.end,
      kind: value.kind,
      taskId: scheduling.id,
      date: value.date ?? date,
      repeat: value.repeat,
    });
    if (saved) setScheduling(null);
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <form
        className="flex flex-col gap-2 sm:flex-row sm:items-center"
        onSubmit={(event) => {
          event.preventDefault();
          addTask(title, space.trim());
          setTitle("");
          setSpace("");
        }}
      >
        <div className="min-w-0 flex-1">
          <WInput
            aria-label="New task"
            placeholder="Add something loose"
            value={title}
            onChange={(event) => setTitle(event.currentTarget.value)}
          />
        </div>
        <div className="min-w-0 sm:w-48">
          <WInput
            list={spaceListId}
            aria-label="Space"
            placeholder="Optional space"
            value={space}
            onChange={(event) => setSpace(event.currentTarget.value)}
          />
          <datalist id={spaceListId}>
            {spaces.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
        <WButton type="submit" icon="plus" disabled={!title.trim()}>
          Add
        </WButton>
      </form>

      <WCard title="Loose" description="Give one a time and it joins that day." ui={{ body: "p-0" }}>
        {tasks.length === 0 ? (
          <p className="px-4 py-3 text-sm text-neutral-400">Nothing waiting.</p>
        ) : (
          <ul>
            {orderedTasks(tasks).map((task) => (
              <li key={task.id} className="flex items-center gap-3 border-b border-neutral-200 px-4 py-3 last:border-b-0 dark:border-neutral-800">
                <button
                  type="button"
                  className="min-w-0 flex-1 text-left"
                  aria-label={`Edit ${task.title}`}
                  onClick={() => {
                    setScheduling(null);
                    setMoving(null);
                    setEditingTask(task);
                  }}
                >
                  <div className={`truncate text-sm ${task.status === "done" ? "text-neutral-400" : "font-medium"}`}>{task.title}</div>
                  {task.space ? <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">{task.space}</div> : null}
                </button>
                <WButton
                  size="sm"
                  icon="check"
                  aria-label={task.status === "done" ? `Mark ${task.title} not done` : `Done ${task.title}`}
                  variant={task.status === "done" ? "subtle" : "ghost"}
                  color={task.status === "done" ? "success" : "neutral"}
                  onClick={() => setTaskStatus(task.id)}
                />
                <WButton
                  size="sm"
                  variant="subtle"
                  color="neutral"
                  onClick={() => {
                    setEditingTask(null);
                    setMoving(null);
                    setScheduling(task);
                  }}
                >
                  Schedule
                </WButton>
                <WButton
                  size="sm"
                  variant="subtle"
                  color="neutral"
                  onClick={() => {
                    setEditingTask(null);
                    setScheduling(null);
                    setMoving(task);
                  }}
                >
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

      <TimeDialog
        open={scheduling !== null || editingTask !== null}
        title={editingTask ? "Edit" : "Schedule"}
        description={
          editingTask
            ? "Change the title or space. It stays loose until you schedule it."
            : (scheduling?.title ?? "")
        }
        titleEditable={editingTask !== null}
        timeRequired={scheduling !== null}
        showSchedule={editingTask === null}
        initialTitle={editingTask?.title ?? ""}
        initialSpace={editingTask?.space ?? scheduling?.space ?? ""}
        initialDate={date}
        submitLabel={editingTask ? "Save" : "Schedule"}
        submitIcon={editingTask ? "check" : "plus"}
        onDelete={editingTask ? () => removeTask(editingTask.id) : undefined}
        onOpenChange={(open) => {
          if (open) return;
          setScheduling(null);
          setEditingTask(null);
        }}
        onSubmit={save}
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
    </div>
  );
}

function orderedTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => Number(a.status === "done") - Number(b.status === "done"));
}
