# ContactClean design system

ContactClean combines a crisp, light product introduction with a dense contact review workspace. Its signature is a miniature spreadsheet that fixes name casing and phones, merges duplicate records, then reveals scores. The working interface prioritises scanability and an accessible audit trail.

## Tokens

`app/globals.css` holds the theme in `:root`. Background is near-white (`oklch(0.985 0.002 250)`), cards are white, ink is slate (`oklch(0.24 0.025 255)`), and the brand is electric green (`oklch(0.62 0.17 150)`). Muted text is `oklch(0.47 0.02 255)`. Dark green `--ok` supports readable status labels. `--warn`, `--bad` and violet `--info` accompany icons and text.

`--fixed-bg` is a soft green cell fill; `--invalid-bg` is pale amber; `--merge-border` is violet. Merge borders are 1px. `--shadow-ink` supplies offset, layered shadows to the hero sheet and workspace. The base radius is 10px, with 14px workspace frames. Focus uses a 2px `--ring` outline with 4px offset.

Geist Variable is the interface and heading face. JetBrains Mono Variable is reserved for spreadsheet cells, row identifiers and JSON. Display headings use tight tracking and short lines; body text is 14–18px with generous leading. Fonts ship from installed Fontsource packages.

## Layout and components

Sections cap at 1200px with 20px mobile / 40px desktop gutters and 64px / 100px vertical spacing. The shared header is sticky. The hero pairs a large heading with a six-row animated spreadsheet and stacks below desktop. The workspace groups sample/upload input, pipeline, computed stats, toolbar, spreadsheet and merge review.

Desktop has a sticky table header and first column, horizontal scrolling only inside the spreadsheet, and a merge sidebar. Contacts paginate at 50 rows. Below 768px, contact cards replace the grid. Below 1024px, merge review is a sheet. Mobile stats scroll as chips. Sample choices use native radios; source tabs and before/after controls are keyboard accessible.

Controls have at least 44px touch targets and visible focus. Results use polite live regions. A labelled Sheet exposes selectable JSON and a copy action. Empty, running, success, offline and error states use explicit language.

## Motion

Shared ease is `cubic-bezier(0.2,0,0,1)` with 120/240/400ms durations. The signature sheet loops through six field repairs, a duplicate collapse and score reveal. Results land at scale 0.98 with an 8px rise over 240ms. Pipeline connections animate with transform and opacity. Reduced motion disables the hero timer, animations, transitions and artificial sample delays. Placeholder enrichment and illustrative timings are explicitly labelled.
