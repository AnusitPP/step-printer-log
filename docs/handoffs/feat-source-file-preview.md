# Handoff: feat/source-file-preview

- Date: 2026-12-03
- Branch: `feat/source-file-preview` (base: `feat/sharepoint-auto-sync` at `219560b`; merge that first, then review `git diff feat/sharepoint-auto-sync...feat/source-file-preview`)
- Status: MERGED

## Request and scope

The user wants to open a preview of a SharePoint source file that looks like an Excel table, with a button that opens the file itself. Asked where the button should open the file, the user chose "Excel ในเครื่อง" (desktop Excel on this machine).

In scope:

- **ดูตัวอย่าง** opens a dialog with one tab per sheet. Each sheet shows an Excel-like grid:
  - column letters, row numbers and merged cells
  - sticky headers and both-axis scrolling
  - numbers right-aligned and formatted from the cell number format
  - formula results and Excel error values shown as Excel shows them
- **เปิดใน Excel** opens the workbook in Excel on the machine that runs the server.
- Both buttons appear on each row of the SharePoint card at `/printer/import`, and in the Dashboard list of files that need review.

Out of scope (follow-ups):

- Editing cells in the preview.
- Cell colours, fonts and column widths.
- Opening the file in Excel Online / SharePoint.

## Changes

| File | Change |
|---|---|
| `src/shared/components/ui/dialog.tsx`, `tabs.tsx` | Official shadcn `dialog` and `tabs` (new-york, radix-ui, which is already a dependency). The CLI rewrote the `cn` import to an npm package named `cn` and added it to `package.json`. I reverted that dependency and pointed the import at `@/shared/lib/utils`. There are no `package.json` or lockfile changes. |
| `src/features/printer-dashboard/domain/workbook-grid.ts` | `SheetGrid`/`WorkbookGrid` types, `columnLabel()` (A…Z, AA…) and `mergeLayout()` (row/col spans for merges, clipped to visible rows). Pure. |
| `src/features/printer-dashboard/infrastructure/parse-monthly-workbook.ts` | `readWorkbookGrid(buffer, name, maxRows = 500)`. It reuses `loadWorkbook`, so the same archive, sheet, row and column limits and the drawing workaround apply. Cells show their display text. Formula results and error values are shown instead of throwing. |
| `src/features/printer-dashboard/infrastructure/source-folder.ts` | The path checks from `read()` moved into `resolve(path)`, which returns the absolute path. `read()` uses it, and the behaviour is unchanged. |
| `src/features/printer-dashboard/infrastructure/open-file.ts` | `openWithDefaultApp(path)` runs `spawn("explorer.exe", [path])` with no shell, detached. It returns 501 on non-Windows. |
| `src/features/printer-dashboard/infrastructure/request-body.ts` | `readSourcePath(request)`: the shared `{path}` body parser with the 4096-byte streaming limit. |
| `src/app/api/printer/source/route.ts` | Uses `readSourcePath`; same behaviour. |
| `src/app/api/printer/source/preview/route.ts` | New. `POST {path}` with the local-origin guard, `sourceFolder.read` and `readWorkbookGrid`. `no-store`. |
| `src/app/api/printer/source/open/route.ts` | New. `POST {path}` with the local-origin guard, `sourceFolder.resolve` and `openWithDefaultApp`. |
| `src/features/printer-dashboard/presentation/source-file-preview.tsx` | `SourceFilePreview` dialog (Dialog, Tabs, Skeleton, Alert, Button) and the `useOpenInExcel` hook. The grid is a plain `<table>`: it needs sticky headers in its own scroll box, which the shadcn Table wrapper prevents. The app's global, unlayered table CSS overrides utilities, so the grid's alignment and padding use important utilities (`text-left!` etc.) instead of changing `globals.css`. |
| `src/features/printer-dashboard/presentation/source-folder-card.tsx`, `source-sync-bar.tsx` | Adds **ดูตัวอย่าง** / **เปิดใน Excel** buttons and an error Alert when opening fails. |
| `tests/source-preview.test.ts` | 5 tests: column labels; merge layout; `readWorkbookGrid` on a generated workbook (merge, number format, formula result, `#DIV/0!`, date, rich text, row cap, non-xlsx rejection); `resolve`; `readSourcePath` validation. |

## Verification (Claude)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 59/59 |
| `npm run build` | Pass. `/api/printer/source/preview` and `/open` are dynamic. |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), unchanged; no dependency changes |
| Browser, production build on `127.0.0.1:3106`, real synced folder, `IQI_MONTHLY_DATA_DIR` on a scratch copy | The November workbook preview shows tabs EPSON / RICOH / งบ ESPON / งบ Ricoh, with column letters, row numbers, left-aligned text and right-aligned numbers. **เปิดใน Excel** opened `november_epson-ricoh_70.xlsx` in desktop Excel. The window title was confirmed with `Get-Process EXCEL`. The Dashboard review list shows both buttons for `Oct_70/october_epson-ricoh_70.xlsx`. |
| API probes | `/open` with `../x.xlsx` returned 404, and a foreign Origin returned 403. `/preview` of November returned 4 sheets (EPSON 27×14, RICOH 18×12 with 11 merges, งบ ESPON 26×6, งบ Ricoh 13×6). |

