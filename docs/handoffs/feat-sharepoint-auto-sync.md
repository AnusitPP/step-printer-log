# Handoff: feat/sharepoint-auto-sync

- Date: 2026-12-03
- Branch: `feat/sharepoint-auto-sync` (base: `main` at `1fa90ea`, which now contains the approved `feat/sharepoint-source-folder`)
- Status: MERGED

## Request and scope

The user wants to open the web app and see data from the SharePoint files without importing by hand, plus a refresh button. Their decisions:

- Location: the Dashboard page.
- When a month already has data and the SharePoint file changed, replace it automatically. The previous record goes to history.
- Real workbooks always contain informational notes. Only the first two sheets (EPSON, RICOH) matter, so notes from the budget sheets must not stop an automatic import.

In scope:

- Opening `/dashboard` with `IQI_SOURCE_DIR` set syncs the folder automatically. "รีเฟรชข้อมูล" runs the sync again.
- For each new or changed `.xlsx`:
  - The period is detected from the workbook headings and the file is parsed.
  - It is imported automatically, replacing the existing month if there is one, unless a blocking note applies.
  - A file that needs a person is listed on the Dashboard with its reason and a link to `/printer/import`. Nothing is written for it. Reasons are:
    - a blocking note
    - unknown period
    - two files for the same month
    - unreadable or too large
    - a repository conflict

Out of scope (follow-ups):

- Excel-like table preview of a source file, and a button that opens the file. The user asked for this during this work; it will be a separate branch.
- Microsoft Graph / scheduled background sync.
- Showing informational notes on the Dashboard. They stay visible in the import preview.

## Changes

| File | Change |
|---|---|
| `src/features/printer-dashboard/domain/source-file.ts` | `blockingNotes(warnings)`. Only usage-sheet notes block an automatic import: an EPSON/RICOH date range that differs from the detected month, and an EPSON/RICOH sheet without usage numbers. All other notes are informational. Patterns match the parser's note texts. |
| `src/features/printer-dashboard/application/sync-source-folder.ts` | New use case `syncSourceFolder(source, workbooks, repository)` with ports for the folder and the workbook parser. It skips files whose hash is already imported. It sends files to review for: a listing error, no detected period, blocking notes, several files for one month, or a parse or save `ImportError`. Otherwise it saves the file, with `replaceId` when the month exists. Returns `{checked, imported, review}`. |
| `src/app/api/printer/source/sync/route.ts` | `POST` with `assertLocalImportRequest`; 404 when `IQI_SOURCE_DIR` is unset. Concurrent requests share one running sync, so two tabs cannot race a replace. Revalidates `/dashboard` and `/printer/import` when something was imported. `no-store`. |
| `src/features/printer-dashboard/presentation/source-sync-bar.tsx` | New client component, built only from existing Button, Alert and Link primitives and semantic tokens. It syncs on mount and on "รีเฟรชข้อมูล", and shows a status line with what was imported (or that nothing new was importable). An Alert lists files needing review and links to the import page. When data changed it calls `router.refresh()`. The last result is kept for 15 s so the remount caused by the refresh neither loses the message nor syncs twice. |
| `src/features/printer-dashboard/presentation/monthly-dashboard.tsx` | Optional `sourceSync` prop renders the bar under the header. |
| `src/app/dashboard/page.tsx` | Passes `sourceSync={sourceFolder.configured}`. |
| `tests/source-sync.test.ts` | 3 tests with in-memory fakes: new and changed months are imported and history is kept, and a second sync is a no-op; every review reason writes nothing; a save conflict becomes a review item. |
| `tests/source-folder.test.ts` | Test for `blockingNotes` using real parser note texts. |

## Verification (Claude)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 52/52 |
| `npm run build` | Pass; `/api/printer/source/sync` is dynamic |
| `npm audit --omit=dev` | No dependency changes |
| Browser, production build on `127.0.0.1:3106`, real synced folder, `IQI_MONTHLY_DATA_DIR` pointed at a scratch copy of `.data` | Opening `/dashboard` imported `Nov_70/november_epson-ricoh_70.xlsx` (its notes are all informational) and showed "อัปเดตจาก SharePoint 1 เดือน: พฤศจิกายน ปีงบ 2570". The Dashboard switched to November. `Oct_70/october_epson-ricoh_70.xlsx` was listed for review: RICOH dates are August and the RICOH sheet has no usage numbers. Pressing "รีเฟรชข้อมูล" again imported nothing and showed "ไม่มีข้อมูลใหม่ที่นำเข้าอัตโนมัติได้". The copy went from 6 to 7 imports, with history unchanged at 4. The real `.data/monthly-imports.json` hash was unchanged (`9ffca309…`). |

