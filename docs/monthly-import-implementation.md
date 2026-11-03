# Monthly imports and dashboard

Approved scope: monthly Excel upload → validated preview → explicit confirmation → persistent local data on this server; historical PDF dashboard remains separate. User selected local persistence (not Google Sheets). FY2570 runs October 2026–September 2027; sample period October FY2570 is confirmed despite stale headers.

Implement a feature-local repository with atomic JSON persistence, cross-process write lock, revision-checked monthly replacement and source hash. Store normalized usage/expense records with provenance and nullable missing values. No live import is performed by the coding agent; the supplied sample is used in read-only parser/browser tests. Actual imports require clicking confirm in the web UI.

Dashboard `/dashboard?source=monthly&year=2570&from=1&to=3&mode=range`: fiscal month indices 1=October to 12=September; cumulative mode forces from=1. Support old monthly files in any selected FY, imported-year options, missing-month/brand coverage, known-only totals and per-team/brand breakdown. Keep historical `/dashboard?year=2568|2569` behavior and `/summary` unchanged.

Import `/printer/import`: choose year/month, .xlsx only, preview format issues/date conflicts/partial coverage, acknowledge warnings, explicitly replace an existing period only with matching revision. Reparse original file on confirmation, never trust client-provided totals. Dashboard reflects committed records immediately. Writes restricted to same-origin local-host requests because no authentication exists in this local MVP; production/multi-user deployment remains out of scope.

Add ExcelJS solely for XLSX parsing, limit compressed/uncompressed sizes and rows, reject unusable formulas and unexpected layouts. No execution of workbook formulas. Preserve invoice vs theoretical cost and 0.01 rounding gap; dash stays null; RICOH blank values are not zero. No automatic AKIN/MI name merging and no personal-name-to-team inference.

Tasks: domain/aggregation + tests; parser + workbook fixtures/tests; local repository + concurrency/duplicate tests; preview/commit API; upload UI and filters; dashboard integration; browser workflows and production checks. No unrelated redesign.

## Implemented behavior and verification (2026-11-02)

- Feature-local pure aggregation, XLSX parser, preview/commit route, atomic JSON repository and monthly dashboard are implemented. No changes to historical PDF values or summary selection behavior.
- Supported sheets: EPSON, RICOH, งบ ESPON/งบ EPSON, งบ Ricoh. Header-driven expense parsing; RICOH quantity columns explicitly validate the two-row format. Totals/footer rows are not transactions. Budget and RICOH source dates are checked against the chosen fiscal month and discrepancies require acknowledgment.
- Parser reads cached Excel formula results without executing formulas. ExcelJS `cell.result` preserves cached zero values that `cell.value` omits. XLSX compressed size, expanded archive size, entry count and sheet dimensions are limited.
- Usage and expense facts remain separate; missing money remains null, integer satang preserves ledger amounts, and unrounded invoice allocations/theoretical usage costs are retained separately. No user names are persisted as team names.
- Same-period duplicates require exact previewed revision plus explicit replacement. Hash-identical files assigned to different periods are rejected. A cross-process heartbeat lock recovers stale locks after 10 seconds; writes atomically replace the complete normalized store, retaining replaced records in history.
- Since Next may normalize its internal request URL to localhost, the same-origin guard checks the browser-facing Host authority (including port), not that internal URL alone. Cross-origin/non-loopback writes remain rejected.
- User correction: RICOH October FY2570 is confirmed zero usage. An explicit per-upload flag creates a sourced zero row when appropriate; it never fills missing expenses with zero, cannot admit an unrelated workbook and rejects any positive Print/Copy/total counter. Other periods do not inherit the checkbox. Per-brand month coverage accompanies partial cumulative totals.
- Browser tests use a separate production server on port3001 and `IQI_MONTHLY_DATA_DIR=tmp/monthly-e2e-store-*`. The source workbook is read-only; user-facing `.data` is not populated by test runs. Tests cover preview-before-write, actual file amounts, cumulative/custom range/year isolation, older-year backfill, explicit replacement/history, invalid-file preservation, origin guard and 320px layouts. Streaming Next error pages can carry HTTP200 while rendering not-found; invalid monthly query tests verify the rendered not-found state.
- Runtime dependencies added for actual capabilities: ExcelJS (XLSX parsing), proper-lockfile (cross-process lock recovery), its development TypeScript definitions, and official shadcn Input/Checkbox/Field/Label source primitives. Existing customized primitives were preserved; no cloud connection was added.

Run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`. Full browser exercise is `node tmp/monthly-e2e.cjs` against a fresh isolated store; it requires the local bundled Playwright/Chrome runtime. The default `.data` directory is reserved for user-confirmed imports through the app.

## Multi-file queue extension

The upload workspace now accepts drag/drop and multiple file selection, appends up to 20 queued XLSX files and retains the 5 MB per-file server limit. Metadata, preview, acknowledgment, replacement and result stay separate per file. Bulk actions run existing one-file API requests sequentially, isolate failures and skip completed files. Valid pending files with the same fiscal period cannot both confirm. Invalid/failed files are excluded until corrected and successfully re-previewed, at which point conflict checks apply again. Native file input remains keyboard accessible. No original Excel files, import history or monthly dashboard records are removed by queue actions.
