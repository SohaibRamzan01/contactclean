import { afterEach, expect, it, vi } from "vitest";
import { createStepTimer } from "@/lib/lab/timer";
afterEach(() => vi.restoreAllMocks());

it("returns values and records step and total wall-clock durations", async () => {
  let time = 100;
  vi.spyOn(performance, "now").mockImplementation(() => time);
  const timer = createStepTimer();

  expect(
    await timer.step("read", "Read", async () => {
      time += 84;
      return "value";
    }),
  ).toBe("value");

  time += 20;

  expect(timer.finish()).toEqual({
    steps: [
      {
        id: "read",
        label: "Read",
        ms: 84,
      },
    ],

    totalMs: 104,
  });

  const snapshot = timer.finish();
  snapshot.steps[0].ms = 0;
  expect(timer.finish().steps[0].ms).toBe(84);
});

it("propagates a failed step without marking it complete", async () => {
  const timer = createStepTimer();

  await expect(
    timer.step("ai", "AI", async () => {
      throw new Error("failed");
    }),
  ).rejects.toThrow("failed");

  expect(timer.finish().steps).toEqual([]);
});
