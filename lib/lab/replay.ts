import type { RunResult, Step } from "./types";

export function replayDurations(steps: RunResult<unknown>["steps"]): number[] {
  if (!steps.length) return [];

  const weights = steps.map((step) => Math.max(0, step.ms));
  const total = weights.reduce((sum, ms) => sum + ms, 0);
  const target = Math.min(6000, Math.max(2500, total));
  return weights.map((ms) => (total > 0 ? (ms / total) * target : target / steps.length));
}

export type Replay<T> = Promise<T> & {
  cancel: () => void;
};

/** Visual playback only; recorded timings are never changed. Cancel rejects with AbortError. */
export function replayRun<T>(
  result: RunResult<T>,
  onStep: (step: Step) => void,
  options: {
    reducedMotion?: boolean;
  } = {},
): Replay<T> {
  const controller = new AbortController();
  const reduced =
    options.reducedMotion ??
    (typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const durations = replayDurations(result.steps);

  const promise = (async () => {
    for (const [index, step] of result.steps.entries()) {
      controller.signal.throwIfAborted();

      onStep({
        ...step,
        status: "running",
      });

      if (!reduced && durations[index] > 0)
        await new Promise<void>((resolve, reject) => {
          const abort = () => {
            clearTimeout(timeout);
            reject(new DOMException("Playback cancelled", "AbortError"));
          };

          const timeout = setTimeout(() => {
            controller.signal.removeEventListener("abort", abort);
            resolve();
          }, durations[index]);

          controller.signal.addEventListener("abort", abort, {
            once: true,
          });
        });

      controller.signal.throwIfAborted();

      onStep({
        ...step,
        status: "done",
      });
    }

    controller.signal.throwIfAborted();
    return result.output;
  })() as Replay<T>;

  promise.cancel = () => controller.abort();
  return promise;
}
