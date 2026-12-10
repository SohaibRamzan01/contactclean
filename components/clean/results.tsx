"use client";
import { useState } from "react";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  GitMerge,
  Search,
  Download,
  ListFilter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { fields, labels, type CleanResult, type Contact, type Field } from "@/lib/clean/types";
import { exportCsv } from "@/lib/clean/csv";

function Score({ contact }: { contact: Contact }) {
  return (
    <span className="inline-flex min-w-24 items-center gap-2">
      <span className={`tier tier-${contact.tier.toLowerCase()}`}>{contact.tier}</span>
      <span className="w-10">
        <span className="block text-xs font-medium">
          {contact.score}
          <span className="text-muted-foreground">/100</span>
        </span>
        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted">
          <span className="block h-full bg-brand" style={{ width: `${contact.score}%` }} />
        </span>
      </span>
    </span>
  );
}
function Confidence({ value }: { value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
      <span
        className={`size-1.5 rounded-full ${value === "high" ? "bg-ok" : value === "medium" ? "bg-warn" : "bg-muted-foreground"}`}
      />
      {value === "unknown" ? "Not enriched" : `${value} confidence`}
    </span>
  );
}
function Cell({
  contact,
  field,
  result,
  after,
}: {
  contact: Contact;
  field: Field;
  result: CleanResult;
  after: boolean;
}) {
  const changes = after
    ? result.changes.filter((c) => contact.sourceRows.includes(c.row) && c.field === field)
    : [];
  const changed = changes.length > 0;
  const invalid =
    (field === "email" && contact.email && !contact.emailValid) ||
    (field === "phone" && contact.phone && !contact.phoneValid) ||
    (field === "lastContacted" && contact.flags.some((f) => f.startsWith("Date"))) ||
    (field === "country" && contact.flags.includes("Country needs review"));
  const content = (
    <>
      {field === "firstName" && (
        <span className="text-[10px] text-muted-foreground" aria-label="Source row">
          {contact.sourceRows.join("+")}
        </span>
      )}
      <span className="truncate">
        {contact[field] || <span className="text-muted-foreground">—</span>}
      </span>
      {invalid ? (
        <AlertTriangle className="size-3.5 shrink-0 text-warn" aria-label="Needs review" />
      ) : changed ? (
        <Check className="size-3 shrink-0 text-ok" aria-label="Changed" />
      ) : null}
    </>
  );
  return (
    <td className={`${changed ? "fixed-cell" : ""} ${invalid ? "invalid-cell" : ""}`}>
      {changed ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-between gap-3 px-3 text-left"
              aria-label={`${labels[field]}: ${contact[field] || "empty"}. ${changes.map((c) => `Before: ${c.before || "empty"}. After: ${c.after || "empty"}. ${c.reason}`).join("; ")}`}
            >
              {content}
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-80">
            {changes.map((c, i) => (
              <p key={i}>
                Row {c.row}: Before: {c.before || "empty"} → After: {c.after || "empty"} ·{" "}
                {c.reason}
              </p>
            ))}
          </TooltipContent>
        </Tooltip>
      ) : (
        <span className="flex min-h-11 items-center gap-2 px-3">{content}</span>
      )}
    </td>
  );
}
export function MergeGroups({ result }: { result: CleanResult }) {
  return (
    <div className="merge-list">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-sm font-semibold">
          <GitMerge className="size-4 text-info" />
          Merge groups
        </h3>
        <span className="rounded bg-muted px-2 py-1 font-mono text-xs">
          {result.mergeGroups.length}
        </span>
      </div>
      <p className="mb-5 text-xs leading-5 text-muted-foreground">
        Source row numbers start at 1, after the CSV header. Expand a group to inspect what stayed.
      </p>
      {result.mergeGroups.length ? (
        result.mergeGroups.map((g, i) => (
          <details key={i} className="group border-t py-1">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 text-sm">
              <span>
                <span className="block font-medium">
                  {g.kept.firstName} {g.kept.lastName}
                </span>
                <span className="text-xs text-muted-foreground">Rows {g.rows.join(", ")}</span>
              </span>
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="pb-4 text-xs leading-5">
              <p className="mb-3 text-info">{g.reasons.join(" · ")}</p>
              <dl>
                {fields
                  .filter((f) => g.kept[f])
                  .map((f) => (
                    <div key={f} className="mt-2">
                      <dt className="text-muted-foreground">{labels[f]}</dt>
                      <dd className="break-all font-mono">{g.kept[f]}</dd>
                    </div>
                  ))}
              </dl>
            </div>
          </details>
        ))
      ) : (
        <p className="py-5 text-sm text-muted-foreground">No duplicate contacts found.</p>
      )}
    </div>
  );
}

