import { useRef, useState } from "react";
import { WButton, WCard, WModal, WSwitch } from "wispui";
import { copyBackup, downloadBackup, parseBackup, readClipboardBackup } from "../backup";
import { useDay } from "../day";
import { askReminderPermission, remindersEnabled, setRemindersEnabled } from "../notify";
import { replayTour } from "../tour";

const appVersion = "1.0.0";

export function SettingsPage() {
  const { wipeAll, importBackup } = useDay();
  const fileRef = useRef<HTMLInputElement>(null);
  const [wipeOpen, setWipeOpen] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<{ raw: string; source: "file" | "clipboard" } | null>(null);
  const [reminders, setReminders] = useState(() => remindersEnabled());
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  function flash(message: string) {
    setError("");
    setNotice(message);
  }

  function askRestore(raw: string, source: "file" | "clipboard") {
    parseBackup(raw);
    setError("");
    setNotice("");
    setPendingRestore({ raw, source });
  }

  function confirmRestore() {
    if (!pendingRestore) return;
    try {
      importBackup(pendingRestore.raw);
      flash(
        pendingRestore.source === "clipboard"
          ? "Backup restored from the clipboard."
          : "Backup restored on this device.",
      );
    } catch (cause) {
      setNotice("");
      setError(cause instanceof Error ? cause.message : "Could not restore that backup.");
    } finally {
      setPendingRestore(null);
    }
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    try {
      askRestore(await file.text(), "file");
    } catch (cause) {
      setNotice("");
      setError(cause instanceof Error ? cause.message : "Could not read that backup.");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function onCopy() {
    try {
      await copyBackup();
      flash("Backup copied. Paste it on another device to move your days.");
    } catch {
      setNotice("");
      setError("Could not copy the backup. Try Export instead.");
    }
  }

  async function onPaste() {
    try {
      const raw = await readClipboardBackup();
      askRestore(raw, "clipboard");
    } catch (cause) {
      setNotice("");
      setError(cause instanceof Error ? cause.message : "Could not read a backup from the clipboard.");
    }
  }

  async function onReminders(on: boolean) {
    if (!on) {
      setRemindersEnabled(false);
      setReminders(false);
      flash("Reminders are off.");
      return;
    }
    const allowed = await askReminderPermission();
    if (!allowed) {
      setRemindersEnabled(false);
      setReminders(false);
      setNotice("");
      setError("This window needs notification permission to remind you.");
      return;
    }
    setRemindersEnabled(true);
    setReminders(true);
    flash("While this window is open, open blocks ping once when they start. A closed app stays quiet.");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <WCard title="About" description="Wispagenda on this device.">
        <dl className="space-y-3 text-sm">
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500 dark:text-neutral-400">App</dt>
            <dd className="font-medium">Wispagenda</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500 dark:text-neutral-400">Version</dt>
            <dd className="font-medium tabular-nums">{appVersion}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-neutral-500 dark:text-neutral-400">Storage</dt>
            <dd className="font-medium">This browser or window only</dd>
          </div>
        </dl>
        <div className="mt-4">
          <WButton variant="subtle" color="neutral" onClick={() => replayTour()}>
            Show the tour again
          </WButton>
        </div>
      </WCard>

      <WCard
        title="Backup"
        description="Keep a copy of the days and the desk, or bring one back. Copy and paste move work to another device without an account."
      >
        <div className="flex flex-wrap gap-2">
          <WButton
            variant="subtle"
            color="neutral"
            onClick={() => {
              try {
                downloadBackup();
                flash("Backup downloaded.");
              } catch {
                setNotice("");
                setError("Could not write the backup file.");
              }
            }}
          >
            Export
          </WButton>
          <WButton variant="subtle" color="neutral" onClick={() => fileRef.current?.click()}>
            Import
          </WButton>
          <WButton variant="subtle" color="neutral" onClick={onCopy}>
            Copy
          </WButton>
          <WButton variant="subtle" color="neutral" onClick={onPaste}>
            Paste
          </WButton>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(event) => onImport(event.currentTarget.files?.[0])}
          />
        </div>
        {notice ? <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400">{notice}</p> : null}
        {error ? <p className="mt-3 text-sm text-error-600 dark:text-error-400">{error}</p> : null}
      </WCard>

      <WCard
        title="Reminders"
        description="While this window is open, ping once when an open block starts. A closed app stays quiet. Off until you turn it on."
      >
        <WSwitch
          checked={reminders}
          onChange={(event) => {
            void onReminders(event.currentTarget.checked);
          }}
        >
          Remind me when a block starts
        </WSwitch>
      </WCard>

      <WCard title="This device" description="Clear the days and the desk stored here.">
        <WButton variant="subtle" color="error" onClick={() => setWipeOpen(true)}>
          Wipe this device
        </WButton>
      </WCard>

      <WModal
        open={pendingRestore !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
        size="sm"
        title="Restore this backup?"
        description="Days and desks on this device are replaced by the backup. Export or copy first if you still need what is here."
        close={
          <WButton
            color="neutral"
            variant="subtle"
            size="sm"
            icon="x"
            aria-label="Close"
            onClick={() => setPendingRestore(null)}
          />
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
                confirmRestore();
                close();
              }}
            >
              Restore
            </WButton>
          </>
        )}
      />

      <WModal
        open={wipeOpen}
        onOpenChange={setWipeOpen}
        size="sm"
        title="Wipe this device?"
        description="All days and desks on this device go away. A backup is the only way back."
        close={
          <WButton color="neutral" variant="subtle" size="sm" icon="x" aria-label="Close" onClick={() => setWipeOpen(false)} />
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
                wipeAll();
                close();
                flash("This device is empty.");
              }}
            >
              Wipe
            </WButton>
          </>
        )}
      />
    </div>
  );
}
