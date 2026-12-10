"use client";
import { useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Check,
  CheckCheck,
  FileSpreadsheet,
  GitMerge,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/lab/site-header";
import { Hero } from "@/components/lab/hero";
import { Section } from "@/components/lab/section";
import { CtaFooter } from "@/components/lab/cta-footer";
import { UnderTheHood } from "@/components/lab/under-the-hood";
import { PipelineStrip } from "@/components/lab/pipeline-strip";
import { InputTabs } from "@/components/lab/input-tabs";
import { SamplePicker } from "@/components/lab/sample-picker";
import { RunButton } from "@/components/lab/run-button";
import { ModeBadge } from "@/components/lab/mode-badge";
import { JsonDrawer } from "@/components/lab/json-drawer";
import { Logo } from "@/components/brand/Logo";
import { HealingGrid } from "./healing-grid";
import { RawPreview } from "./raw-preview";
import { Stats, Results } from "./results";
import { cleanCsv, applyEnrichment, pipelineSteps } from "@/lib/clean/pipeline";
import { MAX_BYTES } from "@/lib/clean/csv";
import { useRun } from "@/lib/lab/use-run";
import type { CleanResult, Enrichment } from "@/lib/clean/types";
import type { RunResult, Step } from "@/lib/lab/types";
import samples from "@/data/samples/lists.json";
import recordings from "@/data/recorded/lists.json";

const recorded = recordings as Record<string, RunResult<CleanResult>>;
export function ContactDemo({ liveEnabled }: { liveEnabled: boolean }) {
  const [source, setSource] = useState("samples"),
    [selected, setSelected] = useState(samples[0].id);
  const [shown, setShown] = useState<CleanResult | null>(null);
  const [upload, setUpload] = useState<{ name: string; csv: string; rows: number } | null>(null);
  const [inputError, setInputError] = useState(""),
    [note, setNote] = useState(""),
    [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false),
    [completed, setCompleted] = useState(false);
  const uploadGeneration = useRef(0);
  const reduced = useReducedMotion();
  const sampleRun = useRun<never, CleanResult>(pipelineSteps);
  const live = useRun<
    { domains: { domain: string; companyName?: string }[] },
    { companies: Enrichment[] }
  >([{ id: "enrich", label: "Enrich companies" }]);
  const sample = samples.find((s) => s.id === selected)!;
  async function loadFile(file?: File) {
    const generation = ++uploadGeneration.current;
    setInputError("");
    setUpload(null);
    setShown(null);
    setNote("");
    setCompleted(false);
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) {
      setInputError("Choose a .csv file.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setInputError("Choose a CSV smaller than 200 KB.");
      return;
    }
    try {
      const csv = await file.text();
      if (generation !== uploadGeneration.current) return;
      const parsed = cleanCsv(csv);
      setUpload({ name: file.name, csv, rows: parsed.stats.rowsIn });
      setShown(parsed);
      setNote("Local preview ready. Clean contacts to finish company enrichment.");
    } catch (e) {
      if (generation === uploadGeneration.current)
        setInputError(
          e instanceof Error
            ? e.message
            : "Could not read this file. Try exporting it again as CSV.",
        );
    }
  }
  function changeSource(value: string) {
    uploadGeneration.current++;
    setSource(value);
    setShown(null);
    setUpload(null);
    setInputError("");
    setNote("");
    setCompleted(false);
  }
  async function run() {
    if (busy) return;
    setBusy(true);
    setNote("");
    setCompleted(false);
    try {
      if (source === "samples") {
        await sampleRun.runSample(recorded[selected]);
        setShown(recorded[selected].output);
        setCompleted(true);
      } else if (upload) {
        const local = cleanCsv(upload.csv);
        setShown(local);
        if (!local.domains.length) {
          setNote(
            "Cleaned locally. No company domains to enrich; personal mail domains are skipped.",
          );
        } else if (!liveEnabled) {
          setNote(
            "NO_KEY: AI enrichment is off. Your contacts are cleaned, merged, scored, and ready to download. Company details remain unknown.",
          );
        } else {
          const response = await live.runLive({ domains: local.domains.slice(0, 40) });
          if (response) {
            setShown(applyEnrichment(local, response.output.companies));
            setNote(
              `Cleaned. Company details are AI inferences, not verified facts.${local.domains.length > 40 ? ` Enriched the first 40 domains; ${local.domains.length - 40} remain unknown (demo limit).` : ""}`,
            );
          } else
            setNote(
              "Your list is cleaned and ready to download. Company enrichment was skipped; unknown details stay unknown.",
            );
        }
        setCompleted(true);
      }
    } finally {
      setBusy(false);
    }
  }
  const steps: Step[] =
    source === "samples" && busy
      ? sampleRun.steps
      : pipelineSteps.map((s) => ({
          ...s,
          status: !shown
            ? "idle"
            : busy && s.id === "enrich"
              ? "running"
              : source === "own" &&
                  s.id === "enrich" &&
                  (!completed || !shown.stats.enrichedCompanies)
                ? "skipped"
                : "done",
          ...(s.id === "enrich"
            ? {
                detail:
                  source === "samples"
                    ? "Placeholder inference"
                    : busy
                      ? "Awaiting AI response"
                      : !completed
                        ? "Not run in preview"
                        : shown?.stats.enrichedCompanies
                          ? "AI inference"
                          : "No inferred company details",
              }
            : {}),
        }));
  return (
    <>
      <SiteHeader>
        <Logo />
      </SiteHeader>
      <main id="main">
        <Hero
          title="A clean list. A clearer next move."
          subtitle="Messy contact lists in. A CRM you can trust out. Fix formats, merge duplicates, and find your next conversation — with a trail for every change."
          primaryCta="Clean a contact list"
          visual={<HealingGrid />}
        />
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-7 gap-y-3 px-5 pb-14 text-xs text-muted-foreground md:px-10">
          <span className="flex items-center gap-2">
            <Check className="size-3.5 text-ok" />
            CSV in. Clean CSV out.
          </span>
          <span className="flex items-center gap-2">
            <ShieldCheck className="size-3.5 text-ok" />
            Contacts stay in your browser
          </span>
          <span className="flex items-center gap-2">
            <GitMerge className="size-3.5 text-ok" />
            Every merge explained
          </span>
        </div>
        <Section id="try" className="pt-10 md:pt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Meet your list’s better half.
              </h2>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Try a fictional list or bring your own CSV. Review every change before you export.
              </p>
            </div>
            <span className="flex items-center gap-2 rounded-full border px-3 py-2 text-xs text-muted-foreground">
              <span className="size-1.5 rounded-full bg-brand" />
              Try it · no sign-up
            </span>
          </div>
          <div className="workspace">
            <div className="border-b p-5 sm:p-6">
              <InputTabs
                liveEnabled={liveEnabled}
                value={source}
                onValueChange={changeSource}
                disabled={busy}
                offlineNote="AI enrichment is off. Your CSV will still be cleaned, merged, and scored locally."
                samples={
                  <SamplePicker
                    samples={samples.map((s) => ({
                      ...s,
                      icon: <FileSpreadsheet className="size-5" />,
                    }))}
                    selected={selected}
                    disabled={busy}
                    onSelect={(id) => {
                      setSelected(id);
                      setShown(null);
                      setCompleted(false);
                      setNote("");
                    }}
                  />
                }
                own={
                  <div
                    className={`upload-zone ${dragging ? "upload-active" : ""}`}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!busy) setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragging(false);
                      if (!busy) void loadFile(e.dataTransfer.files[0]);
                    }}
                  >
                    <Upload className="mx-auto mb-3 size-6 text-muted-foreground" />
                    <label className="relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-md border bg-card px-4 text-sm font-medium has-focus-visible:ring-2 has-focus-visible:ring-ring">
                      <input
                        aria-label="Upload a contacts CSV"
                        type="file"
                        accept=".csv,text/csv"
                        disabled={busy}
                        className="absolute inset-0 w-full cursor-pointer opacity-0"
                        onChange={(e) => {
                          void loadFile(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                      Select a CSV file
                    </label>
                    <p className="mt-3 text-sm text-muted-foreground">
                      {upload
                        ? `${upload.name} · ${upload.rows} contacts`
                        : "or drop it here · up to 300 contacts / 200 KB"}
                    </p>
                    <p className="mt-2 text-xs leading-5 text-muted-foreground">
                      Names, email, phone, job title, company, country, last contacted.
                      <br />
                      Common header variants are matched automatically.
                    </p>
                  </div>
                }
              />
              {inputError && (
                <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-bad">
                  <X className="size-4" />
                  {inputError}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <RunButton
                  onRun={() => void run()}
                  loading={busy}
                  disabled={source === "own" && !upload}
                  label={source === "samples" ? "Clean the list" : "Clean contacts"}
                />
                <span className="max-w-72 text-xs leading-5 text-muted-foreground">
                  {source === "samples"
                    ? "Fictional data. Placeholder AI enrichment. No API call."
                    : "Cleaning runs locally. Only company domains and names go to AI."}
                </span>
              </div>
            </div>
            <div className="bg-muted/25 px-4 py-5 sm:px-6">
              <PipelineStrip steps={steps} />
            </div>
            <div aria-live="polite" aria-atomic="false" aria-busy={busy}>
              {shown ? (
                <motion.div
                  key={`${source}-${selected}-${completed}`}
                  initial={reduced ? false : { opacity: 0.7, scale: 0.98, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                >
                  <Stats result={shown} />
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3">
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <CheckCheck className="size-4 text-ok" />
                      {source === "samples"
                        ? "Sample clean-up"
                        : completed
                          ? "Clean-up complete"
                          : "Local preview"}{" "}
                      · scoring as of {shown.asOf}
                    </span>
                    {source === "samples" && <ModeBadge {...recorded[selected]} />}
                    <JsonDrawer result={shown} />
                  </div>
                  <Results key={`${source}-${selected}`} result={shown} />
                </motion.div>
              ) : source === "samples" ? (
                <RawPreview csv={sample.csv} title={sample.title} />
              ) : (
                <p className="p-10 text-center text-sm text-muted-foreground">
                  Your cleaned contacts will appear here. Choose a CSV to get started.
                </p>
              )}
              {note && <p className="border-t bg-muted/30 p-5 text-sm leading-6">{note}</p>}
              {source === "own" && live.error && completed && (
                <p role="status" className="border-t p-5 text-sm text-warn">
                  {!liveEnabled
                    ? "NO_KEY: AI enrichment is off. Local cleaning, merging, scoring, and export are available."
                    : live.error}
                </p>
              )}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-between gap-3 text-xs leading-6 text-muted-foreground">
            <p>
              {source === "samples"
                ? `About ${sample.id === "trade-show" ? "2 hours" : "1 hour"} of manual clean-up for ${sample.id === "trade-show" ? "60" : "30"} rows → seconds`
                : "Manual clean-up estimate: 2 minutes per row"}
              <br />
              (estimate: 2 min per row by hand; enrichment time varies)
            </p>
            <p>
              Green: fixed cell · Violet: merged contact · Warning icon: review
              <br />
              Company details are inferred. Review them before importing.
            </p>
          </div>
        </Section>
        <Section className="border-t">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Less housekeeping.
            <br />
            <span className="text-muted-foreground">More useful conversations.</span>
          </h2>
          <h3 className="mt-6 text-sm font-medium">What it handles</h3>
          <div className="mt-8 grid gap-9 md:grid-cols-3">
            {[
              {
                icon: GitMerge,
                title: "One person. One record.",
                text: "Match emails, phone numbers, and similar names at the same company. Keep the fullest record and latest contact date.",
              },
              {
                icon: CheckCheck,
                title: "Make the small things right.",
                text: "Fix name casing, standardise phones and countries, clear junk values, and flag the fields that need a human look.",
              },
              {
                icon: Sparkles,
                title: "Put the next move in focus.",
                text: "Infer company context from domains. Score completeness, seniority, and recency with transparent rules.",
              },
            ].map((f) => (
              <div key={f.title} className="border-t pt-6">
                <f.icon className="mb-5 size-6 text-ok" />
                <h3 className="text-lg font-semibold tracking-tight">{f.title}</h3>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{f.text}</p>
              </div>
            ))}
          </div>
        </Section>
        <UnderTheHood
          stack={["Next.js", "TypeScript", "Gemini", "Zod", "n8n", "HubSpot API", "Google Sheets"]}
          steps={[
            {
              title: "Pull your contacts",
              description:
                "This demo starts with CSV. A custom n8n workflow can pull from HubSpot, Pipedrive, or Google Sheets.",
            },
            {
              title: "Clean and find duplicates",
              description:
                "Plain TypeScript normalises fields and matches duplicates. Every correction and merge has an audit trail.",
            },
            {
              title: "Infer company context",
              description:
                "One Gemini batch uses only domains and company names. No people, contact details, or external research. Unknown stays unknown.",
            },
            {
              title: "Score with clear rules",
              description:
                "Completeness contributes 60 points, seniority up to 20, and recent contact up to 20. A: 75+, B: 50–74, C: below 50.",
            },
            {
              title: "Send it back, with receipts",
              description:
                "Download the clean CSV here. In a custom workflow, reviewed records and their audit log can be pushed back to your CRM.",
            },
          ]}
        />
        <div className="mx-auto max-w-[1200px] px-5 pb-14 md:px-10">
          <a href="#try" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium">
            Give your list a clean start
            <ArrowRight className="size-4" />
          </a>
        </div>
      </main>
      <CtaFooter />
    </>
  );
}