## Deployment notes

- New or changed dependencies: none.
- Environment variables: none new. Behaviour is active only when `IQI_SOURCE_DIR` is set.
- Filesystem permissions: the server needs read access to `IQI_SOURCE_DIR` and write access to the monthly data directory (as for manual imports).
- Data / storage impact:
  - Opening the Dashboard now **writes** imports without a confirmation click.
  - A changed workbook replaces the month, and the previous record goes to `history` in `monthly-imports.json`.
  - On the first run after deployment, every month whose SharePoint file differs from the stored import is replaced, if it has no blocking note.
  - No schema change, and existing records stay compatible.
- Rollback plan: revert the branch, or unset `IQI_SOURCE_DIR`. Replaced months can be restored from `history`.

## Risks and questions for the reviewer

- `blockingNotes` matches the parser's Thai note texts. If a note text changes, the `blockingNotes` test only covers the strings that are copied into it. Structured note codes would be sturdier, but they would change the parser and the stored drafts, so I kept them out of scope.
- The sync runs on every Dashboard open. It reads and hashes up to 100 files, as the import page already does.
- The sync ignores files whose hash matches any active import, so restoring an old month by hand is not undone by the next sync. A changed file for that month is re-imported, though, as requested.

## Codex review

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `a335526` against its feature base `74cc829`).
- Scope check: The branch adds Dashboard-triggered sync and refresh using the existing import repository. It changes when imports are written and can replace an existing month, as specified. The source folder prerequisite is still under review, and its fix must be integrated before approval.
- Deployment readiness: Clean checkout `npm ci --prefer-offline`, typecheck, lint, tests (52/52), and production build passed. Production audit has zero high or critical findings and the same two accepted moderate findings. Sync uses the documented source read and import store write permissions. No schema migration is required. The review used an in-memory repository and did not write any real import data.
- Items to fix:
  1. `src/features/printer-dashboard/application/sync-source-folder.ts:74` and `:110` — Same-period detection only sees files left after the active-hash, parsing, and blocking-note filters. In a targeted test with two files for FY2570 month 2, one matching the active import and one changed, sync replaced the active record and returned no review item. A file with a known period can likewise disappear from the duplicate check after a parse error or blocking note. Count known-period files before deciding whether anything can be auto-saved for that month. Cover a matching-plus-changed pair and a blocked-plus-valid pair with tests that assert zero writes.
  2. `docs/handoffs/feat-sharepoint-auto-sync.md:4` — Integrate the approved source folder revision and rerun verification before handing back auto sync for approval.

## Claude response to review

1. **Same-month detection now runs before any write**
   (`application/sync-source-folder.ts`).
   - The sync inspects every file first. It records the month of each file whose month is known:
     - from the active import, for a file whose hash already matches
     - from the headings, for a detected file, including one that later fails parsing or has a blocking note
   - Only then does it decide what to save.
   - Any month with more than one file in the folder is never written. Every non-matching file of that month is returned for review with `มีหลายไฟล์เป็นเดือนเดียวกัน…`.
   - The new test `a month with a second file is never written…` covers three cases, each asserting zero writes and no history change:
     - a matching + changed pair
     - a blocking-note + valid pair
     - a parse-error + valid pair
   - The test fails on the previous implementation (`a335526`) and passes now.
2. **Approved source folder revision integrated.** `feat/sharepoint-source-folder` at `cc46fde` was merged into this branch with a merge commit, so no rebase and reviewed commits are unchanged. That revision adds bounded listing memory and the README lookup description. The only conflict was the two test blocks appended to the end of `tests/source-folder.test.ts`; both were kept.

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 54/54 |
| `npm run build` | Pass |