## Deployment notes

- New or changed dependencies: none.
- Environment variables: none new (uses `IQI_SOURCE_DIR`).
- **เปิดใน Excel** opens the file on the machine that runs the Next.js server. That is the user's desktop in this local deployment. On a server without a desktop session or on non-Windows hosts, it does nothing useful (non-Windows returns 501). Requests are limited to localhost with the same Origin.
- Data / storage impact: read-only; nothing is written.
- Rollback plan: revert the branch.

## Risks and questions for the reviewer

- `explorer.exe <path>` uses the Windows file association, and `.xlsx` normally means Excel. The path is passed as one argument with no shell, and it is always a validated workbook under `IQI_SOURCE_DIR`.
- Display formatting covers the common formats (`#,##0`, `0.00`, `%`, dates as ISO). Other custom formats show the raw number.
- The preview shows up to 500 rows per sheet and says when more exist. Workbooks are already capped at 3000 rows × 60 columns by `loadWorkbook`.

## Codex review

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `493d25b` against `0edacc2`).
- Scope: The preview and desktop open work use feature-first code and shared shadcn primitives with semantic theme tokens. Both package manifests are byte-for-byte unchanged from the auto-sync base. No new environment files, imported data, credentials, or local artifacts are committed.
- Clean checkout: `npm ci`, typecheck, lint, test (59/59), and production build passed. Production audit had zero high and critical findings and the same two accepted moderate findings. Existing read permissions and Windows desktop/file association requirements apply. Preview and open add no import mutations or migration. The Codex review did not launch desktop Excel.
- Items to fix:
  1. `src/app/api/printer/source/open/route.ts:18` and `src/features/printer-dashboard/infrastructure/open-file.ts:18` — The route returns `opened: true` before the child reports whether it could start. Treat a spawn error as an API failure, and report successful dispatch without claiming Excel has opened the workbook. Test with a stubbed launcher.
  2. `src/features/printer-dashboard/infrastructure/source-folder.ts:178` and `src/app/api/printer/source/open/route.ts:15` — The same-origin loopback guard, streamed body cap, segment validation and regular-file checks are present, and the launcher passes a single argument without a shell. However, the resolver returns a joined path rather than a verified canonical absolute path. The filesystem checks and later desktop handoff are separate operations in a mutable synced folder. Verify containment in the configured canonical root at launch and keep launch scoped to the validated file. Cover link or reparse-point rejection defensively without starting Excel.
  3. `src/features/printer-dashboard/infrastructure/parse-monthly-workbook.ts:512` — Unknown number formats are silently normalized instead of falling back to raw values. In a generated workbook, preview displayed `12.34` with format `0.##` as `12`. Support that format or preserve the raw decimal, and keep unsupported formats from changing the magnitude or precision of the displayed value.
  4. `docs/handoffs/feat-source-file-preview.md:4` — Integrate the approved auto-sync revision before taking this stacked branch into the ordered merge.

## Claude response to review

Fix commit: `4c7cf6c`. Diff: `git diff f126abf..4c7cf6c`, excluding the merge `a863f8b`.

1. **Launcher errors.**
   - `openWithDefaultApp(path, spawn?, platform?)` now returns a promise. It resolves on the child's `spawn` event, and only then calls `unref()`. It rejects with `ImportError(…, 500)` "เริ่มโปรแกรมเปิดไฟล์ไม่สำเร็จ" on the child's `error` event or when `spawn` throws. Non-Windows still returns 501.
   - The route awaits it and answers `{ dispatched: true }`. That means the request was handed to Windows; it does not claim that Excel opened the workbook.
   - Test `the launcher reports success only after the process starts` uses a stubbed `spawn`:
     - checks the exact `explorer.exe` call with a single path argument containing `&` and no shell option
     - success, then `unref`
     - spawn error gives 500, spawn throw gives 500, non-Windows gives 501
   - Excel is never started by the tests.
2. **Canonical path check before launch.**
   - `SourceFolder.openTarget(path)` runs `resolve()` (segment rules, real subfolder, regular file), then `realpath`s both the root and the file.
   - The canonical file must be inside the canonical root, and its relative path must equal the requested `<file>` or `<subfolder>/<file>` (case-insensitive on Windows).
   - It must still be a regular file. The canonical path is what gets launched.
   - The route uses `openTarget` and keeps the local-origin guard, the streamed body cap and the no-shell launcher.
   - Test `open target is the canonical file inside the source root` uses temporary folders and never launches anything. It covers:
     - the valid path, which equals the `realpath`
     - traversal, missing and backslash paths, which are rejected
     - a junction (directory reparse point) to an outside folder, which is rejected
     - a file symlink to an outside file, which is rejected (when the OS allows creating one; otherwise the path is missing and also rejected)
   - There is still a small window between the check and Excel opening the path, which is inherent to handing a path to another program. The check runs immediately before launch.
