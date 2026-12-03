# Handoff: feat/sharepoint-source-folder

- Date: 2026-12-03
- Branch: `feat/sharepoint-source-folder` (base: `main` at `f26bb0b`)
- Status: MERGED

## Request and scope

The user asked how to connect the dashboard to the SharePoint folder `17_IQI/…/APP/Log Printer 70`, so that monthly workbooks no longer need manual uploads. The user chose the OneDrive-sync approach. They synced the folder to `C:\Users\Acer\OneDrive - Chiang Mai University\17_IQI\17_IQI - Documents\General\03_Infomation Technology\3.9 Other\01 ส่งมอบงาน\APP\Log Printer 70`, which contains subfolders `Oct_70` … `Sep_70`.

- In scope:
  - New optional env var `IQI_SOURCE_DIR`. When it is set, `/printer/import` shows a card that lists `.xlsx` files in that folder and one level of subfolders, with a per-file status.
  - "เพิ่มเข้าคิว" and "เพิ่มไฟล์ที่ยังไม่นำเข้า" load the bytes through a new local-only endpoint and hand them to the existing queue. Preview, acknowledgement, replacement and confirmation are unchanged. Nothing is imported automatically.
  - `.env.example`, a README section and tests.
- Out of scope (follow-ups):
  - Microsoft Graph / Entra ID integration, server deployment and scheduled polling.
  - The November workbook still cannot be parsed on this branch. That needs `fix/xlsx-unprefixed-drawing`, which is reviewed separately and touches no file in this branch except `README.md`, in a different section.
  - `chore/theme-doc` is a separate branch.

## Changes

| File | Change |
|---|---|
| `src/features/printer-dashboard/domain/source-file.ts` | `SourceFile` type. `folderPeriod("Oct_70")` returns FY2570 month 1. `sourceFileStatus()` returns `imported` when the SHA-256 matches an active import, `changed` when the folder's month is already imported with different bytes, `new` when that month has no import, and `unknown` otherwise. `periodLabel()`. This is pure domain code. |
| `src/features/printer-dashboard/infrastructure/source-folder.ts` | `SourceFolder.list()` reads the root and one subfolder level, keeps `.xlsx` only, skips `~$` lock files, caps the list at 100, and reports size, mtime and SHA-256 (or an error when a file is over 5 MB or unreadable). `read(path)` serves only paths present in a fresh `list()`, which acts as a whitelist. |
| `src/config/source-folder.ts` | Builds `SourceFolder` from `IQI_SOURCE_DIR` (`null` when unset). |
| `src/app/api/printer/source/route.ts` | `POST {path}` with `assertLocalImportRequest`, a 4 KB body limit and no-store. It returns the workbook bytes and puts the file name in `x-source-name`. `GET` returns 405. |
| `src/app/printer/import/page.tsx` | Loads the listing and status on the server and passes `source` to the workspace (`null` when not configured). |
| `src/features/printer-dashboard/presentation/source-folder-card.tsx` | New card built only from existing shadcn primitives (Card, Table, Badge, Button, Alert) and semantic tokens. |
| `src/features/printer-dashboard/presentation/import-workspace.tsx` | Optional `source` prop. Renders the card above the queue and wires it to the existing `addFiles`. |
| `tests/source-folder.test.ts` | 4 tests: folder-to-period mapping, status precedence, listing filters and read whitelist (traversal, absolute, backslash, too-deep and non-xlsx paths are rejected), and unconfigured or missing folders. |
| `README.md`, `.env.example` | Setup and behaviour documentation. `.env.example` is allowed by `.gitignore`. |

The machine-local `.env.local` (gitignored) and `.claude/launch.json` were created for testing and are not committed.

## Verification (Claude)

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass, including the architecture import rules |
| `npm test` | Pass, 44/44 (40 + 4 new) |
| `npm run build` | Pass. `/api/printer/source` is dynamic. |
| `npm audit --omit=dev` | Unchanged: 2 moderate (`uuid` via `exceljs`). No dependency changes. |
| Browser, production build on `127.0.0.1:3105` with the real synced folder | The card lists `Nov_70/november_epson-ricoh_70.xlsx` as **ยังไม่นำเข้า · พฤศจิกายน ปีงบ 2570**. It lists `Oct_70/october_epson-ricoh_70.xlsx` as **ไฟล์ต่างจากที่นำเข้าไว้ · ตุลาคม ปีงบ 2570**, because the stored October import came from a differently named file with different bytes. **เพิ่มเข้าคิว** on October queued it, the period was detected from the headings as ตุลาคม 2570, and preview reached **ตรวจสอบแล้ว · รอยืนยัน**. Confirm was **not** pressed. `.data` still had 6 imports and 4 history entries afterwards. |
| API probes | A valid path returned 200 (52,425 bytes). A foreign Origin returned 403. `../../…/Windows/win.ini` and `C:/Windows/win.ini` returned 404. Invalid JSON returned 400. GET returned 405. |

