type IdleGlobals = typeof globalThis & {
  requestIdleCallback?: (
    callback: () => void,
    options?: { timeout?: number },
  ) => number;
  cancelIdleCallback?: (handle: number) => void;
};

/**
 * Runs work after the main thread is idle (React Native recommends this over
 * deprecated `InteractionManager.runAfterInteractions`).
 * Falls back to `setTimeout(0)` when `requestIdleCallback` is unavailable.
 */
export function scheduleWhenIdle(
  fn: () => void,
  options?: { timeout?: number },
): () => void {
  const g = globalThis as IdleGlobals;
  if (typeof g.requestIdleCallback === "function") {
    const id = g.requestIdleCallback(fn, {
      timeout: options?.timeout ?? 2_000,
    });
    return () => {
      if (typeof g.cancelIdleCallback === "function") {
        g.cancelIdleCallback(id);
      }
    };
  }
  const t = setTimeout(fn, 0);
  return () => clearTimeout(t);
}
