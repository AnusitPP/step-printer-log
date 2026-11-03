# Verification record

## Budget equals calculated brand print charges — 3 November 2026

- Per user definition, the monthly budget card now displays combined EPSON/RICOH calculated charges, with brand subtotals and rate explanation. Removed the unavailable allocation ring/remaining-budget placeholders. It excludes rental and keeps source invoice totals unchanged.
- Updated RICOH BW rate from 0.28 to 0.80 baht/page; RICOH color remains 2.80, EPSON BW0.25/color2.50. Uses the existing integer-satang calculation for complete rows, preserving missing values and applying the derived rate to existing imports without rewriting them. Updated preview rate text and arithmetic regressions.
- All 40 tests, typecheck and production build passed. Browser synthetic fixture verified EPSON 100BW+10color=50 baht, RICOH=108 baht, combined card=158 baht and the 0.80 rate hint. No user data written.

## Flatter upload layout and spacing — 3 November 2026

- Removed the outer framed monthly-status container; its title/year selector now sit directly above the 12 month cards. Month cards use a smaller radius and no visible shadow. Empty queue/file-grid wrappers no longer create multiple flex gaps; page sections now use a consistent 16px gap and header actions align centrally.
- Year selection, statuses, uploads and saved records are unchanged. Typecheck, lint and production build passed. `tmp/import-spacing-e2e.cjs` checked header gap, no enclosing card, shadow-free 12-card grid, year switching, queued-file rendering and 320px overflow. Desktop screenshot inspected; read-only/unsaved fixtures only.

## Stable preview cards with confirmation popup — 3 November 2026

- Preview no longer expands a queued file across the grid. Its reserved action slot becomes **ดูข้อมูล**, opening a scrollable Radix dialog with the existing tables, source rows, warnings, acknowledgment, replacement confirmation and commit action. Batch preview does not auto-open dialogs. Successful imports retain a compact Dashboard link instead of adding a large success panel.
- Previewed/successful cards and queue items use semantic pale-green background/border; error borders take precedence. Added theme success tokens. Existing validation, explicit acknowledgments, revision replacement and backend behavior are unchanged.
- Typecheck, lint and production build passed. `tmp/preview-popup-e2e.cjs` verified unchanged document x/y/width/height before/after batch preview, computed green colors, no inline confirmation fields, popup dismissal/reopening, required acknowledgments, guarded new import/replacement, saved history and mobile bounds. Desktop card/dialog screenshots inspected. Writes were limited to copied fixtures in `tmp/preview-popup-store`, never user records.

## Compact file cards and upload button — 3 November 2026

- Removed the visible drop-zone/file-input panel and added an **อัพโหลด** header button backed by the existing native multiple-file chooser. Whole-page drop feedback/listeners remain active. Queue mini-cards and per-file controls now use compact responsive grids; a file preview expands across the grid to retain readable review/confirmation controls.
- File errors/invalid formats and duplicate-period conflicts show their cause at the top and a thin semantic destructive border on both queue and control cards. Border color explicitly overrides the existing global border reset. Resolving a conflict clears its error styling. Validation, acknowledgments and replacement checks are unchanged.
- Typecheck, lint and production build passed. `tmp/compact-upload-e2e.cjs` passed chooser-button selection, native page-wide drop, duplicate error headers and computed red border color, compact placement, resolution, full-width preview and 320px layout. Desktop screenshot inspected. Isolated preview only; no records written.

## Queue mini-cards and period hint — 3 November 2026

- Queue summary now lists compact cards with filename, detected/selected fiscal period and current processing/error/conflict/waiting/ready/success status. Filename anchors jump to per-file controls; long queues scroll locally. Source-period evidence moved into the existing Info hint beside each filename; metadata controls and preview button share a responsive row.
- Existing confirmations, replacement checks, file validation and upload/storage behavior are unchanged. Typecheck, lint and production build passed.
- `tmp/queue-mini-cards-e2e.cjs` passed mixed valid/invalid file cards, period/status updates, removal, preview/acknowledgment readiness, filename anchors, hidden sheet evidence/Info click and 320px width. Isolated previews only; no records written.

## Compact import/check layout — 3 November 2026