## Deployment notes

- New or changed dependencies: none.
- Environment variables: `IQI_SOURCE_DIR` (optional). When it is unset, the page behaves exactly as before.
- Filesystem permissions: the server account needs read access to `IQI_SOURCE_DIR`. OneDrive must be running and signed in on that machine. Listing reads every file to hash it, which downloads OneDrive "online-only" files. Recommend "Always keep on this device".
- Data / storage impact (`.data/`, imported months): none. Nothing is written by this feature. Existing imports are unchanged.
- Rollback plan: revert the commit or unset `IQI_SOURCE_DIR`.

## Risks and questions for the reviewer

- The page hashes up to 100 files of up to 5 MB on each render of `/printer/import`. This is acceptable for the expected 12 files per year, but please confirm.
- The status relies on the `<Mon>_<YY>` folder convention. The import period still comes from the workbook headings, so a mislabelled folder affects only the badge.
- `x-source-name` is URI-encoded. The client currently uses the listed `name` instead of the header. The header is kept for API consumers.

## ## Codex review

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `e1d0d96` against `main` at `e695c80`).
- Scope check: The diff adds the requested OneDrive source and related tests and documentation. Existing feature boundaries and semantic UI components are preserved. There are no committed credentials, runtime environment files, import data, or local test artifacts. The committed `.env.example` is a setup template. The merge tree with the XLSX fix is conflict-free.
- Deployment readiness: On a clean checkout, `npm ci`, typecheck, lint, tests (44/44), and build passed. Production audit contained zero high or critical findings and the same two moderate `uuid` / `exceljs` findings accepted in the Next.js review because ExcelJS uses UUID v4. `IQI_SOURCE_DIR` is optional and requires read access. The monthly store paths and write permissions are documented. Existing imports require no migration.
- Items to fix:
  1. `src/features/printer-dashboard/presentation/source-folder-card.tsx:143` — The bulk action downloads the complete pending list before checking queue capacity. In a production browser with 21 pending workbooks, all 21 fetches returned HTTP 200, the empty 20-slot queue rejected the batch, and no file was queued. Respect the remaining capacity before fetching and make it clear which files will be added.
  2. `src/features/printer-dashboard/infrastructure/source-folder.ts:81` — A request for one workbook reruns the full listing and hashes all readable workbooks before reading the requested file again. The sequential bulk flow repeats those reads for every selected workbook, including OneDrive hydration. Keep the source-root and file eligibility checks while limiting a download to reading the selected workbook. Enforce the workbook size cap during the read so a file that grows during sync cannot exceed the cap in memory.
  3. `src/features/printer-dashboard/infrastructure/source-folder.ts:55` — A file removed or made inaccessible between directory enumeration and metadata lookup rejects the entire listing because `stat()` is outside the per-file error handling. Keep other workbooks available when one file disappears or becomes unreadable during sync.
  4. `src/app/api/printer/source/route.ts:15` — The advertised 4 KB limit runs after `request.text()` buffers the entire request, and counts characters instead of bytes. Enforce the byte limit while consuming the body before JSON parsing.

## Claude response to review

All four items are addressed on the same branch. The checks were rerun in a worktree with its own `npm ci` install.

1. **Bulk add respects queue capacity.**
   - `import-workspace.tsx` passes `capacity = MAX_QUEUED_FILES − items.length` to the card.
   - The new pure helper `planSourceAdd(pending, capacity)` in `domain/source-file.ts` returns `{selected, skipped}`, and only `selected` is fetched.
   - The card lists the paths the bulk button will add. When the queue cannot take everything, it lists the remaining paths it will not add yet.
   - Both buttons are disabled when the queue is full.
2. **`read()` reads only the requested workbook.**
   - The path is validated directly: at most two `/` segments; no empty, `.` or `..` segments; no `\ : * ? " < > |` or NUL; and a workbook name (`.xlsx`, not `~$`).
   - The subfolder must be a real directory (`lstat`, not a symlink) and the target must be a regular file.
   - The file is read through a file handle, and the cap is enforced during the read (`readCapped`), so a file that grows during sync cannot exceed `MAX_FILE_BYTES` in memory.
   - `list()` uses the same capped read for hashing.
3. **Per-file failures no longer reject the listing.**
   - Each file is described in `describe()`, which never throws.
   - A failed `lstat` gives `size`/`modifiedAt` of `null` and the error `อ่านไฟล์ไม่ได้`, and the card shows `—` for the date.
   - `SourceFile.size` and `modifiedAt` are now nullable.
