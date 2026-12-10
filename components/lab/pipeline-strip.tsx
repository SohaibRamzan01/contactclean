"use client";
import { Check, Circle, LoaderCircle, X, Minus } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { Step } from "@/lib/lab/types";
import { cn } from "@/lib/utils";

const icons = {
  idle: Circle,
  running: LoaderCircle,
  done: Check,
  error: X,
  skipped: Minus,
};

export function PipelineStrip({ steps }: { steps: Step[] }) {
  const reduced = useReducedMotion();

  return (
    <div aria-live="polite" aria-atomic="true">
      <p className="sr-only">
        {steps
          .map(
            (step) =>
              `${step.label}: ${step.status}${step.ms !== undefined ? `, ${(step.ms / 1000).toFixed(2)} seconds` : ""}`,
          )
          .join(". ")}
      </p>
      <ol className="flex min-w-0 flex-col sm:flex-row" aria-label="Run pipeline">
        {steps.map((step, index) => {
          const Icon = icons[step.status];

          return (
            <li
              key={step.id}
              className="relative flex min-w-0 flex-1 gap-3 pb-6 last:pb-0 sm:flex-col sm:pb-0 sm:pr-3 sm:last:pr-0"
            >
              {index < steps.length - 1 && (
                <div
                  aria-hidden="true"
                  className="absolute top-9 left-[17px] h-[calc(100%-36px)] w-px bg-border sm:top-[17px] sm:left-9 sm:h-px sm:w-[calc(100%-36px)]"
                >
                  <motion.div
                    className="h-full w-full origin-top bg-brand sm:origin-left"
                    initial={false}
                    animate={{
                      opacity: step.status === "done" ? 1 : 0,
                      scale: step.status === "done" ? 1 : 0,
                    }}
                    transition={{
                      duration: reduced ? 0 : 0.24,
                      ease: [0.2, 0, 0, 1],
                    }}
                  />
                </div>
              )}
              <span
                aria-hidden="true"
                className={cn(
                  "relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full border bg-card",
                  step.status === "done" && "border-ok/30 text-ok",
                  step.status === "error" && "border-bad/30 text-bad",
                  step.status === "running" &&
                    "border-brand text-brand motion-safe:animate-[lab-pulse_var(--dur-3)_var(--ease-out)_infinite_alternate]",
                  (step.status === "idle" || step.status === "skipped") && "text-muted-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "size-4",
                    step.status === "running" &&
                      "motion-safe:animate-[spin_var(--dur-3)_var(--ease-out)_infinite]",
                  )}
                />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">{step.label}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {step.status === "idle"
                    ? "Waiting"
                    : step.status === "running"
                      ? "Running"
                      : step.status === "done"
                        ? "Complete"
                        : step.status === "skipped"
                          ? "Skipped"
                          : "Failed"}
                  {step.ms !== undefined && (
                    <span className="ml-2 font-mono">{(step.ms / 1000).toFixed(2)} s</span>
                  )}
                </p>
                {step.detail && <p className="mt-1 text-xs text-muted-foreground">{step.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