- On desktop, upload area and queue summary/actions now share a 2:1 row. Each file places fiscal-year/month controls and preview action beside a dedicated sheet-period evidence panel. Mobile stacks these areas; preview tables remain full-width. File detection, validation, acknowledgments, locks and submission behavior are unchanged.
- Typecheck, lint and production build passed. `tmp/import-layout-e2e.cjs` verified desktop column placement, real-workbook period detection/preview, metadata visibility, controls and 320px overflow/stacking. Desktop screenshot inspected. Preview only on isolated `tmp/import-layout-store`; no records written.

## Year-filtered upload status cards — 3 November 2026

- Replaced the imported-month table with a year selector and 12 fiscal-month cards (October–September), showing uploaded/missing status. Saved cards retain filename, Bangkok import time, dashboard link and confirmed deletion; missing cards show pending upload. Calendar-year labels account for October fiscal rollover. Server supplies the current fiscal year as the initial selection.
- Existing multi-file queue, whole-page drop, detection, preview/confirmation and storage are unchanged. Changing displayed year never changes queued-file periods.
- Typecheck, lint and production build passed. `tmp/import-year-cards-e2e.cjs` passed 12-card coverage/status counts, year isolation, date labels, source links, cancel/delete refresh, preservation of the other year and 320px layout. Desktop screenshot inspected. Deletion was limited to copied fixtures in `tmp/import-year-cards-store`, never user records.

## Hide five dashboard sections — 3 November 2026

- Removed the monthly expense sidebar, usage-category placeholder, brand-detail table, team-detail table and source/notes section as requested. Remaining monthly, printer, team and expense charts plus headline cards remain available. Content spans the freed sidebar space; source records, warnings and calculations are unchanged.
- Typecheck, lint and production build passed. Production browser check confirmed all five sections absent, remaining charts/three cards present, full-width desktop layout and no overflow at 320px. Used isolated fixtures read-only.

## Vertical team-usage chart — 3 November 2026

- Monthly team chart now uses paired vertical BW-gray/color-yellow bars, alphabetic team labels rotated 45 degrees, formatted numeric page axis and matching legend, following the supplied reference. Type/team controls and exact source-value table remain available.
- Wide team lists scroll inside the chart; the page does not overflow on mobile. Missing values remain null; totals, imports and historical PDF charts are unchanged.
- Typecheck and production build passed. `tmp/team-vertical-e2e.cjs` checked a synthetic 22-team fixture, axis labels/values, grouped bars, type/team filters and table values, local scrolling at 320px and absence of browser errors. Desktop chart inspected. Only isolated synthetic fixture data was used.

## Compact information hints — 3 November 2026

- Monthly explanatory notes/descriptions now appear through small gray Info icons, including monthly usage, missing printer data, rate/team/source explanations and expense-rail notes. General dashboard guidance moved into the title hint. Source warnings and empty-state feedback remain accessible in their existing sections. Historical PDF cards retain their default description layout.
- Shared Radix popover hint supports hover/focus reading, click/tap pinning, click-away/Escape dismissal and mobile collision bounds. Visual icon is 14px with a 28px target. No dependencies or stored data changed.
- Typecheck, lint and production build passed. Browser check `tmp/info-hints-e2e.cjs` passed hidden-by-default notes, hover-to-content movement, mouse leave, click pin/outside dismissal, keyboard focus/Escape, all requested note texts, 320px bounds and historical PDF regression. Test fixtures were read-only.

## Non-adjacent monthly comparison — 3 November 2026

- Added calendar comparison mode with independently toggled months within the selected fiscal year. Canonical URL month lists are validated, deduplicated and fiscally ordered; empty/invalid selections are rejected. Reload restores selection; cancel discards drafts.
- Aggregation filters the exact selected-month set, preserving selected missing months as null and excluding skipped months from totals, charts, source records and coverage denominators. Header/cards identify selected months; monthly chart explains comparison versus aggregate card totals.
- All 40 tests, typecheck, lint and production build passed. New regressions cover query validation and exclusion of intermediate imported months from usage/invoice totals. Browser test `tmp/compare-months-e2e.cjs` passed Sep/Oct/Dec toggles, deselection, empty guard, exact 3-month tables and coverage, reload/cancel, mobile and invalid selection rendering. Isolated fixtures were read-only.

## Compact cards and calendar dialog — 3 November 2026