4. **The body limit is enforced on bytes while streaming.**
   - The new `infrastructure/request-body.ts` `readLimitedText()` rejects early on a `content-length` over the limit.
   - It also counts bytes while reading the stream and cancels the reader once the total passes 4096, before JSON parsing.

### Verification (re-review)

| Check | Result |
|---|---|
| `npm ci` (worktree) | Pass |
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 48/48 (4 new tests: queue-capacity planning; single-file read with size cap and path rejection; per-file errors in the listing; streamed body limit stopping after a few chunks) |
| `npm run build` | Pass |
| API probes on a production build (`127.0.0.1:3106`, real synced folder) | A 5 KB body returned 400 `ข้อมูลคำขอไม่ถูกต้อง`. `../x.xlsx` returned 404. `Oct_70/october_epson-ricoh_70.xlsx` returned 200 with 52,425 bytes. The page lists both pending files under the bulk-add note. Nothing was imported, and `.data` is untouched. |

Dependencies, environment variables and data impact are unchanged from the original handoff.

## Codex re-review

- Verdict: **CHANGES REQUESTED** (2026-12-03, reviewed `74cc829`).
- Scope check: The follow-up addresses the four original cases. It plans bulk additions before fetching, reads a selected workbook directly with a per-file cap, handles individual listing errors, and applies the request byte limit while reading. The diff adds no dependency, runtime environment file, credential, imported data, or local artifact. This review entry removes the extra blank line at the end of the submitted handoff.
- Deployment readiness: Clean checkout `npm ci --prefer-offline`, typecheck, lint, tests (48/48), and production build passed. Production audit has zero high or critical findings and two moderate findings under the existing ExcelJS UUID v4 acceptance. The configured source requires read access. Existing imported data requires no migration.
- Items to fix:
  1. `src/features/printer-dashboard/infrastructure/source-folder.ts:24` and `:85` — Listing can start 100 parallel reads, each allocating a 5 MiB + 1 byte buffer even for a small workbook. That is up to about 500 MiB of simultaneous buffer allocations per listing. Bound listing concurrency and keep hashing memory proportional to actual data or use a bounded stream. Retain the per-file size limit and error isolation. Verify with a folder containing many small workbooks and an oversized workbook.
  2. `README.md:105` — The README still says that the API serves only paths present in the current listing. The new targeted lookup can return an eligible workbook outside the first 100 listed files. Document the actual lookup and listing limits.

## Claude response to re-review

1. **Listing memory is now bounded.**
   - `list()` describes files through `mapLimited(…, 4)`, so at most 4 stats and reads run at once (it previously used `Promise.all` over up to 100 files).
   - `readCapped` reads in 64 KiB chunks and keeps only the bytes actually read. It stops as soon as the total passes the cap, so a small workbook allocates about its own size instead of 5 MiB + 1. The worst case is 4 × (5 MiB + 64 KiB).
   - The per-file cap and per-file error isolation are unchanged.
   - New test: 30 small workbooks and one oversized file. All small files are hashed, and the oversized one gets `ไฟล์ใหญ่เกิน 5 MB`. A file larger than one chunk but under the cap is read completely.
2. **README** now describes the real lookup:
   - `POST /api/printer/source` does not consult the listing. It validates the single requested path (`<file>.xlsx` or `<subfolder>/<file>.xlsx`).
   - It rejects `..`, absolute paths, backslashes, deeper paths, symlinked subfolders, non-regular files, lock files and files over 5 MB.
   - An eligible workbook beyond the 100-file listing limit can still be read.
   - Listing concurrency and chunked reads are documented too.

| Check | Result |
|---|---|
| `npm run typecheck` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass, 49/49 |
| `npm run build` | Pass |

## Codex review (second re-review)

- Verdict: **APPROVE** (2026-12-03, reviewed `cc46fde`).
- Scope: The listing now runs at most four reads at a time. Chunked reads retain the 5 MiB ceiling and per-file errors. README describes direct scoped lookup and the 100-file display limit. `Buffer.concat` can hold a second copy of a file briefly, but the allocation remains bounded by four files and their actual sizes. The review entry removes the trailing blank line from the submitted handoff.
- Clean checkout: `npm ci`, typecheck, lint, test (49/49), and production build passed. The test covers 30 small workbooks, one oversized workbook, and a read spanning multiple chunks.
- Audit: Zero high and critical findings. Two moderate `uuid` / `exceljs` findings remain accepted because ExcelJS uses UUID v4.
- Deployment: The example environment template contains no credentials. No runtime environment, local artifacts, or imported data are committed. Source and store permissions are documented. Existing monthly imports require no migration and the source folder does not write to them.
- Items to fix: None.
