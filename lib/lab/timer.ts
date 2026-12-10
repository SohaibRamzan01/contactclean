import type { RunResult } from "./types";

export function createStepTimer() {
  const start = performance.now();
  const steps: RunResult<unknown>["steps"] = [];

  return {
    async step<T>(id: string, label: string, fn: () => Promise<T>): Promise<T> {
      const begin = performance.now();
      const value = await fn();

      steps.push({
        id,
        label,
        ms: Math.round(performance.now() - begin),
      });

      return value;
    },

    finish() {
      return {
        steps: steps.map((step) => ({
          ...step,
        })),

        totalMs: Math.round(performance.now() - start),
      };
    },
  };
}

export type StepTimer = ReturnType<typeof createStepTimer>;
