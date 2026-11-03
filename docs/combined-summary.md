# Fiscal-year summaries

From the dashboard, **สรุปข้อมูล** opens `/summary`, a fiscal-year chooser. No summary is rendered before the user chooses FY2568 or FY2569. Choosing a year navigates to `/summary?year=2568` or `/summary?year=2569` and displays exactly one year's summary. **เลือกปีงบประมาณอื่น** returns to the chooser. Reloading a year-specific URL preserves the fiscal year. Unsupported, empty or repeated year parameters return 404 instead of silently choosing a year.

Within the selected year, choose one or more of eight topics, or choose all, then press **สร้างสรุป 1 หน้า**. Draft changes do not change the displayed slide until applied. Export is disabled while the draft differs from the slide; an empty draft cannot be applied. Topic choices last for the current page visit. Missing topics remain selectable and explicitly show missing-data notes rather than data borrowed from another year or fabricated zeroes.

The eight topics cover headline usage, monthly/period values, printers and printer costs, employee/project usage, teams, expenses, the distinct ten-month budget, and project costs/campaign proposals. FY2568 has the eight external periods with unspecified units and all nine labeled teams; FY2569 has the available internal monthly values, budget and campaign proposals. Monthly gaps remain null. FY2568 budget/campaign information and FY2569 team numbers remain unavailable. Each year's panels retain source discrepancies and reporting dates; chart scales are computed within that year.

Page-5 comparison expenses are matched by fiscal year and explicitly labeled as FY2569-source comparison context when displayed in FY2568. They do not populate FY2568's missing primary rental-inclusive expense record. The ambiguous 48.85% annotation is not assigned to either fiscal year.

Each canvas is 2400×1350 (16:9). PNG exports are 4800×2700; each PDF contains one 1200×675pt page embedding the rendered slide. Filenames contain the selected fiscal year and its applied topics. Exports freeze animation at its final state and wait for fonts. Controls remain outside the exported region. Replay/pause, fullscreen and reduced motion are supported.

Verification: `npm test`, `npm run lint`, `npm run typecheck`, `npm run build`; `node tmp/summary-year-entry-check.cjs` exercises choosing a year before any summary appears, single-year data, applying topics, PNG/PDF exports for both years, reload, returning to choose another year, invalid-year 404, mobile chooser layout and dashboard entry.

## Structural refactor (2026-11-02)

Year selection markup is in `summary-year-picker.tsx`; routing validation remains in `src/app/summary/page.tsx`. The application returns `SummaryYearData` including primary/comparison expense provenance. `presentation/mappers/summary-view-model.ts` adds the existing visual scales and expense rows. Topic metadata lives in `presentation/types/summary-topic.ts`. `presentation/lib/export-summary.ts` owns rendering/download work while `SummarySlide` retains its selection state, export lock and error/finally cleanup. User-visible markup, wording, data, formats and navigation remain unchanged.
