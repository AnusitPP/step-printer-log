# IQI Print dashboard

Additional source comparison: [13-page supplementary document analysis](docs/supplementary-document-analysis.md). The FY2569 supplement is a separate10-month budget snapshot; it does not replace the original reported totals or source-page boundaries.

Latest data/behavior review: [System audit report](docs/system-audit-report.md). FY2568 external monthly values and separate reported internal/external print costs are now displayed. The external chart's unit is unspecified in the PDF and is intentionally not labeled as sheets or baht.

แดชบอร์ดการใช้งานเครื่องพิมพ์จาก PDF ประชุม ICT Committee ครั้งที่ 1/2570 ข้อมูลย้อนหลังใช้ static PDF และรองรับ Excel รายเดือนพร้อม API นำเข้าและที่เก็บ JSON บนเครื่อง ยังไม่มีระบบล็อกอินหรือฐานข้อมูลภายนอก

## Run

Node.js >= 20.9

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:3000/dashboard. The default view is monthly Excel data for the current fiscal year through the current Bangkok calendar month. No current imports means an empty view, never a fallback to PDF/history. The source selector switches to historical PDF data (`?source=pdf&year=2568|2569`); old `?year=2568|2569` bookmarks remain supported. Production: `npm run build` then `npm start`.

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

## Architecture

`src/features/` groups dashboard, monthly-usage, printer-usage, usage-category, team-usage, expense and budget-analysis. Smaller features contain only layers in actual use.

- `dashboard/domain`: framework-independent aggregate models, repository contract and percentage-change calculation.
- `team-usage/domain/calculations.ts` owns ranking; `expense/domain/calculations.ts` owns expense totals/reconciliation; `shared/domain/print-usage.ts` contains the pure page-count function used by multiple features.
- `dashboard/application/use-cases/get-dashboard.ts`: loads data using the contract and prepares the serializable view model (totals, comparisons, expense reconciliation).
- `dashboard/infrastructure`: PDF transcription and static repository implementation.
- `dashboard/application/use-cases/get-summary.ts`: returns fiscal-year data and source context using `SummaryYearData`; it preserves the requirement that both historical source years exist.
- Feature `presentation/`: React components consume domain/view models, manage UI filter state and render charts/tables. Summary topic metadata, visual bar scaling and export helpers live here; `mapSummaryYear` prepares the existing slide model. The year picker and dashboard-only StatCard belong to this feature.
- `src/shared/`: shadcn/ui source primitives, chart/card/empty components, formatting and utilities.
- `src/app/`: thin App Router composition, URL year selection and loading/error boundaries.

Dependency flow: presentation -> application/domain; application -> domain; infrastructure implements domain contracts. Domain imports only pure domain code/types. UI never imports static data. ESLint checks feature-domain/application boundaries, shared-to-feature dependencies and shared-domain purity.

## Data and switching sources

The [fiscal-year summary](docs/combined-summary.md) starts at `/summary` with a year chooser. Selecting FY2568 or FY2569 opens `/summary?year=2568` or `/summary?year=2569`, where users choose topics and export a one-page PNG/PDF for that year. Invalid, empty or repeated summary year parameters return 404; dashboard year fallback remains unchanged.

Year boundaries: FY2569 uses PDF pages 1–5; FY2568 uses pages 6–9. The expense comparison printed on page 5 stays under the FY2569 section as comparison context. It is not imported into the FY2568 dataset. FY2568 total expense/rental data is unavailable (`expense: null`), so its total-expense KPI is unavailable, not zero. Pages 7/9 report internal print cost 446,153.96, which is not a rental-inclusive total. Each selected year displays its page range.

All numerical inputs are in `src/features/dashboard/infrastructure/data/pdf-data.ts`, with PDF page comments. Source: `10 - ประชุม ICT Commitee ครั้งที่ 1 2570.pdf`, supplied locally. The PDF is not copied to public assets.

Implement `DashboardRepository.getByFiscalYear(fiscalYear): Promise<DashboardRecord | null>` in a future infrastructure adapter (REST, Sheets or PostgreSQL) and replace its construction in `src/config/repositories.ts`. Map the external schema into domain models inside the adapter; application and presentation can stay the same. Let failures throw to the route error boundary and use null for an unavailable year. No external integration is implemented now.

## Source limitations / TODO

