import { CircleAlert, RotateCcw, CirclePlay } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorState({
  message,
  onRetry,
  onSample,
}: {
  message: string;
  onRetry: () => void;
  onSample: () => void;
}) {
  return (
    <div role="alert" className="rounded-xl border border-bad/30 bg-bad/5 p-5">
      <div className="flex gap-3">
        <CircleAlert className="mt-0.5 size-5 shrink-0 text-bad" aria-hidden="true" />
        <div>
          <p className="font-medium">Run could not complete</p>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">{message}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="outline" className="min-h-11 px-4" onClick={onRetry}>
          <RotateCcw aria-hidden="true" />
          Try again
        </Button>
        <Button variant="ghost" className="min-h-11 px-4" onClick={onSample}>
          <CirclePlay aria-hidden="true" />
          Use a sample instead
        </Button>
      </div>
    </div>
  );
}
