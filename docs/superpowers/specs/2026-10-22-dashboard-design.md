# Printer dashboard design

Build a Thai, desktop-first responsive single-page dashboard at /dashboard using Next.js App Router, strict TypeScript, Tailwind, shadcn/ui primitives, Recharts, and Lucide. The supplied request explicitly authorizes immediate implementation without additional confirmation.

Use feature-first modules and a small clean architecture. Domain models and repository contracts contain no framework or source-specific dependencies. A server use case composes a view model through an injected repository; the composition root selects the static implementation. Presentation receives serializable models and only manages filter state. Smaller features need only their own model or presentation component, not empty layers.

The PDF is the sole numerical authority. Keep reported totals separate from calculated breakdowns and explain discrepancies. Null means an unlabeled PDF value, never zero. Do not infer numbers from bar heights. FY2569 team data is absent numerically and gets an empty state; FY2568 provides nine labeled teams. Monthly FY2569 has eleven months with null for October/November B&W and February color. No monthly FY2568 internal series is available. FY2568 external monthly totals are out of scope.

UI: compact dark sidebar, light canvas, amber accent, four KPI cards, grouped monthly bars, printer comparison, category detail, team ranking with all/color/B&W and team selectors, expense comparison and rental detail, visible data quality notes. Fiscal year is stored in URL and loaded on server; unsupported years fall back to 2569. Keep charts accessible through expandable data tables. Provide loading/error/empty states.

Verify important calculations and source gaps with focused tests, lint, typecheck, build, and browser desktop/mobile smoke checks. No backend, database, authentication or external integration.