- PDF page 1: FY2569 October and November B&W labels are absent; February has no labels for either series. Values remain `null`, not zero. September is absent. Do not infer missing values from bar height or from headline totals.
- PDF page 4: FY2569 teams have bars but no numerical labels; the dashboard intentionally shows an empty state. TODO: obtain verified numerical source for these teams. Source names include IASA and LINC; do not silently substitute the request's alternate spellings.
- FY2568 internal monthly color/B&W series is absent. External monthly totals on page 7 are not substituted.
- PDF page 8 provides nine labeled teams for FY2568, used for ranking. It is not an exhaustive organization total.
- Page 2 FY2569 printer color totals add to 125,058, while the headline is 125,022 (36-page gap). Preserve both.
- Page 3 lists 191 employees for usage; page 5 lists 184 for expenses in FY2569. Preserve each context.
- Page 5 FY2569 reported expense is 803,544, while rental plus print items total 841,384 (difference 37,840).
- Page 5 FY2568 reported expense is 938,204; items total 938,201.08 (difference -2.92).
- Pages 2/3 mention print cost 387,304.5, while page 5 FY2569 print items total 387,304. Pages 7/9 mention 446,153.96, while page 5 FY2568 print items total 458,321.08. Expenses use page 5 and disclose the differences.
- FY2568 headline, category and printer breakdowns also disagree; display each independently. Never sum breakdowns to replace headline KPIs.
- FY2569 usage is as of 1 September 2569, FY2568 usage as of 1 October 2568; rental expenses are labeled 12 months. Comparisons use reported values and are not normalized to identical periods.

Tests focus on arithmetic, ranking, zero-baseline percentage behavior, null gaps, unavailable years, and preservation of source discrepancies. Expandable tables provide exact accessible values alongside charts.

## Monthly Excel dashboard

The **แสดงข้อมูล** calendar includes **เทียบเดือน**: independently toggle any months within the selected fiscal year, including non-adjacent months. Comparison URLs use `mode=compare&months=1,3,12` (October, December, September). Charts/tables include exactly those months, and headline cards aggregate only them. Empty selection cannot apply; missing selected months remain unknown, and omitted months do not affect totals or coverage.

Monthly dashboards reuse the PDF view's `UsageChart`, `UsageLegend`, `UsageTable` and `ChartCard`: paired color/BW bars by month and printer, ranked team bars with color/BW and team selection, plus rental/excess expense bars. Exact tables retain null values. Employee/project classification stays unavailable until confirmed source mapping exists. Historical PDF content, monthly calculations and stored imports remain separate.

RICOH Total versus Print+Copy discrepancies are warnings, not import blockers: usage and calculated charges use the reported Total, retaining source counters and a row/color-specific warning. The March2026 sample retains 50 BW/167 color on row7. This does not correct invoice amounts or alter the workbook.

Calculated print charges use fixed per-page rates: RICOH color 2.80/BW 0.80 baht; EPSON color 2.50/BW 0.25 baht. Calculations use integer satang for rows with both color and BW totals, including explicit zeros. The preview and monthly brand table show this separately from invoice expenses and rental. Stored workbook figures are preserved; existing imports receive the same derived display without rewriting records.

Open `/dashboard?source=monthly&year=2570&mode=year&to=1` for FY2570 through October, or use `mode=range&from=1&to=3` for October–December. Fiscal month indices run 1=October to 12=September. Existing PDF views remain at `/dashboard?year=2568|2569`; no monthly granularity is fabricated for PDF aggregates.

Upload `.xlsx` (maximum 5 MB) at `/printer/import`, choose fiscal year/month, inspect brand totals/source rows/warnings, then confirm. Previous monthly files can be imported into older fiscal years. An existing period requires explicit replacement, using the previewed revision; previous versions remain in local history. Months/brands without numbers remain unavailable rather than zero.

The RICOH zero-usage checkbox and automatic zero confirmation have been removed from the upload interface. New uploads use workbook numbers; missing usage stays unknown. Previously saved explicit confirmations remain unchanged.

Normalized records, file hashes, confirmations and replacement history persist at `.data/monthly-imports.json` (ignored by Git and outside public assets). Original Excel binaries are not retained or modified. Back up the entire `.data` directory while the server is stopped before moving machines. `IQI_MONTHLY_DATA_DIR` is a server-only optional storage-path override, also used to isolate tests. Writes use a heartbeat lock with stale recovery plus atomic file replacement. Do not manually remove a live lock.

Storage permissions for the account that runs the server (`npm start` or the service account): it needs read, write, create, delete and rename rights on the storage directory (`.data/` under the working directory, or `IQI_MONTHLY_DATA_DIR`). Each save does all of the following inside that directory:

- creates the directory with `mkdir -p` if it is missing. Either provision it ahead of time with these rights, or give the account create rights on its parent.
- creates the lock directory `monthly-imports.lock`, updates its modification time every 2 seconds while the save runs, and removes it afterwards. A lock older than 10 seconds is treated as stale and replaced.
- writes a temporary file `monthly-imports.<uuid>.tmp`, then renames it over `monthly-imports.json`. If the save fails, it deletes the temporary file.

Reading the dashboard needs only read access to `monthly-imports.json`. Read-only or permission-restricted storage makes imports and deletions fail. On Windows, exclude the directory from tools that hold files open, such as backup or sync clients, because an open `monthly-imports.json` can make the rename fail.

