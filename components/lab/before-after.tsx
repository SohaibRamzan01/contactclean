import type { ReactNode } from "react";

export function BeforeAfter({ before, after }: { before: ReactNode; after: ReactNode }) {
  return (
    <div className="grid min-w-0 overflow-hidden rounded-xl border md:grid-cols-2">
      <div className="min-w-0 border-b p-5 md:border-r md:border-b-0 md:p-8">
        <h3 className="mb-5 text-sm font-medium text-muted-foreground">Before</h3>
        {before}
      </div>
      <div className="min-w-0 bg-card p-5 md:p-8">
        <h3 className="mb-5 text-sm font-medium text-brand">After</h3>
        {after}
      </div>
    </div>
  );
}
