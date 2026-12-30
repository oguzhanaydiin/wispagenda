export type LandTarget = {
  kind: "block" | "task";
  id: string;
};

const key = "wispagenda-land";

export function setLand(target: LandTarget) {
  try {
    sessionStorage.setItem(key, JSON.stringify(target));
  } catch {
    // Search still opens the day if this session cannot keep the match.
  }
}

export function takeLand(): LandTarget | null {
  try {
    const raw = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    if (!raw) return null;
    const saved = JSON.parse(raw) as LandTarget;
    if ((saved.kind !== "block" && saved.kind !== "task") || typeof saved.id !== "string" || !saved.id) return null;
    return saved;
  } catch {
    return null;
  }
}

export function landId(target: LandTarget) {
  return `${target.kind}-${target.id}`;
}
