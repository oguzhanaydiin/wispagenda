const storageKey = "wispagenda-tour";
const openEvent = "wispagenda-tour-open";

export function tourDone() {
  try {
    return localStorage.getItem(storageKey) === "done";
  } catch {
    return false;
  }
}

export function finishTour() {
  try {
    localStorage.setItem(storageKey, "done");
  } catch {
    // The tour still closes for this session if storage rejects the write.
  }
}

export function replayTour() {
  try {
    localStorage.removeItem(storageKey);
  } catch {
    // Replay still opens for this session.
  }
  window.dispatchEvent(new Event(openEvent));
}

export function onTourReplay(handler: () => void) {
  window.addEventListener(openEvent, handler);
  return () => window.removeEventListener(openEvent, handler);
}

export function go(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
