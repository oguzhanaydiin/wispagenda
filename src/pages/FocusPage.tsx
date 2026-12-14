import { WBadge, WButton, WCard } from "wispui";
import { useDay } from "../day";
import { emptyDay } from "../days";
import { todayKey } from "../desk";
import { kindColor, type Block } from "../sample";
import { formatClock, fromMinutes, toMinutes } from "../time";

export function FocusPage() {
  const { days, now, setStatus } = useDay();
  const today = todayKey(now);
  const blocks = (days[today] ?? emptyDay()).blocks;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const isOpen = (block: Block) => block.status !== "done" && block.status !== "skipped";
  const holdsNow = (block: Block) => nowMinutes >= toMinutes(block.time) && nowMinutes < toMinutes(block.end);
  const active = blocks.find((block) => isOpen(block) && holdsNow(block));
  const next = blocks.find((block) => isOpen(block) && toMinutes(block.time) > nowMinutes);
  const clock = formatClock(now);

  if (active) {
    const end = toMinutes(active.end);
    const left = Math.max(0, end - nowMinutes);
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        <WCard title={active.title} description={`${active.time}–${active.end} · until the block ends`}>
          <div className="flex flex-col items-center gap-6 py-4 text-center">
            <p className="text-xs font-medium tracking-wide text-neutral-500 uppercase dark:text-neutral-400">Time left</p>
            <p className="text-6xl font-semibold tracking-tight tabular-nums sm:text-7xl">{fromMinutes(left)}</p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Now {clock}</p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <WBadge color={kindColor[active.kind]} variant="subtle">
                {active.kind}
              </WBadge>
              {active.space ? (
                <span className="text-sm text-neutral-500 dark:text-neutral-400">{active.space}</span>
              ) : null}
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <WButton
                icon="check"
                color="success"
                onClick={() => setStatus(active.id, "done", today)}
              >
                Done
              </WButton>
              <WButton
                icon="x"
                color="neutral"
                variant="subtle"
                onClick={() => setStatus(active.id, "skipped", today)}
              >
                Skip
              </WButton>
              <WButton color="neutral" variant="subtle" onClick={() => go("/desk")}>
                Open desk
              </WButton>
            </div>
          </div>
        </WCard>
        {next ? (
          <p className="text-center text-sm text-neutral-500 dark:text-neutral-400">
            Next · {next.time} {next.title}
          </p>
        ) : null}
      </div>
    );
  }

  if (next) {
    const wait = Math.max(0, toMinutes(next.time) - nowMinutes);
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-6">
        <WCard title="Nothing on now" description="The next block on today's clock.">
          <div className="flex flex-col items-center gap-4 py-4 text-center">
            <p className="text-2xl font-semibold tracking-tight">{next.title}</p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">
              Starts {next.time} · in {fromMinutes(wait)}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <WBadge color={kindColor[next.kind]} variant="subtle">
                {next.kind}
              </WBadge>
              {next.space ? (
                <span className="text-sm text-neutral-500 dark:text-neutral-400">{next.space}</span>
              ) : null}
            </div>
            <WButton color="neutral" variant="subtle" onClick={() => go("/")}>
              Open Today
            </WButton>
          </div>
        </WCard>
      </div>
    );
  }

  const open = blocks.filter(isOpen);
  const leftover = open.filter((block) => toMinutes(block.end) <= nowMinutes);
  const finished = blocks.length > 0 && open.length === 0;
  const title = finished
    ? "The day on the clock is over"
    : leftover.length
      ? "Nothing on now"
      : "Nothing on the clock";
  const description = finished
    ? "Come back tomorrow, or add something loose on Today."
    : leftover.length
      ? "Earlier blocks are still unmarked. Open Today to close them."
      : "Schedule something on Today when you are ready.";

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <WCard title={title} description={description}>
        <div className="flex justify-center py-2">
          <WButton color="neutral" variant="subtle" onClick={() => go("/")}>
            Open Today
          </WButton>
        </div>
      </WCard>
    </div>
  );
}

function go(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
