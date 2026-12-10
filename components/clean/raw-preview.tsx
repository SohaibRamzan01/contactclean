"use client";

import { FileWarning } from "lucide-react";
import { parseCsv } from "@/lib/clean/csv";

const PREVIEW_ROWS = 12;

/** The sample list exactly as it arrives: messy headers, casing and formats, before any cleaning. */
export function RawPreview({ csv, title }: { csv: string; title: string }) {
  const [headers = [], ...rows] = parseCsv(csv);
  const shown = rows.slice(0, PREVIEW_ROWS);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <p className="flex items-center gap-2 text-sm font-medium">
          <FileWarning className="size-4 text-warn" aria-hidden="true" />
          {title}: as exported, before clean-up
        </p>
        <p className="font-mono text-xs text-muted-foreground">
          {rows.length} rows · {headers.length} columns
        </p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] border-collapse font-mono text-xs">
          <caption className="sr-only">First {shown.length} rows of the raw sample CSV</caption>
          <thead>
            <tr className="bg-muted/40 text-left text-muted-foreground">
              {headers.map((h) => (
                <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, i) => (
              <tr key={i} className="border-t">
                {headers.map((_, j) => (
                  <td key={j} className="whitespace-nowrap px-4 py-2.5">
                    {row[j] || <span className="text-muted-foreground">(empty)</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t px-5 py-4 text-sm text-muted-foreground">
        Showing {shown.length} of {rows.length} rows. Press “Clean the list” to fix formats, merge
        duplicates, enrich companies and score every lead.
      </p>
    </div>
  );
}
