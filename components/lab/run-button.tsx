"use client";
import { useEffect } from "react";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RunButton({
  onRun,
  loading = false,
  disabled = false,
  label = "Clean contacts",
}: {
  onRun: () => void;
  loading?: boolean;
  disabled?: boolean;
  label?: string;
}) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key === "Enter" &&
        !event.repeat &&
        !disabled &&
        !loading
      ) {
        event.preventDefault();
        onRun();
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onRun, disabled, loading]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button
        type="button"
        className="min-h-12 px-5"
        onClick={onRun}
        disabled={disabled || loading}
        aria-busy={loading}
        aria-keyshortcuts="Control+Enter Meta+Enter"
      >
        {loading ? (
          <LoaderCircle
            aria-hidden="true"
            className="motion-safe:animate-[spin_var(--dur-3)_var(--ease-out)_infinite]"
          />
        ) : (
          <ArrowRight aria-hidden="true" />
        )}
        {loading ? "Running…" : label}
      </Button>
      <span className="text-xs text-muted-foreground">
        <kbd className="font-sans">Ctrl / ⌘ + Enter</kbd>
      </span>
    </div>
  );
}
