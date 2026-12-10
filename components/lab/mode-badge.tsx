import { CirclePlay, Radio } from "lucide-react";
import type { RunResult } from "@/lib/lab/types";

export function ModeBadge({
  mode,
  model,
  recorded,
}: Pick<RunResult<unknown>, "mode" | "model" | "recorded">) {
  const Icon = mode === "sample" ? CirclePlay : Radio;
  return (
    <span className="inline-flex min-w-0 items-start gap-1.5 text-xs leading-5 text-muted-foreground">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-info" aria-hidden="true" />
      <span className="break-words">
        {recorded === "placeholder"
          ? "Sample · placeholder enrichment"
          : mode === "sample"
            ? "Recorded run · sample"
            : `Live AI · ${model}`}
      </span>
    </span>
  );
}
