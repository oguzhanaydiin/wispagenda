import { WBadge, WCard } from "wispui";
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
  const { days, date, now, selectDate } = useDay();
  const spaces = spacesForWeek(days, date, now);

  function openDay(key: string) {
    selectDate(key);
    window.history.pushState({}, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  if (spaces.length === 0) {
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
      {spaces.map((space) => (
        <WCard
          key={space.name}
          title={space.name}
          description={`${space.blocks} on the clock · ${space.loose} loose`}
          ui={{ body: "p-0" }}
        >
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
    </div>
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
