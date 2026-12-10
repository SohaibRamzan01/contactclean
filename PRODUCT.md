# ContactClean

## Platform

Web. Next.js 15.5 App Router, React 19, TypeScript and Tailwind CSS 4.

## Purpose

A contact-list clean-up workspace for sales teams, agencies and founders with messy HubSpot, Pipedrive or spreadsheet exports. Visitors can review fictional samples or upload a CSV, inspect every correction and merge, then export clean contacts.

## Current example

ContactClean parses and normalises CSV, merges duplicates, optionally infers company context from domains through Gemini, and scores leads with deterministic rules. Samples run locally with explicitly marked placeholder enrichment. Contact rows stay in the browser; only company domains and names go to the server for live inference. Uploaded input is not persisted or logged.

## Binding constraints from the brief

- Crisp light theme, electric green brand, local Geist Variable and JetBrains Mono fonts. A miniature spreadsheet fixes its cells and merges a duplicate in the hero.
- CSV input is limited to 300 rows and 200 KB. Company enrichment is limited to 40 unique company domains per run. Free mail is skipped and uncertain company details stay unknown.
- Accessible controls, reduced-motion support and layouts down to 360px.
- Installed packages only; no network calls during build.
- All work stays in this project. Keep favicon in public and avoid Next metadata file conventions because the folder contains an apostrophe.
- Portfolio and Upwork contact links are supplied by the owner. Repository: https://github.com/SohaibRamzan01/contactclean. Live: https://contactclean.vercel.app.