- Removed the circled lower sections of the three headline cards: budget rental/excess/footer, internal-printing source footer, and printer-rate breakdown/footer. Underlying values, detailed tables and calculations remain unchanged.
- Replaced the header filter strip with an **แสดงข้อมูล** button next to upload. A Radix dialog (existing dependency, standard shadcn composition) offers a themed fiscal-month calendar with single-month, range, fiscal-year-to-month and full-year selection. Month labels show the correct Buddhist calendar year; reversed range endpoints normalize. Pending ranges cannot apply; cancel/Escape discards drafts and reopening restores the applied period.
- Typecheck, lint and production build passed. Production browser test `tmp/calendar-filter-e2e.cjs` verified trimmed content, 12 months, range/single/full-year navigation, pending-range blocking, cancellation/reset/Escape and 320px layout. Desktop header/dialog and mobile dialog screenshots inspected. Isolated fixtures were read-only; no imports changed and no dependencies added.

## Numbered legacy-style cards using Excel — 2 November 2026

- Replaced headline cards in the requested order: budget, internal printing, printers. Uses current Excel period totals, stacked color/BW shares and EPSON/RICOH rate calculations; no historical PDF numbers are substituted.
- Budget card displays reported invoice expense/rental/excess. Approved allocation is absent from the import schema, so the ring percentage and remaining budget remain explicitly unavailable. Unknown usage and zero totals never generate fabricated percentages or NaN widths.
- Typecheck and production build passed. `tmp/numbered-cards-e2e.cjs` passed card order, fixture totals/shares, absent-budget handling, missing brand/empty period, 320px width and no browser errors. Desktop screenshot inspected. Isolated fixtures were read-only; persisted user records unchanged.

## Compact header period filter — 2 November 2026

- Removed the monthly view's Excel/PDF source selector and moved its existing fiscal-year/month filter into a horizontal header strip beside the page title and upload link. Mode is now a labelled select; all-month selection and range validation retain their existing behavior. PDF routes remain available directly.
- Typecheck and production build passed. Browser check `tmp/header-filter-e2e.cjs` passed selector removal, single header filter, all-month/range-to-year navigation, 320px width and no page errors. Desktop screenshot inspected; no persisted data changed.

## Three headline summary cards — 2 November 2026

- Monthly dashboard now starts with three rectangular cards: total usage with color/BW detail; invoice expense with rental/excess detail; and calculated print charges split EPSON/RICOH with their rates and known subtotal. Uses existing aggregated values and rate constants, preserving unknown amounts and all stored data.
- Cards span the dashboard above the charts and expense rail, align in three columns on desktop and stack on mobile. Historical PDF presentation is unchanged.
- Typecheck, lint and production build passed. `tmp/summary-cards-e2e.cjs` checked three-card alignment, exact fixture values (18 pages, 30 baht invoice, 11.25 baht calculated EPSON), unknown RICOH, empty periods, 320px width and no browser errors. Screenshots captured; desktop inspected. Tests used isolated existing fixtures read-only.

## Monthly graphs aligned with PDF dashboard — 2 November 2026

- Reused PDF chart/card/legend/table primitives for monthly color/BW usage, printer breakdown and team ranking. Team controls filter all/color/BW and individual teams. Expense bars separate rental and excess with source-value tables. Existing rates, source details, period filters and invoice tables remain available.
- Missing Excel values stay null with no PDF placeholder bars. Employee/project classification explicitly remains unavailable; no user-to-team mapping or historical PDF figures are fabricated. No calculations, storage contracts or dependencies changed.
- Typecheck, lint and production build passed. React component review checked hook order, unique section IDs, accessible controls and shared chart data/table mappings. Production check `tmp/monthly-charts-e2e.cjs` passed paired bars, team/type filtering, exact tables/null gaps, expense split, empty periods, unchanged historical PDF and 320px width with no page errors. Desktop/mobile screenshots were captured and desktop inspected. Used existing isolated test fixtures read-only, never user imports.

## Workbook-heading period selection — 2 November 2026

