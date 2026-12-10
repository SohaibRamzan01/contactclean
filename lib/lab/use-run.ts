"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { replayRun, type Replay } from "./replay";
import type { ApiError, RunResult, Step } from "./types";
export type RunStatus = "idle" | "running" | "done" | "error";

const defaultSteps = [
  "Parse CSV",
  "Normalise",
  "Find duplicates",
  "Enrich companies",
  "Score leads",
].map((label, i) => ({
  id: ["parse", "normalise", "dedupe", "enrich", "score"][i],
  label,
}));

export function friendlyError(error: ApiError["error"]) {
  switch (error.code) {
    case "NO_KEY":
      return "Live AI is off for this demo. Try one of the samples.";
    case "RATE_LIMIT":
      return `The demo is busy. Try again in ${error.retryAfter ?? 60} seconds, or use a sample.`;
    case "TOO_LARGE":
      return "This input is too large. Please shorten it and try again.";
    case "BAD_INPUT":
      return "Please check your input and try again.";
    default:
      return "The AI could not complete this run. Please try again or use a sample.";
  }
}

export function useRun<TInput, TOut>(
  initialSteps: {
    id: string;
    label: string;
  }[] = defaultSteps,
) {
  const [steps, setSteps] = useState<Step[]>(() =>
    initialSteps.map((step) => ({
      ...step,
      status: "idle",
    })),
  );

  const [status, setStatus] = useState<RunStatus>("idle");
  const [result, setResult] = useState<RunResult<TOut> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const reduced = useReducedMotion();
  const generation = useRef(0);

  const active = useRef<{
    abort?: AbortController;
    replay?: Replay<TOut>;
    interval?: ReturnType<typeof setInterval>;
  }>({});

  const cancel = useCallback(() => {
    generation.current++;
    active.current.abort?.abort();
    active.current.replay?.cancel();
    clearInterval(active.current.interval);
    active.current = {};
  }, []);

  useEffect(() => cancel, [cancel]);

  function begin(
    nodes: {
      id: string;
      label: string;
    }[],
  ) {
    cancel();

    setSteps(
      nodes.map((step) => ({
        ...step,
        status: "idle",
      })),
    );

    setStatus("running");
    setError(null);
    setResult(null);
    return generation.current;
  }

  function fail(message: string) {
    setError(message);
    setStatus("error");

    setSteps((previous) =>
      previous.map((step) =>
        step.status === "running"
          ? {
              ...step,
              status: "error",
            }
          : step,
      ),
    );
  }

  async function runSample(recorded: RunResult<TOut>) {
    const id = begin(recorded.steps);

    const replay = replayRun(
      recorded,
      (step) => {
        if (id === generation.current)
          setSteps((previous) => previous.map((node) => (node.id === step.id ? step : node)));
      },
      {
        reducedMotion: reduced ?? window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      },
    );

    active.current.replay = replay;

    try {
      await replay;

      if (id === generation.current) {
        setResult({
          ...recorded,
          mode: "sample",
        });

        setStatus("done");
      }
    } catch {
      if (id === generation.current) fail("The sample could not be played. Please try again.");
    }
  }

  async function runLive(input: TInput) {
    const id = begin(initialSteps);
    const controller = new AbortController();
    active.current.abort = controller;
    let index = 0;

    setSteps((previous) =>
      previous.map((step, i) => ({
        ...step,
        status: i === 0 ? "running" : "idle",
        detail: i === 0 ? "Awaiting server confirmation" : undefined,
      })),
    );

    // Activity indicators are estimates; only the server can mark a step done.
    if (!reduced)
      active.current.interval = setInterval(() => {
        index = Math.min(index + 1, initialSteps.length - 1);

        setSteps((previous) =>
          previous.map((step, i) => ({
            ...step,
            status: i === index ? "running" : "idle",
            detail: i <= index ? "Awaiting server confirmation" : undefined,
          })),
        );
      }, 1200);

    const timeout = setTimeout(() => controller.abort(), 40_000);

    try {
      const response = await fetch("/api/run", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify(input),
        signal: controller.signal,
      });

      const payload = (await response.json()) as RunResult<TOut> | ApiError;

      if (id !== generation.current) return;

      if (!response.ok || "error" in payload) {
        fail(
          "error" in payload
            ? friendlyError(payload.error)
            : "The server could not complete this run. Please try again.",
        );

        return;
      }

      setSteps(
        payload.steps.map((step) => ({
          ...step,
          status: "done",
        })),
      );

      setResult(payload);
      setStatus("done");
      return payload;
    } catch {
      if (id === generation.current)
        fail(
          "Could not reach the demo in time. Check your connection and try again, or use a sample.",
        );
    } finally {
      clearTimeout(timeout);

      if (id === generation.current) clearInterval(active.current.interval);
    }
  }

  return {
    steps,
    status,
    result,
    error,
    runSample,
    runLive,
  };
}
