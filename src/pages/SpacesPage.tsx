import { useEffect, useId, useState, type FormEvent } from "react";
import { WBadge, WButton, WCard, WFormField, WInput, WModal } from "wispui";
import { useDay } from "../day";
import { todayKey } from "../desk";
import { weekOf, type SavedDay } from "../days";
import { kindColor, type Block, type Task } from "../sample";

type SpaceDay = {
  key: string;
  label: string;
  today: boolean;
  blocks: Block[];
  tasks: Task[];
};

type SpaceGroup = {
  name: string;
  days: SpaceDay[];
  blocks: number;
  loose: number;
};

export function SpacesPage() {
  const { days, date, now, selectDate, spaces, replaceSpace } = useDay();
  const weekSpaces = spacesForWeek(days, date, now);
  const [renaming, setRenaming] = useState<string | null>(null);

  function openDay(key: string) {
    selectDate(key);
    window.history.pushState({}, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  if (weekSpaces.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <WCard title="Spaces" description="Nothing in a space this week yet.">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Give a block or a loose task a space when you add or edit it. This page groups the open week by those names.
          </p>
        </WCard>
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      {weekSpaces.map((space) => (
        <WCard
          key={space.name}
          title={space.name}
          description={`${space.blocks} on the clock · ${space.loose} loose`}
          ui={{ body: "p-0" }}
        >
          <div className="flex justify-end border-b border-neutral-200 px-4 py-2 dark:border-neutral-800">
            <WButton size="sm" variant="subtle" color="neutral" onClick={() => setRenaming(space.name)}>
              Rename
            </WButton>
          </div>
          <ul>
            {space.days.map((day) => (
              <li key={day.key} className="border-b border-neutral-200 last:border-b-0 dark:border-neutral-800">
                <div
                  role="button"
                  tabIndex={0}
                  className="flex w-full items-baseline gap-3 px-4 py-3 text-left"
                  onClick={() => openDay(day.key)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" && event.key !== " ") return;
                    event.preventDefault();
                    openDay(day.key);
                  }}
                >
                  <div className={`w-24 shrink-0 text-sm ${day.today ? "font-semibold" : "text-neutral-500 dark:text-neutral-400"}`}>
                    {day.label}
                  </div>
                  <ul className="min-w-0 flex-1 space-y-2">
                    {day.blocks.map((block) => (
                      <SpaceBlock key={block.id} block={block} />
                    ))}
                    {day.tasks.map((task) => (
                      <SpaceTask key={task.id} task={task} />
                    ))}
                  </ul>
                </div>
              </li>
            ))}
          </ul>
        </WCard>
      ))}

      <RenameSpaceDialog
        open={renaming !== null}
        from={renaming ?? ""}
        spaces={spaces}
        onOpenChange={(open) => {
          if (!open) setRenaming(null);
        }}
        onSave={(to) => {
          if (!renaming) return;
          if (replaceSpace(renaming, to)) setRenaming(null);
        }}
      />
    </div>
  );
}

function RenameSpaceDialog({
  open,
  from,
  spaces,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  from: string;
  spaces: string[];
  onOpenChange: (open: boolean) => void;
  onSave: (to: string) => void;
}) {
  const listId = useId();
  const [name, setName] = useState(from);
  const trimmed = name.trim();
  const mergeInto = spaces.find(
    (space) => space.toLowerCase() === trimmed.toLowerCase() && space.toLowerCase() !== from.toLowerCase(),
  );
  const unchanged = trimmed.toLowerCase() === from.toLowerCase() && trimmed === from;
  const suggestions = spaces.filter((space) => space.toLowerCase() !== from.toLowerCase());

  useEffect(() => {
    if (!open) return;
    setName(from);
  }, [open, from]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!trimmed || unchanged) return;
    onSave(mergeInto ?? trimmed);
  }

  return (
    <WModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={mergeInto ? "Merge space?" : "Rename space"}
      description={
        mergeInto
          ? `Everything named ${from} moves into ${mergeInto} on every day.`
          : `Change ${from} on every day on this device. Use another existing name to merge.`
      }
      close={
        <WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={() => onOpenChange(false)} />
      }
      footer={({ close }) => (
        <>
          <WButton color="neutral" variant="subtle" onClick={close}>
            Cancel
          </WButton>
          <WButton type="submit" form="rename-space-form" icon="check" disabled={!trimmed || unchanged}>
            {mergeInto ? "Merge" : "Save"}
          </WButton>
        </>
      )}
    >
      <form id="rename-space-form" className="space-y-4" onSubmit={submit}>
        <WFormField label="Name">
          <WInput
            list={listId}
            required
            autoFocus
            aria-label="Space name"
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
          />
          <datalist id={listId}>
            {suggestions.map((space) => (
              <option key={space} value={space} />
            ))}
          </datalist>
        </WFormField>
      </form>
    </WModal>
  );
}

function SpaceBlock({ block }: { block: Block }) {
  const quiet = block.status === "done" || block.status === "skipped";
  return (
    <li className={`flex items-center gap-2 text-sm ${quiet ? "text-neutral-400" : ""}`}>
      <span className="w-28 shrink-0 tabular-nums text-neutral-500 dark:text-neutral-400">
        {block.time}–{block.end}
      </span>
      <span className="min-w-0 flex-1 truncate">{block.title}</span>
      <WBadge color={kindColor[block.kind]} variant="subtle" size="sm">
        {block.kind}
      </WBadge>
    </li>
  );
}

function SpaceTask({ task }: { task: Task }) {
  const quiet = task.status === "done";
  return (
    <li className={`flex items-center gap-2 text-sm ${quiet ? "text-neutral-400" : "text-neutral-500 dark:text-neutral-400"}`}>
      <span className="w-28 shrink-0">{quiet ? "Done" : "Loose"}</span>
      <span className="min-w-0 flex-1 truncate">{task.title}</span>
    </li>
  );
}

function spacesForWeek(days: Record<string, SavedDay>, selected: string, now: Date) {
  const today = todayKey(now);
  const groups = new Map<string, SpaceGroup>();

  for (const key of weekOf(selected)) {
    const saved = days[key];
    if (!saved) continue;
    const [year, month, day] = key.split("-").map(Number);
    const label = new Date(year, month - 1, day).toLocaleDateString(undefined, {
      weekday: "short",
      day: "numeric",
    });

    const bySpace = new Map<string, { blocks: Block[]; tasks: Task[] }>();
    for (const block of saved.blocks) {
      const name = block.space.trim();
      if (!name) continue;
      const bucket = bySpace.get(name) ?? { blocks: [], tasks: [] };
      bucket.blocks.push(block);
      bySpace.set(name, bucket);
    }
    for (const task of saved.tasks) {
      const name = task.space.trim();
      if (!name) continue;
      const bucket = bySpace.get(name) ?? { blocks: [], tasks: [] };
      bucket.tasks.push(task);
      bySpace.set(name, bucket);
    }

    for (const [name, items] of bySpace) {
      const group = groups.get(name) ?? { name, days: [], blocks: 0, loose: 0 };
      group.days.push({
        key,
        label,
        today: key === today,
        blocks: items.blocks,
        tasks: items.tasks,
      });
      group.blocks += items.blocks.length;
      group.loose += items.tasks.filter((task) => task.status !== "done").length;
      groups.set(name, group);
    }
  }

  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}
