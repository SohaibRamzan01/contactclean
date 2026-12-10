# ContactClean

Messy contact lists in. A CRM you can trust out.

[Live demo](https://contactclean-sohaib.vercel.app) · [Source](https://github.com/SohaibRamzan01/contactclean)

ContactClean helps sales teams, agencies, and founders review a messy CRM export before importing it into HubSpot, Pipedrive, or a spreadsheet. Upload a CSV of up to 300 contacts / 200 KB, or explore fictional trade-show and webinar lists.

## What it does

- Parses quoted CSV fields, escaped quotes, embedded newlines, and common or slightly misspelled headers.
- Trims junk, fixes name casing, splits full names, lowercases and checks emails, maps country names, and formats phones for the UK, US, Pakistan, Germany, and Australia. Uncertain values are preserved and flagged.
- Groups duplicates by valid email, valid phone, then Jaro-Winkler name similarity of at least 0.92 at the same company email domain. Personal mail domains are excluded from fuzzy matches. Groups merge transitively, keeping the most complete field (valid values preferred) and latest valid contact date. Ties retain the earliest source value.
- Optionally sends company domains and names to Gemini in one batch (40 domains maximum per run). Company name, industry, size and confidence are **inferences**, not verified research. Unsupported sizes remain unknown. Other contact fields stay in the browser. Above 40 company domains, the remaining ones stay unknown and the UI explains the limit.
- Scores completeness (up to 60), title seniority (up to 20), and last contact recency (up to 20). CEO/founder: 20; director/head/VP: 15; manager: 10. Contact within 30 days: 20; 90 days: 10; 180 days: 5. Future or invalid dates: 0. Tiers: A ≥75, B 50–74, C <50. The scoring date is shown in the workspace.

Review before/after, searchable contacts, cell corrections and merge groups. Download a clean CSV or inspect/copy the complete JSON audit log. Spreadsheet formula prefixes are neutralised on export; valid E.164 phone numbers retain their plus prefix. CSV exports contain clean contact fields, scores, tiers, enrichment and source row numbers. The complete audit trail is available in JSON.

Mobile uses contact cards and a merge review sheet. Desktop uses a sticky-header spreadsheet with its own horizontal scroll. Results paginate at 50 contacts.

## How it works

`lib/clean/` contains deterministic TypeScript parsing, normalisation, Jaro-Winkler matching, merging, export and scoring. AI is used only for company inference through `POST /api/run`, with Zod input/output validation, body limits, rate limiting and a 30-second provider timeout. Prompts live in `lib/clean/prompts.ts` and explicitly prohibit invented facts or people.

The interface reuses the lab kit header, hero, pipeline, tabs, sample picker, run button, mode badge, JSON sheet, implementation notes and footer. The shared run hook and recorded replay power the demo. Shared server utilities handle Gemini, errors, timing and rate limits.

Without a Gemini key, local cleaning, deduplication, scoring and export still work. The enrichment endpoint returns `NO_KEY` and the workspace explains the skipped step. An AI or network failure also leaves the clean list available.

Samples contain 60 and 30 fictional source rows. Every company domain uses `.example`; `gmail.example` represents fictional personal mail. Included `data/recorded/lists.json` entries have `"recorded": "placeholder"`. Their deterministic results are computed from sample CSV; enrichment and timings are illustrative. Sample replay never calls an API. Manual-time estimates assume two minutes per source row; they are not measured savings.

## Stack

Next.js 15 App Router · React 19 · TypeScript · Tailwind 4 · shadcn/ui / Radix · Motion · Lucide · Zod 4 · Google Gemini · Vitest. Geist Variable and JetBrains Mono ship locally with Fontsource. No remote fonts or image assets are needed.

The integration diagram shows how a custom n8n workflow could connect HubSpot, Pipedrive and Google Sheets. Those integrations are explanatory, not connected in this demo.

## Run locally

Use Node.js 20.19+ (or 22.12+) with existing dependencies.

1. Copy `.env.example` to `.env.local`.
2. Optionally set `GEMINI_API_KEY` and `GEMINI_MODEL` to enable inference.
3. Run `npm run dev` and visit http://localhost:3000.

```sh
npm run build
npm run lint
npm test
npm run typecheck
```

Build and sample playback do not call AI or fetch fonts. The favicon is `public/favicon.svg`, referenced in layout metadata. Avoid Next metadata filename conventions in this apostrophe-containing project path.

## Record real sample enrichment

With the dev server on port 3000 and a Gemini key configured:

```sh
npm run record -- lists
```

The recorder cleans each sample locally, sends only company domains/names to `/api/run`, then combines real enrichment with the deterministic result in the shared `RunResult` format. It replaces `data/recorded/lists.json` only after all responses succeed and removes the placeholder marker. `node scripts/make-fixtures.cjs` deliberately regenerates the original placeholder fixtures; it is not a recording command.

## Data and deployment

The application does not persist or log uploaded lists. Company domains and names are sent to Google only when enrichment runs; provider API terms apply. Sample recording deliberately saves fictional output to disk.

Deploy on Vercel with optional Gemini environment variables. Rate limiting is process-local (8/minute, 60/day by default); a multi-instance deployment needs a shared store. Configure the hosting proxy to overwrite forwarded IP headers. A process restart resets limits.

## Built by Sohaib Ramzan — I build this kind of automation for businesses

[Portfolio / discuss a project](https://muhammadsohaib.vercel.app/?project=contactclean#contact) · [Hire on Upwork](https://www.upwork.com/freelancers/sohaibramzan) · [GitHub](https://github.com/SohaibRamzan01/contactclean)

MIT © 2026 Muhammad Sohaib Ramzan