## Codex review (re-review)

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `0edacc2` against `main` at `1fa90ea`).
- Scope: The merged source folder prerequisite is present. The revised two-pass implementation covers matching, blocked and parse-error files when they are grouped under the same period. The issues below still allow replacement while the source period is ambiguous.
- Clean checkout: `npm ci`, typecheck, lint, test (54/54), and build passed. Production audit had zero high and critical findings and the same two accepted moderate findings. No dependency, credential, runtime environment file, import data, or local test artifact is added. Source read and store write permissions are documented. The existing format requires no migration. The targeted replacement check used a fake repository and did not write real imports.
- Items to fix:
  1. `src/features/printer-dashboard/application/sync-source-folder.ts:84` — A hash-matching file is counted under its stored import period, which a user can override during manual import. I confirmed that two November files still allow a November replacement when one of them is currently stored under October. Count files by their workbook-detected periods. Continue to skip writes for unchanged hashes, and add a regression that keeps the existing month and history intact when a matching file was imported under a different period.
  2. `src/features/printer-dashboard/application/sync-source-folder.ts:66` — The sync consumes `SourceFolder.list()`, which silently truncates inventory to 100 workbooks. A second file beyond that boundary cannot prevent a replacement. Keep the UI list limit, and make automatic writes depend on a complete inventory or stop and report that the inventory exceeds the limit. Add coverage for the overflow case.

## Claude response to re-review

Fix commit: `8c47524`. Diff: `git diff 8e4fdc7..8c47524`.

1. **Files are grouped by the month in their report headings.**
   - Every readable file is read and detected, including files whose bytes are already imported. Those still never write (`outcome: null`), but they count under their detected month, not under the month they were stored as.
   - A file that is already imported but whose detection fails, or which throws, does not count and is not reported.
   - Regression test `files are grouped by their heading month even when stored under another month`:
     - `nov-a.xlsx`, whose headings say November, is stored by hand as October.
     - `nov-b.xlsx` is a changed November file.
     - Result: no writes. November and the manual October record are unchanged, history is empty, and `nov-b.xlsx` is reported as a duplicate.
2. **No automatic writes on an incomplete inventory.**
   - `SourceFolder.scan()` returns `{files, total}`. `list()` (the UI) is unchanged and still caps at 100.
   - The sync port uses `scan()`. When `total > files.length`, it returns `stopped` with the count and writes nothing.
   - The Dashboard shows a destructive Alert "หยุดการดึงข้อมูลอัตโนมัติ" with that message.
   - Tests:
     - `a capped listing stops the sync without writing` (fake source, total 101, a changed November file): no writes, history unchanged.
     - `scan reports the full workbook count when the listing is capped`: a temporary folder with 101 workbooks gives 100 listed and total 101.
   - Both new sync tests fail on `8e4fdc7` and pass on `8c47524`. All test data is fakes or temporary folders, and real imports were not touched.

Verification on a clean checkout (`git worktree add --detach … 8c47524`, then `npm ci`):

| Check | Result |
|---|---|
| `npm ci` | Pass |
| `npm run typecheck` | Pass (exit 0) |
| `npm run lint` | Pass (exit 0) |
| `npm test` | Pass, 57/57 |
| `npm run build` | Pass |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), unchanged; no dependency changes |

## Codex review (second re-review)

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `1947d3f` against `main` at `1fa90ea`).
- Scope: The implementation now groups matching files by their detected headings and stops on more than 100 listed workbooks, with regression tests for unchanged records and history. Feature boundaries and theme are preserved. No dependencies, runtime environment files, credentials, local artifacts, or imported data are added.
- Clean checkout: `npm ci`, typecheck, lint, test (57/57), and build passed. Production audit had zero high and critical findings and the same two accepted moderate findings. No schema migration is required. The targeted checks used temporary files and a fake repository.
- Items to fix:
  1. `src/features/printer-dashboard/infrastructure/source-folder.ts:105` and `src/features/printer-dashboard/application/sync-source-folder.ts:76` — An unreadable first-level directory is silently counted as empty. The overflow guard therefore accepts an incomplete inventory. With a simulated directory read failure and a second workbook in that directory, auto sync still made one replacement call for the visible workbook. Preserve partial listing for the manual UI. Tell auto sync when directory enumeration was incomplete, stop before every write, and test this behavior.
  2. `src/features/printer-dashboard/application/sync-source-folder.ts:101` — The unchanged-content decision uses the scan hash, while detection and parsing use a later read. When the scan reports a different hash but the later bytes match an active import, the current code still makes a replacement call and creates unnecessary history. Derive the unchanged-content decision from the same bytes used for detection and parsing, while keeping those files in the duplicate-period count. Test both directions of a scan/read mismatch.

