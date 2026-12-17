import { clearDays, loadDays, saveDays, type SavedDay } from "./days";
import { clearDesk, loadAllDesks, saveAllDesks, type DayDesk } from "./desk";

export type BackupFile = {
  version: 1;
  app: "wispagenda";
  exportedAt: string;
  days: Record<string, SavedDay>;
  desk: Record<string, DayDesk>;
};

export function buildBackup(): BackupFile {
  return {
    version: 1,
    app: "wispagenda",
    exportedAt: new Date().toISOString(),
    days: loadDays(),
    desk: loadAllDesks(),
  };
}

export function downloadBackup() {
  const backup = buildBackup();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const stamp = backup.exportedAt.slice(0, 10);
  const link = document.createElement("a");
  link.href = url;
  link.download = `wispagenda-backup-${stamp}.json`;
  link.click();
  URL.revokeObjectURL(url);
}

export async function copyBackup() {
  const backup = buildBackup();
  await navigator.clipboard.writeText(JSON.stringify(backup, null, 2));
}

export async function readClipboardBackup() {
  const raw = await navigator.clipboard.readText();
  if (!raw.trim()) throw new Error("The clipboard is empty.");
  return raw;
}

export function parseBackup(raw: string): BackupFile {
  const data = JSON.parse(raw) as BackupFile;
  if (!data || data.app !== "wispagenda" || data.version !== 1) {
    throw new Error("This file is not a Wispagenda backup.");
  }
  if (!data.days || typeof data.days !== "object") {
    throw new Error("This backup is missing the days.");
  }
  if (!data.desk || typeof data.desk !== "object") {
    throw new Error("This backup is missing the desk.");
  }
  const days: Record<string, SavedDay> = {};
  for (const [key, day] of Object.entries(data.days)) {
    if (!day || !Array.isArray(day.blocks) || !Array.isArray(day.tasks)) continue;
    days[key] = { blocks: day.blocks, tasks: day.tasks };
  }
  return { ...data, days, desk: data.desk };
}

export function applyBackup(backup: BackupFile) {
  saveDays(backup.days);
  saveAllDesks(backup.desk);
  return backup.days;
}

export function wipeDevice() {
  clearDays();
  clearDesk();
}
