import { useEffect, useId, useState, type FormEvent } from "react";
import { WButton, WFormField, WInput, WModal, WSelect } from "wispui";
import { useDay } from "./day";
import { blockKinds, blockRepeats, type BlockKind, type BlockRepeat } from "./sample";

export function TimeDialog({
  open,
  title,
  description,
  initialTitle = "",
  initialStart = "",
  initialEnd = "",
  initialKind = "Focus",
  initialSpace = "",
  initialRepeat = "",
  initialDate,
  titleEditable = true,
  timeRequired = false,
  showSchedule = true,
  submitLabel,
  submitIcon = "plus",
  onOpenChange,
  onSubmit,
  onDelete,
  weeklyDelete = false,
}: {
  open: boolean;
  title: string;
  description: string;
  initialTitle?: string;
  initialStart?: string;
  initialEnd?: string;
  initialKind?: BlockKind;
  initialSpace?: string;
  initialRepeat?: BlockRepeat | "";
  initialDate?: string;
  titleEditable?: boolean;
  timeRequired?: boolean;
  showSchedule?: boolean;
  submitLabel: string;
  submitIcon?: "plus" | "check";
  onOpenChange: (open: boolean) => void;
  onSubmit: (value: {
    title: string;
    start: string;
    end: string;
    kind: BlockKind;
    space: string;
    date?: string;
    repeat: BlockRepeat | "";
  }) => void;
  onDelete?: (scope?: "this" | "future") => void;
  weeklyDelete?: boolean;
}) {
  const { spaces } = useDay();
  const spaceListId = useId();
  const [itemTitle, setItemTitle] = useState(initialTitle);
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [kind, setKind] = useState<BlockKind>(initialKind);
  const [space, setSpace] = useState(initialSpace);
  const [repeat, setRepeat] = useState<BlockRepeat | "">(initialRepeat);
  const [day, setDay] = useState(initialDate ?? "");
  const [askingWeekly, setAskingWeekly] = useState(false);
  const [askingDelete, setAskingDelete] = useState(false);

  useEffect(() => {
    setAskingWeekly(false);
    setAskingDelete(false);
    if (!open) return;
    setItemTitle(initialTitle);
    setStart(initialStart);
    setEnd(initialEnd);
    setKind(initialKind);
    setSpace(initialSpace);
    setRepeat(initialRepeat);
    setDay(initialDate ?? "");
  }, [open, initialTitle, initialStart, initialEnd, initialKind, initialSpace, initialRepeat, initialDate]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      title: itemTitle,
      start,
      end,
      kind,
      space: space.trim(),
      repeat: start.slice(0, 5) ? repeat : "",
      ...(initialDate !== undefined ? { date: day } : {}),
    });
  }

  return (
    <WModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={askingWeekly ? "Delete weekly block?" : askingDelete ? "Delete this?" : title}
      description={
        askingWeekly
          ? "Take this day off the clock, or this day and every later one."
          : askingDelete
            ? "This leaves the day. You can add it again if you still need it."
            : description
      }
      close={
        <WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={() => onOpenChange(false)} />
      }
      footer={({ close }) =>
        askingWeekly ? (
          <>
            <WButton
              color="error"
              variant="subtle"
              onClick={() => {
                onDelete?.("this");
                close();
              }}
            >
              This day
            </WButton>
            <WButton
              color="error"
              variant="subtle"
              onClick={() => {
                onDelete?.("future");
                close();
              }}
            >
              This and future
            </WButton>
            <div className="ml-auto">
              <WButton color="neutral" variant="subtle" onClick={() => setAskingWeekly(false)}>
                Cancel
              </WButton>
            </div>
          </>
        ) : askingDelete ? (
          <>
            <WButton color="neutral" variant="subtle" onClick={() => setAskingDelete(false)}>
              Cancel
            </WButton>
            <WButton
              color="error"
              variant="subtle"
              onClick={() => {
                onDelete?.();
                close();
              }}
            >
              Delete
            </WButton>
          </>
        ) : (
          <>
            {onDelete ? (
              <WButton
                color="error"
                variant="subtle"
                icon="trash"
                onClick={() => {
                  if (weeklyDelete) {
                    setAskingWeekly(true);
                    return;
                  }
                  setAskingDelete(true);
                }}
              >
                Delete
              </WButton>
            ) : null}
            <div className={onDelete ? "ml-auto flex gap-2" : "contents"}>
              <WButton color="neutral" variant="subtle" onClick={close}>
                Cancel
              </WButton>
              <WButton type="submit" form="time-form" icon={submitIcon}>
                {submitLabel}
              </WButton>
            </div>
          </>
        )
      }
    >
      {askingWeekly ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          This day leaves the rest of the series. This and future stops it from here on.
        </p>
      ) : askingDelete ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {itemTitle || "This work"} goes away from this day.
        </p>
      ) : (
      <form id="time-form" className="space-y-4" onSubmit={submit}>
        {initialDate !== undefined ? (
          <WFormField label="Day">
            <WInput type="date" required aria-label="Day" value={day} onChange={(event) => setDay(event.currentTarget.value)} />
          </WFormField>
        ) : null}
        {titleEditable ? (
          <WFormField label="Title">
            <WInput
              required
              autoFocus
              aria-label="Title"
              placeholder="What needs doing"
              value={itemTitle}
              onChange={(event) => setItemTitle(event.currentTarget.value)}
            />
          </WFormField>
        ) : null}
        {showSchedule ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <WFormField label="Starts" hint={timeRequired ? undefined : "Optional"}>
                <WInput
                  type="time"
                  required={timeRequired}
                  autoFocus={!titleEditable}
                  aria-label="Starts"
                  value={start}
                  onChange={(event) => setStart(event.currentTarget.value)}
                />
              </WFormField>
              <WFormField label="Ends" hint="Optional">
                <WInput type="time" aria-label="Ends" value={end} onChange={(event) => setEnd(event.currentTarget.value)} />
              </WFormField>
            </div>
            <WFormField label="Tag">
              <WSelect
                aria-label="Tag"
                items={blockKinds}
                value={kind}
                onChange={(event) => setKind(event.currentTarget.value as BlockKind)}
              />
            </WFormField>
            <WFormField
              label="Repeat"
              hint={repeat === "weekly" ? "Same weekday, and it keeps going as later weeks come into view. Edits update this day and future." : undefined}
            >
              <WSelect
                aria-label="Repeat"
                items={[...blockRepeats]}
                value={repeat === "weekly" ? "Weekly" : "None"}
                onChange={(event) => setRepeat(event.currentTarget.value === "Weekly" ? "weekly" : "")}
              />
            </WFormField>
          </>
        ) : null}
        <WFormField label="Space" hint="Optional. Pick one or type a new name.">
          <WInput
            list={spaceListId}
            aria-label="Space"
            placeholder="Calculus, Thesis, Client work"
            value={space}
            onChange={(event) => setSpace(event.currentTarget.value)}
          />
          <datalist id={spaceListId}>
            {spaces.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </WFormField>
      </form>
      )}
    </WModal>
  );
}