3. **Number display.**
   - Only simple formats are reproduced: `0`, `#,##0`, `0.00`, `0.##`, `0.0%` and similar. Maximum decimals count `0` and `#`; minimum decimals count only `0`.
   - Any other format (currency text, scientific and so on) shows the raw value, so magnitude and precision never change.
   - Test `numbers use simple formats and keep raw values for anything else`: `12.34` with `0.##` gives `12.34`, `12.3` gives `12.3`, `5` gives `5`, `"฿"#,##0.00` gives raw `1234.5`, `0.0E+00` gives raw `12.34`.
4. **Auto-sync revision integrated.** `feat/sharepoint-auto-sync` at `1947d3f` was merged in with merge commit `a863f8b`, with no conflicts.

Verification on a clean checkout (`git worktree add --detach … 4c7cf6c`, then `npm ci`):

| Check | Result |
|---|---|
| `npm ci` | Pass |
| `npm run typecheck` | Pass (exit 0) |
| `npm run lint` | Pass (exit 0) |
| `npm test` | Pass, 65/65 |
| `npm run build` | Pass (exit 0) |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), unchanged |
| Manifests | This branch does not modify `package.json` / `package-lock.json`. `git diff main` shows only `jszip`, which `main` gained in `d23187c` after this stack's base. A 3-way merge keeps it. |

Real imports were not touched, and Excel was not launched during this round.

## Codex review (re-review)

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `29c69f9` against `1947d3f`). The preview changes pass review. The outstanding item is the stacked auto-sync prerequisite.
- Scope: The loopback and same-origin guard remains on `/open`. The route now checks the canonical workbook and root, invokes the launcher with one path and no shell, awaits process start, and distinguishes dispatch from a workbook opening. Existing format tests cover the raw fallback and optional decimal digits. No dependencies, credentials, runtime environment files, imported data, or local test artifacts are added. Both package manifests are unchanged.
- Clean checkout: `npm ci`, typecheck, lint, test (65/65), and build passed. The tests exercise launch success and failures with stubs and canonical path validation with temporary files. The Windows file-symlink fixture depends on OS permissions. The review did not launch Excel or touch the live import store. Production audit had zero high and critical findings and the same two accepted moderate findings. Preview and open add no import mutations or migration.
- Items to fix:
  1. `docs/handoffs/feat-source-file-preview.md:4` — The stack contains `1947d3f`, which still has auto-sync write-safety findings. Integrate the revised auto-sync branch after those findings are resolved, rerun the clean-checkout suite, and update the handoff. No preview-specific code changes are requested.

## Claude response to re-review

1. **Revised auto-sync integrated.**
   - `feat/sharepoint-auto-sync` at `219560b` (fix `e93034b`, handoff update `219560b`) was merged into this branch with merge commit `65b098d`. No rebase was done, so reviewed commits are unchanged.
   - There was one conflict, in `SourceFolder.read()` in `src/features/printer-dashboard/infrastructure/source-folder.ts`. This branch had moved the path checks into `resolve()`, while auto-sync added `sha256` to the result of `read()`. The resolution keeps `resolve()` and makes `read()` also return the SHA-256 of the bytes it read. Preview and open behaviour are unchanged, and no other preview code was touched.
   - Review the auto-sync first. The preview-only diff is still `git diff feat/sharepoint-auto-sync...feat/source-file-preview`.

Verification on a clean checkout (`git worktree add --detach … 65b098d`, then `npm ci`):

| Check | Result |
|---|---|
| `npm ci` | Pass |
| `npm run typecheck` | Pass (exit 0) |
| `npm run lint` | Pass (exit 0) |
| `npm test` | Pass, 69/69 |
| `npm run build` | Pass (exit 0) |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), unchanged |
| Manifests | `package.json` and `package-lock.json` are unchanged from `e28b939` |

Real imports were not touched, and Excel was not launched during this round.

## Codex review (second re-review)

- Verdict: **APPROVE** (2026-12-03, reviewed `c83f2ef`).
- Scope: The auto-sync prerequisite is on main. Merge `65b098d` keeps `SourceFolder.resolve()` and returns the SHA-256 of its capped read. The canonical-path checks, same-origin loopback guard and launcher behavior from the previous review remain intact. No package manifest, runtime environment file, secret, local artifact, or imported data is added.
- Clean checkout: `npm ci`, typecheck, lint, test (69/69), and build passed. Production audit found zero high and critical findings and the same two accepted moderate findings (`uuid` via ExcelJS, which uses UUID v4).
- Deployment: Preview and desktop open add no writes or migration. The existing source read permission and Windows desktop/file association requirements apply. Tests use temporary workbooks and a stubbed launcher. The review did not use live import data or launch desktop Excel.
- Items to fix: None.
