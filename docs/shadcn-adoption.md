# shadcn/ui adoption

Applied to the existing dashboard on 24 October 2026 using the official CLI and the configured `new-york` / Radix components. No preset, project scaffold, domain data or calculation changes.

- Fiscal-year and team controls now compose Select, SelectTrigger, SelectContent, SelectGroup, SelectItem and SelectValue.
- Team print-type controls use a single-selection ToggleGroup; clicking the selected value cannot clear the required selection. Filtering remains scoped to the existing team chart/table.
- Loading uses Skeleton; unavailable source data uses Empty composition.
- Usage and expense tables use Table primitives; quality notes use Alert; year labels use Badge; footer uses Separator.
- Expense ratios use Progress, including actual accessible value/max attributes. The local Progress adapter supports the existing raw amount/max contract as well as percentages.
- Added semantic popover/accent/input/ring/chart/secondary tokens. Background now means a white UI surface; the separate canvas token retains the black page frame. Existing black/yellow/white theme and Figma layout remain.
- Preserved existing customized Button/Card APIs. Rewrote the CLI's generated `cn` package imports to the project's existing `@/shared/lib/utils` helper and removed that unnecessary dependency. Radix is the new interaction dependency.

Validation: lint, strict TypeScript, all 3 existing tests and production build passed. Chrome checked year/team menus, keyboard selection and Escape, single-select behavior, team table values, year URL persistence, unavailable-data state, Progress accessibility attributes, white popup contrast, and no horizontal overflow at 1440/1024/768/390px. No browser page errors.
