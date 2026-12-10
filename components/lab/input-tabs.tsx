"use client";
import type { ReactNode } from "react";
import { Info } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function InputTabs({
  samples,
  own,
  liveEnabled,
  value,
  onValueChange,
  disabled = false,
  offlineNote = "Live AI is off. You can explore the demo with a sample.",
}: {
  samples: ReactNode;
  own: ReactNode;
  liveEnabled: boolean;
  value?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  offlineNote?: string;
}) {
  return (
    <Tabs
      defaultValue="samples"
      value={value}
      onValueChange={onValueChange}
      className="min-w-0 gap-6"
    >
      <TabsList aria-label="Input source" className="min-h-12">
        <TabsTrigger disabled={disabled} value="samples" className="min-h-11 px-5">
          Samples
        </TabsTrigger>
        <TabsTrigger disabled={disabled} value="own" className="min-h-11 px-5">
          Your own
        </TabsTrigger>
      </TabsList>
      <TabsContent value="samples">{samples}</TabsContent>
      <TabsContent value="own" className="space-y-3">
        {!liveEnabled && (
          <p className="flex items-start gap-2 text-sm leading-6 text-info">
            <Info className="mt-1 size-4 shrink-0" aria-hidden="true" />
            {offlineNote}
          </p>
        )}
        {own}
      </TabsContent>
    </Tabs>
  );
}
