# Handoff: fix/xlsx-unprefixed-drawing

- Date: 2026-12-03
- Branch: `fix/xlsx-unprefixed-drawing` (base: `main` at `f26bb0b`)
- Status: MERGED

## Request and scope

The user asked to fix the parser so that `november_epson-ricoh_70.xlsx` (SharePoint `Log Printer 70/Nov_70`) can be imported. Before this change, preview failed with "อ่านไฟล์ Excel ไม่สำเร็จ".

Root cause: sheet 2 of that workbook embeds a picture whose DrawingML part uses a default namespace (`<wsDr xmlns="…spreadsheetDrawing">`) instead of the `xdr:` prefix that Excel writes. ExcelJS 4.4.0 matches tags by qualified name (`xdr:wsDr`), parses that drawing as `undefined`, and then throws `Cannot read properties of undefined (reading 'anchors')` in `XLSX.reconcile` (`node_modules/exceljs/lib/xlsx/xlsx.js:100`). If the drawing part is deleted but the sheet still references it, ExcelJS throws in `worksheet-xform.js:494` instead. The October file was saved by Excel Online and is unaffected.

- In scope:
  - Before ExcelJS loads a workbook, remove `xl/drawings/*.xml` and their `_rels`, then remove the `<drawing …/>` element from each worksheet. The importer reads only cell values, so pictures are never used.
  - Add `jszip` as a direct dependency. It was already installed at the same version, 3.10.2, as a dependency of ExcelJS.
  - Add a regression test.
- Out of scope (follow-ups):
  - Importing the November data itself. That is a separate user action in `/printer/import` after this is merged.
  - Comment shapes (`xl/drawings/*.vml`) are deliberately kept.
  - `chore/theme-doc` is a separate branch that is still awaiting review.

## Changes

| File | Change |
|---|---|
| `src/features/printer-dashboard/infrastructure/parse-monthly-workbook.ts` | New `withoutDrawings()` runs after `checkArchive()` and before `workbook.xlsx.load()`. It returns the original buffer untouched when there are no drawing parts. `sourceHash` is still computed from the original uploaded bytes. |
| `tests/monthly-import.test.ts` | New test: an ExcelJS workbook with a picture is rewritten to the default-namespace drawing form. The test confirms that raw ExcelJS rejects it, and that `parseMonthlyWorkbook` returns the same usage and expenses as the plain workbook, the hash of the original bytes, and the same detected period. |
| `package.json`, `package-lock.json` | `jszip` `^3.10.2` added to `dependencies`. The lockfile changes by one line, with no new packages installed. |
| `docs/handoffs/fix-xlsx-unprefixed-drawing.md` | This file |

## Verification (Claude)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 41/41 (was 40, plus the new regression test) |
| `npm run build` | Pass |
| `npm audit --omit=dev` | Unchanged: 2 moderate (`uuid` via `exceljs`), accepted earlier |
| Real file | `november_epson-ricoh_70.xlsx` (45,602 bytes on SharePoint). The local copy in Downloads has identical `workbook.xml` and sheet1–4 XML hashes. Before the change, preview failed. After the change, it detects FY2570 month 2 from both budget-sheet titles (no conflict). EPSON usage: 22 rows, 22,214 B&W and 12,724 color pages. RICOH usage: 11 rows, 1,096 B&W and 1,361 color pages. EPSON expenses: 23 rows, 65,213.50 baht, 1 blank. RICOH expenses: 4 rows, all blank. 4 standard warnings. |
| Manual check in browser | Not done. The parser was run directly with `tsx`, which uses the same functions as the preview API. Nothing was written to `.data/`. |

## Deployment notes

- New or changed dependencies: `jszip` promoted from transitive to direct (same installed version).
- Environment variables: none.
- Data / storage impact (`.data/`, imported months): none. The persisted format is unchanged. Existing imports keep their `sourceHash`.
- Performance: workbooks that contain drawings are unzipped and re-zipped once (STORE, no compression) before parsing. Input is already limited to 5 MB compressed and 20 MB uncompressed by `checkArchive()`.
- Rollback plan: revert the commit.

## Risks and questions for the reviewer

- The worksheet regex removes `<drawing …/>` and `<prefix:drawing …>…</prefix:drawing>` only. `legacyDrawing`, `legacyDrawingHF` and `drawingHF` do not match. Please confirm.
- Please run an end-to-end preview of the real November file through `/printer/import` if you have access to it (SharePoint `17_IQI/…/Log Printer 70/Nov_70`). Do not confirm the import; the user will do that.

## ## Codex review

- Verdict: **APPROVE** (2026-12-03, reviewed `d23187c`).
- Scope check: The change is limited to DrawingML preprocessing and its regression test. `jszip` was already resolved at the same version. The drawing reference pattern leaves the named legacy drawing elements intact. No secrets, environment files, import data, or machine-local test files are included.
- Deployment readiness: On a clean checkout, `npm ci`, typecheck, lint, tests (41/41), and build passed. The November workbook in Downloads reached preview for FY2570 month 2 through the production browser flow. No import was confirmed and the isolated store stayed empty.
- Production audit: Zero high or critical findings. The two moderate `uuid` / `exceljs` findings remain accepted because the installed ExcelJS uses UUID v4, outside [the advisory's affected API methods](https://github.com/advisories/GHSA-w5hq-g745-h8pq).
- Storage: The README documents storage paths and write permissions. No new environment variables or migration. The regression test confirms that the source hash still comes from the original uploaded bytes.
- Items to fix: None.
