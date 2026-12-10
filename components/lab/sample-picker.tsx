"use client";
import { useId, type ReactNode } from "react";
import { Check, FileText } from "lucide-react";
import { cn } from "@/lib/utils";

export function SamplePicker({
  samples,
  selected,
  onSelect,
  disabled = false,
}: {
  samples: {
    id: string;
    title: string;
    meta: string;
    icon?: ReactNode;
  }[];
  selected: string;
  onSelect: (id: string) => void;
  disabled?: boolean;
}) {
  const name = useId();

  return (
    <fieldset disabled={disabled} className="disabled:opacity-60">
      <legend className="mb-3 text-sm font-medium">Choose a sample</legend>
      <div className="grid gap-3 md:grid-cols-3">
        {samples.map((sample) => (
          <label
            key={sample.id}
            className={cn(
              "relative flex min-h-28 min-w-0 cursor-pointer items-start gap-3 rounded-xl border p-4 has-focus-visible:ring-2 has-focus-visible:ring-ring",
              selected === sample.id ? "border-brand bg-brand/5" : "bg-card hover:bg-muted",
            )}
          >
            <input
              className="sr-only"
              type="radio"
              name={name}
              value={sample.id}
              checked={selected === sample.id}
              onChange={() => onSelect(sample.id)}
            />
            <span className="mt-0.5 text-muted-foreground" aria-hidden="true">
              {sample.icon ?? <FileText className="size-4" />}
            </span>
            <span className="min-w-0 pr-3">
              <span className="block text-sm font-medium">{sample.title}</span>
              <span className="mt-1.5 block text-xs leading-5 text-muted-foreground">
                {sample.meta}
              </span>
            </span>
            {selected === sample.id && (
              <Check className="absolute top-3 right-3 size-3.5 text-brand" aria-hidden="true" />
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