- Supersedes filename-based defaults: queued uploads automatically call read-only `intent=detect`, sharing bounded uploads, archive/workbook limits and local-origin protection. Reads explicit Thai month/calendar-year titles across sheets (first 15 rows, at most 60 columns), deduplicates merged-cell titles and converts October–December into the next fiscal year.
- Consistent headings preselect the period and display sheet/title evidence. Missing/conflicting headings stay blank. Filename differences warn without overriding headings. Manual corrections remain available; queue processing is locked while reading. Detection never imports, replaces or migrates records; differing sheet periods require review rather than automatic file splitting.
- 36 tests, lint, typecheck and production build passed. Regression tests cover the supplied May2569 wording, merged titles, Thai digits, October fiscal rollover, missing titles and sheet disagreement.
- Production browser test `tmp/header-period-e2e.cjs` passed header selection independent of filenames, both-sheet evidence, conflict/missing-title blocking and manual override. It used isolated `tmp/header-period-store`; no records were written.

## Automatic per-file period selection — 2 November 2026

- Removed the universal October FY2570 queue defaults. Unambiguous Thai/English filename month names and Buddhist fiscal years now preselect each file independently; short 68/69/70 and Thai digits are supported. Unknown/conflicting names remain blank rather than guessing. Numeric months/calendar years are intentionally left for manual selection.
- Preview blocks incomplete periods; blank files do not cause duplicate-period conflicts. Manual changes reset previews and update the explanation. RICOH-zero remains preselected only for October FY2570. Existing replacement confirmation/revision checks remain in place; existing records are not migrated.
- 35 tests, lint, typecheck and production build passed. `tmp/auto-period-e2e.cjs` passed mixed 2568/2569/2570 queue selection, correctly routed per-file previews, unknown-period blocking, manual override/reset and zero-confirmation scope. The browser test used isolated `tmp/auto-period-store`, previewed only and wrote no records.

## Delete imported month — 2 November 2026

- Imported-month rows now offer a delete action with fiscal year/month/source-file confirmation. Active records are removed, their prior revision remains in history, and dashboard totals/latest-month selection refresh from remaining imports. A deleted month can be imported again.
- DELETE uses the existing local same-origin guard, explicit confirmation and exact revision/period matching. Save/delete share the heartbeat lock and atomic replacement. UI processing locks prevent overlapping submissions; cancellation and failures preserve visible records.
- All 34 tests, lint, typecheck and production build passed. Repository regression covers stale/wrong-period rejection, independent-month preservation, persisted history, missing-month totals and reimport.
- Production browser test `tmp/delete-import-e2e.cjs` passed cancel/no request, confirmation text, failed request preservation, origin/confirmation/revision rejection, successful row removal/history, latest-dashboard fallback, empty dashboard and mobile layout. Only copied fixtures in `tmp/delete-import-store` were deleted; no user imports were changed. Historical records have no restore UI.

## Latest-month landing dashboard — 2 November 2026

- Plain `/dashboard` and the root redirect select the latest imported fiscal year/month as a single-month range. Backfilled uploads cannot displace a newer fiscal period. Explicit ranges/PDF bookmarks remain available, and no imports retains an empty current-period view.
- Monthly presentation reuses the PDF layout, heading, KPI rows and expense sidebar. Shows pages, color/black-and-white usage and total expenses; rental remains in the sidebar and tables. Filters remain available below the overview. Missing amounts remain unknown; no annual PDF comparisons are reused.
- 33 tests, typecheck, lint and production build passed. Production browser check `tmp/latest-dashboard-e2e.cjs` covers root/latest-month selection, shared layout, rental display, custom ranges, historical PDF, empty periods, 320px width and absence of page errors. Test fixtures use isolated `tmp/latest-dashboard-store`; user imports are unchanged.

## Whole-page file drop and rental display — 2 November 2026

- `/printer/import` accepts file drops anywhere in the viewport, including the sidebar and scrolled content, with a full-window overlay. Native multiple-file selection remains available. Busy submissions reject additions; text drags remain untouched; listeners are removed on navigation.
- Rental KPI and summary-table columns were restored in the monthly dashboard and import preview at the user's request. Stored rental data, total calculations and source-row audit details are unchanged.
- All 32 tests, lint, typecheck and production build pass. Production browser check `node tmp/page-drop-e2e.cjs` passed body/sidebar/scrolled drops, native input, no duplicates, overlay cancellation, text-drop preservation, busy guard, navigation cleanup/re-entry and 320px layout.
- Browser checks used isolated port3001 and `IQI_MONTHLY_DATA_DIR=tmp/page-drop-e2e-store`. Only preview requests were made; no imports were written.

