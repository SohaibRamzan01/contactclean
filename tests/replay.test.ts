import { afterEach, describe, expect, it, vi } from "vitest";
import { replayDurations, replayRun } from "@/lib/lab/replay";
import type { RunResult, Step } from "@/lib/lab/types";

const result: RunResult<string> = {
  mode: "sample",
  model: "example",

  steps: [
    {
      id: "a",
      label: "A",
      ms: 100,
    },
    {
      id: "b",
      label: "B",
      ms: 900,
    },
  ],

  totalMs: 1000,
  output: "done",
};

afterEach(() => vi.useRealTimers());

describe("recorded replay", () => {
  it.each([
    [100, 2500],
    [4000, 4000],
    [12000, 6000],
  ])("scales %i ms to %i ms", (ms, expected) => {
    expect(
      replayDurations([
        {
          id: "a",
          label: "A",
          ms,
        },
      ]),
    ).toEqual([expected]);
  });

  it("preserves proportions and handles zero-duration or empty recordings", () => {
    expect(replayDurations(result.steps)).toEqual([250, 2250]);

    expect(
      replayDurations(
        result.steps.map((step) => ({
          ...step,
          ms: 0,
        })),
      ),
    ).toEqual([1250, 1250]);

    expect(replayDurations([])).toEqual([]);
  });

  it("reports real timings and resolves only after playback", async () => {
    vi.useFakeTimers();
    const steps: Step[] = [];
    const replay = replayRun(result, (step) => steps.push(step));
    await vi.advanceTimersByTimeAsync(249);
    expect(steps.map((step) => step.status)).toEqual(["running"]);
    await vi.advanceTimersByTimeAsync(2251);
    expect(await replay).toBe("done");
    expect(steps.map((step) => [step.status, step.ms])).toEqual([
      ["running", 100],
      ["done", 100],
      ["running", 900],
      ["done", 900],
    ]);
  });

  it("cancels without emitting more steps", async () => {
    vi.useFakeTimers();
    const onStep = vi.fn();
    const replay = replayRun(result, onStep);

    const rejected = expect(replay).rejects.toMatchObject({
      name: "AbortError",
    });

    replay.cancel();
    await rejected;
    await vi.runAllTimersAsync();
    expect(onStep).toHaveBeenCalledTimes(1);
  });

  it("uses no delays with reduced motion", async () => {
    vi.useFakeTimers();

    expect(
      await replayRun(result, vi.fn(), {
        reducedMotion: true,
      }),
    ).toBe("done");

    expect(vi.getTimerCount()).toBe(0);
  });
});
