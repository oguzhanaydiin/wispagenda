import { useDeferredValue, useState } from "react";
import { WBadge, WCard, WInput } from "wispui";
import { useDay } from "../day";
import { formatDay, searchDays, type SearchHit } from "../days";
import { setLand } from "../land";
import { kindColor } from "../sample";

export function SearchPage() {
  const { days, selectDate } = useDay();
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query.trim());
  const hits = searchDays(days, deferred);

  function openHit(hit: SearchHit) {
    setLand({ kind: hit.kind, id: hit.id });
    selectDate(hit.day);
    window.history.pushState({}, "", "/");
    window.dispatchEvent(new PopStateEvent("popstate"));
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <WInput
        autoFocus
        icon="search"
        aria-label="Search"
        placeholder="Title or space"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
      />

      {!deferred ? (
        <WCard title="Search" description="Find work by title or space on this device.">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Results cover every day stored here. Open one to land on that work.
          </p>
        </WCard>
      ) : hits.length === 0 ? (
        <WCard title="No matches" description={`Nothing for “${deferred}”.`}>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">Try another title or space name.</p>
        </WCard>
      ) : (
        <WCard
          title={`${hits.length} ${hits.length === 1 ? "match" : "matches"}`}
          description={`For “${deferred}”.`}
          ui={{ body: "p-0" }}
        >
          <ul>
            {hits.map((hit) => (
              <li key={`${hit.kind}-${hit.day}-${hit.id}`} className="border-b border-neutral-200 last:border-b-0 dark:border-neutral-800">
                <button
                  type="button"
                  className="flex w-full items-center gap-3 px-4 py-3 text-left"
                  onClick={() => openHit(hit)}
                >
                  <div className="w-28 shrink-0 text-sm text-neutral-500 dark:text-neutral-400">{formatDay(hit.day)}</div>
                  <div className="min-w-0 flex-1">
                    <div className={`truncate text-sm ${quiet(hit) ? "text-neutral-400" : "font-medium"}`}>{hit.title}</div>
                    <div className="truncate text-xs text-neutral-500 dark:text-neutral-400">{detail(hit)}</div>
                  </div>
                  {hit.kind === "block" ? (
                    <WBadge color={kindColor[hit.tag]} variant="subtle" size="sm">
                      {hit.tag}
                    </WBadge>
                  ) : (
                    <span className="shrink-0 text-xs text-neutral-400">Loose</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </WCard>
      )}
    </div>
  );
}

function quiet(hit: SearchHit) {
  if (hit.kind === "block") return hit.status === "done" || hit.status === "skipped";
  return hit.status === "done";
}

function detail(hit: SearchHit) {
  const bits =
    hit.kind === "block"
      ? [`${hit.time}–${hit.end}`, hit.space, hit.status === "done" ? "Done" : hit.status === "skipped" ? "Skipped" : ""]
      : [hit.space, hit.status === "done" ? "Done" : "Loose"];
  return bits.filter(Boolean).join(" · ");
}