export function ConfirmDelete({
  open,
  title,
  description,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  title: string;
  description: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <WModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title={title}
      description={description}
      close={
        <WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={() => onOpenChange(false)} />
      }
      footer={({ close }) => (
        <>
          <WButton color="neutral" variant="subtle" onClick={close}>
            Cancel
          </WButton>
          <WButton
            color="error"
            variant="subtle"
            onClick={() => {
              onConfirm();
              close();
            }}
          >
            Delete
          </WButton>
        </>
      )}
    >
      <p className="text-sm text-neutral-500 dark:text-neutral-400">This leaves the day. You can add it again if you still need it.</p>
    </WModal>
  );
}

export function MoveDialog({
  open,
  initialDate,
  description,
  onOpenChange,
  onMove,
}: {
  open: boolean;
  initialDate: string;
  description: string;
  onOpenChange: (open: boolean) => void;
  onMove: (date: string) => void;
}) {
  const [day, setDay] = useState(initialDate);

  useEffect(() => {
    if (!open) return;
    setDay(initialDate);
  }, [open, initialDate]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onMove(day);
  }

  return (
    <WModal
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      title="Move"
      description={description}
      close={
        <WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={() => onOpenChange(false)} />
      }
      footer={({ close }) => (
        <>
          <WButton color="neutral" variant="subtle" onClick={close}>
            Cancel
          </WButton>
          <WButton type="submit" form="move-form">
            Move
          </WButton>
        </>
      )}
    >
      <form id="move-form" onSubmit={submit}>
        <WFormField label="Day">
          <WInput type="date" required autoFocus aria-label="Day" value={day} onChange={(event) => setDay(event.currentTarget.value)} />
        </WFormField>
      </form>
    </WModal>
  );
}
