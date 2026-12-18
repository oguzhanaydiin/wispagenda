import { emptyDay, type SavedDay } from "./days";
import { toMinutes } from "./time";

const enabledKey = "wispagenda-reminders";
const sentKey = "wispagenda-reminded";

export function remindersEnabled() {
  try {
    return localStorage.getItem(enabledKey) === "on";
  } catch {
    return false;
  }
}

export function setRemindersEnabled(on: boolean) {
  try {
    localStorage.setItem(enabledKey, on ? "on" : "off");
  } catch {
    // Preference stays in memory for this session if storage rejects the write.
  }
}

export async function askReminderPermission() {
  if (typeof Notification === "undefined") return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function fireDueReminders(days: Record<string, SavedDay>, today: string, now: Date) {
  if (!remindersEnabled()) return;
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;

  const minutes = now.getHours() * 60 + now.getMinutes();
  const sent = readSent(today);
  const blocks = (days[today] ?? emptyDay()).blocks;

  for (const block of blocks) {
    if (block.status === "done" || block.status === "skipped") continue;
    const start = toMinutes(block.time);
    const end = toMinutes(block.end);
    if (minutes < start || minutes >= end) continue;
    if (sent.has(block.id)) continue;
    sent.add(block.id);
    const detail = [block.time + "–" + block.end, block.space].filter(Boolean).join(" · ");
    try {
      new Notification(block.title, { body: detail, tag: `${today}-${block.id}` });
    } catch {
      sent.delete(block.id);
    }
  }

  writeSent(today, sent);
}

function readSent(today: string) {
  try {
    const raw = localStorage.getItem(sentKey);
    if (!raw) return new Set<string>();
    const saved = JSON.parse(raw) as { day?: string; ids?: string[] };
    if (saved.day !== today || !Array.isArray(saved.ids)) return new Set<string>();
    return new Set(saved.ids);
  } catch {
    return new Set<string>();
  }
}

function writeSent(today: string, ids: Set<string>) {
  try {
    localStorage.setItem(sentKey, JSON.stringify({ day: today, ids: [...ids] }));
  } catch {
    // A missed write may ping the same block again later.
  }
}