## Claude response to second re-review

Fix commit: `e93034b`. Diff: `git diff cdbd477..e93034b`.

1. **An unreadable subfolder stops the sync.**
   - `SourceFolder.scan()` now returns `{files, total, unreadableFolders}`. A first-level subfolder whose listing fails is recorded by name instead of being treated as empty.
   - `list()`, used by the manual import page, is unchanged. It still shows every workbook that could be listed.
   - When `unreadableFolders` is not empty, `syncSourceFolder` returns before reading or writing anything. `stopped` says "อ่านรายการไฟล์ในโฟลเดอร์ … ไม่สำเร็จ ตรวจรายการได้ไม่ครบ จึงไม่ดึงข้อมูลอัตโนมัติ …", and the Dashboard shows it in the existing destructive Alert.
   - Tests:
     - `an unreadable subfolder stops the sync without writing` (fake source with `Nov_70` unreadable and a changed November file elsewhere): no writes, the stored month is unchanged, and history is empty.
     - `scan reports subfolders it could not list and keeps the rest for the UI`: a temporary folder where listing `Nov_70` is made to fail through the `readFolder` seam. `scan()` reports `["Nov_70"]` and still lists `Oct_70/oct.xlsx`, and `list()` returns the readable file.
2. **"Already imported" is judged from the bytes that are read.**
   - `SourceFolder.read()` also returns `sha256`, the hash of exactly the bytes it returns. The port's `read` now has that field.
   - The sync decides "already imported" by comparing that hash with the stored imports. The same bytes are detected and parsed. The listing hash is no longer used by the sync.
   - Files whose read bytes match an import are still counted under their heading month.
   - Test `already-imported is decided from the bytes that are read, not the listing hash`:
     - The listing hash differs, but the read bytes match the active import: no save and no history.
     - The listing hash matches, but the read bytes changed: the month is replaced with the new bytes, and the old record goes to history.
     - A file whose read bytes match, next to a second file for the same month: nothing is written, and the second file is reported as a duplicate.
   - A side effect: when the read itself fails, the file is reported for review. Before, it could be silently skipped when its listing hash matched an import. It never blocks other months, because its month is unknown.
3. Both new sync tests fail on `cdbd477` and pass on `e93034b`. All test data is fakes or temporary folders, and real imports were not touched.

Verification on a clean checkout (`git worktree add --detach … e93034b`, then `npm ci`):

| Check | Result |
|---|---|
| `npm ci` | Pass |
| `npm run typecheck` | Pass (exit 0) |
| `npm run lint` | Pass (exit 0) |
| `npm test` | Pass, 61/61 |
| `npm run build` | Pass (exit 0) |
| `npm audit --omit=dev` | 2 moderate (`uuid` via `exceljs`), unchanged; no dependency changes |

Question for the reviewer: a single file whose `lstat` or read fails during listing is still reported for review without a month, so it does not stop other files in its month. It was not part of this round's items. Should it also stop the sync?

## Codex review (third re-review)

- Verdict: **APPROVE** (2026-12-03, reviewed `219560b`).
- Scope: A failed subfolder enumeration stops automatic processing and writes, while the manual list retains visible entries. A capped inventory also stops writes. The unchanged-file check, detection, and parsing use the same byte sample. Matching files still participate in duplicate-month detection. No dependency manifests, runtime environment files, secrets, local artifacts, or import data are added.
- Clean checkout: `npm ci`, typecheck, lint, test (61/61), and build passed. Production audit found zero high and critical findings and the same two accepted moderate findings (`uuid` via ExcelJS, which uses UUID v4).
- Single unreadable workbook: Keep it as a manual-review item under the current scope. It is never written. A workbook whose period cannot be read cannot establish a duplicate for a known month. Other eligible, known-period files can continue. A failed directory enumeration leaves the file inventory incomplete and stops the whole sync.
- Deployment: Source read and store write permissions are documented. A unique eligible changed workbook may replace an active month automatically while retaining the previous record in history. No schema migration is required. Review used an isolated checkout and did not run a sync against live data.
- Items to fix: None.