export function Results({ result }: { result: CleanResult }) {
  const [after, setAfter] = useState(true),
    [onlyChanges, setOnlyChanges] = useState(false),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(0);
  const mergedRows = new Set(result.mergeGroups.flatMap((g) => g.rows.slice(1)));
  const before: Contact[] = result.before.map((v, i) => ({
    ...v,
    id: `row-${i + 1}`,
    sourceRows: [i + 1],
    emailValid: true,
    phoneValid: true,
    flags: [],
    score: 0,
    tier: "C",
    domain: "",
    industry: "unknown",
    size: "unknown",
    confidence: "unknown",
  }));
  const source = after ? result.contacts : before;
  const filtered = source.filter(
    (c) =>
      (!onlyChanges ||
        result.changes.some((change) => c.sourceRows.includes(change.row)) ||
        c.sourceRows.length > 1) &&
      fields.some((f) => c[f].toLowerCase().includes(search.toLowerCase())),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / 50)),
    safePage = Math.min(page, pages - 1),
    visible = filtered.slice(safePage * 50, (safePage + 1) * 50);
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + exportCsv(result.contacts)], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "contactclean-contacts.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <TooltipProvider>
      <div className="border-t">
        <div className="result-toolbar flex flex-wrap items-center gap-3 border-b p-4">
          <div
            className="inline-flex rounded-lg bg-muted p-1"
            role="group"
            aria-label="Contact view"
          >
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={after === value}
                className={`min-h-11 rounded-md px-4 text-sm font-medium ${after === value ? "bg-card shadow-sm" : "text-muted-foreground"}`}
                onClick={() => {
                  setAfter(value);
                  setPage(0);
                }}
              >
                {value ? "After" : "Before"}
              </button>
            ))}
          </div>
          <label className="flex min-h-11 items-center gap-2 text-xs">
            <Switch
              checked={onlyChanges}
              onCheckedChange={(v) => {
                setOnlyChanges(v);
                setPage(0);
              }}
              aria-label="Show changes only"
            />
            Show changes only
          </label>
          <div className="relative min-w-36 flex-1">
            <Search className="absolute top-3.5 left-3 size-4 text-muted-foreground" />
            <label htmlFor="contact-search" className="sr-only">
              Search contacts
            </label>
            <Input
              id="contact-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search contacts…"
              className="h-11 pl-9"
            />
          </div>
          <Button variant="outline" onClick={download}>
            <Download className="size-4" />
            Download clean CSV
          </Button>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="outline" className="lg:hidden">
                <GitMerge />
                Merges ({result.mergeGroups.length})
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Review duplicate contacts</SheetTitle>
                <SheetDescription>
                  The source rows, match reasons, and values kept.
                </SheetDescription>
              </SheetHeader>
              <div className="p-5">
                <MergeGroups result={result} />
              </div>
            </SheetContent>
          </Sheet>
        </div>
        <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0">
            <div className="hidden md:block">
              <div
                className="data-scroll"
                role="region"
                aria-label="Contacts spreadsheet, scroll horizontally for more fields"
                tabIndex={0}
              >
                <table className="contact-grid">
                  <caption className="sr-only">
                    {after ? "Cleaned" : "Original"} contacts. Changed cells can be focused to
                    inspect their audit log.
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Row / First name</th>
                      {fields.slice(1).map((f) => (
                        <th scope="col" key={f}>
                          {labels[f]}
                        </th>
                      ))}
                      {after && (
                        <>
                          <th scope="col">Industry · inferred</th>
                          <th scope="col">Size · inferred</th>
                          <th scope="col">Lead score</th>
                        </>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((c) => (
                      <tr
                        key={c.id}
                        className={`${after && c.sourceRows.length > 1 ? "merged-row" : ""} ${!after && mergedRows.has(c.sourceRows[0]) ? "removed-row" : ""}`}
                      >
                        {fields.map((field) => (
                          <Cell
                            key={field}
                            contact={c}
                            field={field}
                            result={result}
                            after={after}
                          />
                        ))}
                        {after && (
                          <>
                            <td>
                              <span className="block px-3 py-2">
                                {c.industry}
                                <span className="mt-1 block">
                                  <Confidence value={c.confidence} />
                                </span>
                              </span>
                            </td>
                            <td>
                              <span className="px-3">{c.size}</span>
                            </td>
                            <td className="px-3">
                              <Score contact={c} />
                            </td>
                          </>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="divide-y md:hidden">
              {visible.map((c) => {
                const changes = result.changes.filter((change) =>
                  c.sourceRows.includes(change.row),
                );
                return (
                  <article
                    key={c.id}
                    className={`p-5 ${after && c.sourceRows.length > 1 ? "merged-row" : ""}`}
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div>
                        <h3
                          className={`font-semibold ${!after && mergedRows.has(c.sourceRows[0]) ? "line-through text-muted-foreground" : ""}`}
                        >
                          {c.firstName} {c.lastName || (!c.firstName ? "Unnamed contact" : "")}
                        </h3>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Source {c.sourceRows.length > 1 ? "rows" : "row"}{" "}
                          {c.sourceRows.join(", ")}
                        </p>
                      </div>
                      {after && <Score contact={c} />}
                    </div>
                    <dl className="space-y-2">
                      {fields
                        .slice(2)
                        .filter((f) => c[f])
                        .map((f) => (
                          <div key={f} className="text-xs">
                            <dt className="text-muted-foreground">{labels[f]}</dt>
                            <dd className="mt-0.5 break-all font-mono">{c[f]}</dd>
                          </div>
                        ))}
                    </dl>
                    {after && (
                      <>
                        <p className="mt-3 text-xs">
                          {c.industry} · Size: {c.size}
                        </p>
                        <Confidence value={c.confidence} />
                        {c.flags.map((flag) => (
                          <p key={flag} className="mt-2 flex gap-2 text-xs text-warn">
                            <AlertTriangle className="size-3.5 shrink-0" />
                            {flag}
                          </p>
                        ))}
                        {changes.length > 0 && (
                          <details className="mt-3">
                            <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-medium text-ok">
                              <ListFilter className="size-3.5" />
                              {changes.length} changes · inspect audit log
                            </summary>
                            <ul className="space-y-2">
                              {changes.map((change, i) => (
                                <li key={i} className="fixed-cell rounded-md p-2 text-xs">
                                  <strong>{labels[change.field]}</strong>
                                  <p className="my-1 break-all">
                                    <s className="text-muted-foreground">
                                      {change.before || "empty"}
                                    </s>{" "}
                                    → {change.after || "empty"}
                                  </p>
                                  <p>{change.reason}</p>
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                      </>
                    )}
                  </article>
                );
              })}
            </div>
            {visible.length === 0 && (
              <p className="p-10 text-center text-sm text-muted-foreground">
                No contacts match. Clear your search or turn off the changes filter.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 text-xs text-muted-foreground">
              <span>
                {filtered.length} {after ? "cleaned" : "source"} contacts ·{" "}
                {after
                  ? "Green cells have an audit trail"
                  : "Struck rows merge into another contact"}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Previous page"
                  disabled={safePage === 0}
                  onClick={() => setPage(safePage - 1)}
                >
                  <ChevronLeft />
                </Button>
                <span>
                  {safePage + 1} / {pages}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Next page"
                  disabled={safePage >= pages - 1}
                  onClick={() => setPage(safePage + 1)}
                >
                  <ChevronRight />
                </Button>
              </div>
            </div>
          </div>
          <aside className="hidden border-l bg-muted/20 p-5 lg:block">
            <MergeGroups result={result} />
          </aside>
        </div>
      </div>
    </TooltipProvider>
  );
}

export function Stats({ result }: { result: CleanResult }) {
  const s = result.stats;
  const items = [
    ["Rows in → out", `${s.rowsIn} → ${s.rowsOut}`],
    ["Duplicates merged", s.duplicatesMerged],
    ["Fields fixed", s.fieldsFixed],
    ["Invalid emails", s.invalidEmails],
    ["Companies enriched", s.enrichedCompanies],
  ];
  return (
    <dl className="stats-band">
      {items.map(([label, value], i) => (
        <div key={label} className="min-w-max px-5 py-5 sm:px-6">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd
            className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${i === 0 ? "text-foreground" : i === 3 && s.invalidEmails ? "text-warn" : "text-foreground"}`}
          >
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