## Current dashboard entry — 2 November 2026

- `/dashboard` now defaults to current monthly Excel data, current fiscal year and fiscal months October through the current Bangkok month. Root redirect is unchanged. No data in that fiscal year remains empty even when older imports or historical PDF data exist.
- Added current/PDF source selector in both views; explicit monthly ranges and old PDF year bookmarks remain supported. Import workspace and sidebar Dashboard links return to the plain entry URL.
- 32 tests pass, including four selection tests for current/future fiscal defaults, Bangkok September/October boundary, historical bookmarks and range validation. Lint, typecheck and production build pass.
- Production browser test `node tmp/current-dashboard-entry-e2e.cjs` passed plain/root entry, empty-current view with old monthly data present, current↔PDF switching, historical bookmark, explicit old monthly view, import-page return link, mobile width and fresh current-data visibility after import.
- Test persistence used `IQI_MONTHLY_DATA_DIR=tmp/current-dashboard-entry-store` on isolated port3001. No actual user records were created, replaced, moved or removed.

## Multi-file drag/drop — 2 November 2026

- `npm test`: 28/28 passed; lint, typecheck and production build passed. No runtime dependencies or API/storage contracts changed.
- Extracted the existing per-file controls/preview into `import-file-card.tsx`; `import-workspace.tsx` owns queue, native multi-file/drop input, progress, sequential batch requests and synchronous submission locks. Shared helper `import-queue.ts` validates files and identifies queued-period conflicts.
- Production browser test `node tmp/batch-upload-e2e.cjs` passed native DataTransfer drop, drag highlight, native multiple-file selection, appending/removing files, per-file period and RICOH-zero state, duplicate-period blocking, preview-all with no early writes and mixed unsupported files.
- Injected a confirmation failure for one file: other files committed successfully; failed file re-previewed and retried; the already successful file was sent only once. Existing-period replacement remained disabled until its separate explicit confirmation. Stored current records and replacement history were checked.
- Single-file compatibility, 20-file queue cap and 320px layout passed; screenshots inspected. Independent review found no actionable issue. A browser-discovered invalid/failed-file conflict edge was fixed with a failing-then-passing regression and reviewed again.
- Tests use `IQI_MONTHLY_DATA_DIR=tmp/batch-import-e2e-store` on isolated port3001; no user-facing imports were created or replaced. Queue clearing/removal only changes unsaved browser state. Per-file commits are independent, not an atomic multi-file transaction.

## Monthly Excel dashboard — 2 November 2026

- `npm test`: 26/26 passed. `npm run lint`, `npm run typecheck` and final `npm run build` passed. Build includes dynamic `/dashboard`, `/printer/import` and `/api/printer/import` plus the existing summary flow.
- Read-only real source parsing matches EPSON 28,636 pages, 27,850.00 rental and 30,632.34 excess; reported ledger expense is 58,482.34. Preserves invoice rounding difference and stale period labels. RICOH quantity zero is a separate user-confirmed fact for October FY2570; expense blanks remain null.
- Production browser workflow on isolated port3001 passed actual Excel preview-before-write and confirmed commit; cumulative and custom-month filtering; fiscal-year isolation; older-month/year backfill; revision-checked replacement and retained history; bad-file non-destruction; local-origin rejection; invalid monthly query not-found rendering; 320px layouts; per-period RICOH checkbox defaults.
- Store persistence was verified by a second repository instance and via fresh browser page loads. Concurrency, stale-lock recovery and duplicate-revision checks passed. No process restart was used as a substitute for checking disk persistence.
- Regression tests cover RICOH reordered quantity headers, source date mismatch, cached zero formula results, zero acknowledgment versus missing money, unrelated workbook rejection even with zero acknowledgment, and positive Print/Copy counters with blank or inconsistent zero totals.
- Independent review findings on RICOH header/period checks, abandoned-lock recovery and no-usage counter conflicts were fixed and checked again. Host normalization between localhost and127.0.0.1 is covered by a separate same-origin regression test.
- Test data and test XLSX fixtures reside only in ignored `tmp/monthly-e2e-store-*` and `tmp/`. Default `.data/monthly-imports.json` remained absent after all browser tests; the source Excel file was not modified. Actual user imports require the app confirmation step.
- Normalized data persists locally; original uploaded binaries are not retained. This local MVP has no user/role authentication or cloud integration and only accepts same-origin loopback writes. Back up `.data` when moving servers. Detailed usage and constraints are in README and `docs/monthly-import-implementation.md`.

