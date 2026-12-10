"use client";
import { Braces, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function JsonDrawer({ result }: { result: unknown }) {
  const json = JSON.stringify(result, null, 2) ?? "null";

  async function copy() {
    try {
      await navigator.clipboard.writeText(json);
      toast.success("JSON copied to clipboard");
    } catch {
      toast.error("Copy failed. Select the JSON and copy it manually.");
    }
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="min-h-11 px-3">
          <Braces aria-hidden="true" />
          View JSON
        </Button>
      </SheetTrigger>
      <SheetContent className="w-[calc(100%-20px)] min-w-0 sm:max-w-xl">
        <SheetHeader className="pr-16">
          <SheetTitle>Run result</SheetTitle>
          <SheetDescription>
            The complete contact output, change log, and merge audit trail.
          </SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <Button variant="outline" className="min-h-11 px-4" onClick={copy}>
            <Copy aria-hidden="true" />
            Copy JSON
          </Button>
        </div>
        <pre
          tabIndex={0}
          aria-label="Result JSON"
          className="m-4 mt-0 min-h-0 overflow-auto rounded-lg border bg-background p-4 font-mono text-xs leading-6 whitespace-pre-wrap break-all"
        >
          {json}
        </pre>
      </SheetContent>
    </Sheet>
  );
}
