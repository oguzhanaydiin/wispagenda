import { useEffect, useState } from "react";
import { WButton, WModal } from "wispui";
import { finishTour, go, onTourReplay, tourDone } from "./tour";

const steps = [
  {
    title: "Today holds the clock",
    description: "Timed work sits on the day. Loose tasks wait until you give them a time. Add from the plus button.",
    path: "/",
  },
  {
    title: "Focus is the block you are in",
    description: "When a block is on now, Focus shows the time left, plus Done and Skip.",
    path: "/focus",
  },
  {
    title: "Desk is today’s table",
    description: "Notes and pictures stay with the day. Paste or drop while you work.",
    path: "/desk",
  },
  {
    title: "Everything stays on this device",
    description: "Settings keeps a backup, and can copy it to another device. No account.",
    path: "/settings",
  },
] as const;

export function Tour() {
  const [open, setOpen] = useState(() => !tourDone());
  const [step, setStep] = useState(0);
  const current = steps[step];

  useEffect(() => {
    return onTourReplay(() => {
      setStep(0);
      setOpen(true);
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    go(current.path);
  }, [open, current.path]);

  function closeTour() {
    finishTour();
    setOpen(false);
    go("/");
  }

  function next() {
    if (step >= steps.length - 1) {
      closeTour();
      return;
    }
    setStep((value) => value + 1);
  }

  return (
    <WModal
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) closeTour();
      }}
      size="sm"
      title={current.title}
      description={current.description}
      close={<WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={closeTour} />}
      footer={() => (
        <>
          <WButton color="neutral" variant="subtle" onClick={closeTour}>
            Skip
          </WButton>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs tabular-nums text-neutral-500 dark:text-neutral-400">
              {step + 1} / {steps.length}
            </span>
            <WButton onClick={next}>{step >= steps.length - 1 ? "Done" : "Next"}</WButton>
          </div>
        </>
      )}
    >
      <p className="text-sm text-neutral-500 dark:text-neutral-400">A short look around. You can open this again from Settings.</p>
    </WModal>
  );
}