This is the agreed local-machine MVP: writes require a same-origin localhost/127.0.0.1 request. There is no user/role authentication, public deployment, Google Sheets integration or automatic monthly polling. Those require a separate deployment/authentication design. See [monthly implementation](docs/monthly-import-implementation.md) and [source review](docs/monthly-excel-source-review.md).

### SharePoint source folder (OneDrive sync)

The import page can list workbooks from a local folder instead of requiring manual uploads. The intended source is the SharePoint library `17_IQI/…/APP/Log Printer 70`, synced to the server machine by OneDrive ("Add shortcut to My files", then "Always keep on this device"). The web app never calls SharePoint or Microsoft Graph and stores no Microsoft credentials.

1. Copy `.env.example` to `.env.local` and set `IQI_SOURCE_DIR` to the synced folder path. Restart the server after changing it.
2. `/printer/import` shows a **ไฟล์จากโฟลเดอร์ SharePoint** card. It lists `.xlsx` files in the folder and one level of subfolders, and skips Office lock files (`~$…`). It lists at most 100 files.
3. Each file shows a status. **นำเข้าแล้ว** means identical bytes (SHA-256) are already imported. **ไฟล์ต่างจากที่นำเข้าไว้** means the folder's month already has an import from different bytes. **ยังไม่นำเข้า** means that month has no import yet. The month comes from the folder name `<Mon>_<YY>`, for example `Oct_70` is FY2570 month 1. The month is used only for this status. The import itself still detects the period from the workbook's report headings.
4. **เพิ่มเข้าคิว** or **เพิ่มไฟล์ที่ยังไม่นำเข้า** puts the files into the normal queue. Preview, acknowledgement, replacement and confirmation are unchanged. Nothing is imported automatically.

The server account needs read access to `IQI_SOURCE_DIR`. Listing the folder reads and hashes every listed file. For OneDrive "online-only" files, this triggers a download. Listing describes at most 4 files at a time and reads each one in 64 KiB chunks, stopping as soon as a file passes 5 MB, so memory stays proportional to the files' real sizes. A file that cannot be inspected or is too large is shown with its error, and the other files stay available. Reads go through `POST /api/printer/source`, which has the same local-origin guard as imports. That endpoint does not consult the listing. It looks up the one requested path directly and accepts only `<file>.xlsx` or `<subfolder>/<file>.xlsx` under `IQI_SOURCE_DIR`. It rejects `..`, absolute paths, backslashes, deeper paths, symlinked subfolders, non-regular files, `~$` lock files and files over 5 MB. An eligible workbook can therefore be read even when it is beyond the 100-file listing limit, but nothing outside `IQI_SOURCE_DIR` and its first subfolder level can be read. If `IQI_SOURCE_DIR` is unset, the card is hidden and the page behaves as before.

### Multiple-file import

After adding files, the server reads report-heading cells in the first 15 rows of every sheet and preselects each file's period from explicit Thai month/Buddhist calendar-year headings. October–December advance the fiscal year (October 2569 → FY2570). The interface shows sheet/title evidence and warns if the filename differs. Conflicting or missing headings leave the period blank for manual review; files are not split across periods automatically. Filenames alone never select the period. Manual overrides clear previews and acknowledgments. Detection uses the same file/archive limits and local-origin guard as preview, writes nothing, and never reassigns existing imports.

Saved months have a **ลบข้อมูล** action in the imported-month table. Confirmation identifies the fiscal year, month and source file. Deletion removes that revision from active dashboard data while retaining it in local history; no restore screen is provided. A stale revision is rejected, and unrelated months remain unchanged. A deleted period can be imported again. Deletion shares the import lock and atomic file replacement, and requires a same-origin local request.

Files can be dropped anywhere on `/printer/import`, including the sidebar and scrolled content. A full-window overlay indicates the drop target. New files are ignored while a preview or import is processing; ordinary text drags remain unaffected.

At `/printer/import`, drag/drop or select multiple `.xlsx` files (up to 20 files in the queue, maximum 5 MB each). Additional selections append to the queue. Review the fiscal year/month separately for each file, then use **ตรวจสอบทั้งหมด**. Each preview still requires its own acknowledgment and explicit replacement checkbox where applicable. **นำเข้าไฟล์ที่ยืนยันแล้ว** processes only ready files sequentially. Successful files are never resent; failed files remain for correction/re-preview. Imports commit independently rather than as one all-or-nothing batch. Duplicate periods among pending valid files block confirmation. Invalid or failed files do not block unrelated valid files. Removing a queue item or clearing completed items never deletes persisted imports.

### Default dashboard entry

`/` redirects to `/dashboard`, which opens the latest imported fiscal month using the PDF dashboard's layout, KPI components and expense sidebar. Latest means the largest fiscal year/month, regardless of upload order. No imports leaves an empty current-period view; PDF numbers are never substituted. Source selection offers Excel or historical PDF; explicit monthly year/range parameters remain supported. Import-page Dashboard links return to the latest view, while per-file success links still target that file's selected fiscal period.