## Phase A structural refactor — 2 November 2026

- Scope: existing features only. No route/query behavior, source data, formulas, wording, palette, package manifest or lockfile was changed. No Sheets, Excel import, auth or deployment was added.
- `npm test`: 17 tests passed, including characterization of missing source years, ranking ties/immutability, expense rounding, presentation scaling/nulls and ESLint boundary regressions.
- `npm run lint`, `npm run typecheck`, `npm run build`: passed. Root redirect and dynamic `/dashboard` and `/summary` routes remain available.
- Full dashboard models and the presentation-mapped summary models deep-equal the pre-refactor JSON for both fiscal years (`npx tsx tmp/refactor-model-compare.ts`).
- Five route states at 1440px and 390px preserve rendered text in all 10 captures (`node tmp/refactor-snapshot.cjs after`). Mobile captures and chooser captures matched pixel hashes. Some desktop chart/canvas captures varied across repeated captures of unchanged code; this is not a pixel-perfect screenshot assertion. Before/after screenshots were inspected and no source CSS was changed.
- `node tmp/summary-year-entry-check.cjs`: passed fiscal-year chooser, one-year-only output, topic application, year-specific PNG/PDF downloads, reload/change-year navigation, invalid/empty/repeated summary-year 404, mobile chooser and dashboard entry.
- `node tmp/refactor-summary-behavior.cjs`: passed topic counts 1–8, empty/all states, pause/replay, fullscreen, simulated font failure and successful export retry, synchronous double-click export lock, team print-type filter and dashboard-year fallback. Test selectors were corrected to use the actual Radix radiogroup/radio semantics.
- Reopened both downloaded PDFs with pypdf: one 1200×675pt page each; PNGs are 4800×2700. Rendered the final PDF for visual inspection.
- Static TypeScript imports: 63 source files, 138 edges, no cycles detected. This check does not cover every dynamic dependency. ESLint checks domain/application imports and shared-domain purity, including relative paths.
- An independent review found a shared-domain lint gap. A regression test first failed, then passed after the shared-domain rule combined both domain and shared restrictions. Follow-up review found no remaining important findings.
- Existing browser scripts require the local bundled Playwright/Chrome runtime; no portable CI setup or dependency upgrade was added.
- There is no Git repository in this folder. Reversible source/test/config baseline: `tmp/refactor-baseline-20261102`. Backup `.ts`/`.tsx` files have `.snapshot` appended so `tsc` does not compile duplicate source. To restore, copy the desired backup file and strip that suffix; retain the backup until the refactor is accepted. Screenshots, model JSON and task ledger are in `tmp/refactor-checks/` and are ignored by the project's existing `tmp/` rule.

## Historical verification

Verified 22 October 2026.

- `npm run lint`: passed, no warnings.
- `npm run typecheck`: passed.
- `npm test`: 3 tests passed. Initial run failed because the calculation module was not yet implemented; subsequent run passed after implementing domain/use case/adapter.
- `npm run build`: passed with `/dashboard` server rendering and root redirect.
- Chrome browser smoke: both years render correct headline KPIs; year URL survives reload; team print-type and team selectors work; invalid year falls back to 2569; root redirects to `/dashboard`; no browser page errors; no document overflow at 390px in either year.
- Inspected full-page desktop and mobile screenshots. Reviewed source text alongside rendered PDF pages 1-5 and 7-8. Null monthly gaps are intentional.
- Independent code review found muted text contrast too low. Darkened text token and chart labels; no material correctness/architecture findings remained.

Known development-tool limitation: full `npm audit` reports 5 high entries in the eslint-config-next -> fast-glob -> micromatch -> braces development dependency chain. Suggested automated fix downgrades eslint-config-next to 14, so it was not applied to a Next 16 project. No production dependency vulnerability was reported by `npm audit --omit=dev`.

No deployment, external API or integration was created.
