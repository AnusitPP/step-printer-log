# System audit — 24 October 2026

This report supersedes the earlier verification notes for the corrected behavior below.

## Source inventory

| PDF page | Section | Treatment |
|---|---|---|
| 1 | FY2569 internal monthly color/B&W | 11 periods; 4 unlabeled values remain null; no September invented |
| 2 | FY2569 internal headline, printer volume and monetary breakdown | All printed values preserved; monetary breakdown now available as a separate baht table |
| 3 | FY2569 employee/project internal usage | 191 employees and28 projects; separate from expense employee count |
| 4 | FY2569 teams | No numeric labels; no estimated team ranking |
| 5 | Expense comparison | Current FY2569 expenses and contextual FY2568 comparison; not imported into the FY2568 section |
| 6 | FY2568 divider | No data extracted |
| 7 | FY2568 internal headline/printers, external monthly chart, print costs | External month1–8 series displayed separately; no unit or calendar-month inference |
| 8 | FY2568 teams | 9 numerically labeled teams, independently ranked by all/color/B&W |
| 9 | FY2568 internal employee/project usage | Preserved original values and internal print cost |

## Corrections

- The source model previously represented only internal color/B&W monthly data. FY2568 external monthly data was therefore omitted and replaced by a misleading empty state. A separate external series now carries its actual period labels and unknown unit.
- Reported print costs are distinct from rental-inclusive expense totals. FY2568 internal446,153.96 and external262,000 are now structured and displayed, without manufacturing a rental total. FY2569 internal387,304.5 remains distinct from page5 line items.
- Added FY2569 printer monetary values from page2: EPSON B&W51,273/color232,035; RICOH B&W123,432/color60,124. Calculated466,864 conflicts with the reported387,304.5; both remain visible.
- Reconciliation is computed in the application layer. Printer-volume minus headline: FY2569 +36; FY2568 +154,527 sheets. Category-volume minus headline: FY2569 0; FY2568 -13,570 sheets. These do not replace the headline KPI values.
- Main printing KPIs explicitly describe internal organization usage. Each section displays its source page; external data is not relabeled as color/B&W or included in internal totals.
- Expense/chart and rental details now stack within the narrow main column instead of relying on viewport-based columns that can clip card content.
- Navigation highlights the selected anchor. At1366×600, the fixed sidebar had800px of content and a lower navigation link below the viewport, without scrolling. Added vertical scrolling and verified access.

## Source limitations retained

FY2569 October/November B&W and both February values are unlabeled. FY2569 team bars have no numeric labels. FY2568 external monthly chart has no explicit unit or named calendar months. Pages6–9 contain no rental-inclusive total. Page5 has inconsistent sums and different employee counts from page3; its48.85% annotation has ambiguous placement between year columns. These limitations are disclosed, not estimated or reconciled by changing source values.

## Verification

- Independent numerical and meaning audit of the PDF against structured data.
- Independent source/code review found no material data-flow, calculation, null-handling or year-isolation defects; its short-window navigation finding was reproduced and fixed.
- Six focused tests cover arithmetic, ranking, null/source gaps, year boundaries, external series and unspecified units, reported-versus-derived totals, repository isolation and error propagation.
- Browser checks: both fiscal years, all8 external values, all11 internal periods and4 gaps, printer monetary table, internal/external cost reports, all/color/B&W ranking, team filter, expense comparison scoping, Progress semantics, selected navigation, keyboard controls, year persistence, root redirect and unsupported-year fallback.
- Layout checked at1440/1280/1024/768/390/320px, including rental card overflow; short desktop1366×600 navigation checked separately. No browser page errors.
- Lint, strict TypeScript, tests, production build and dependency audit results are recorded in the final delivery. Loading/error UI remains present; repository error propagation is tested. No external API or backend is involved.
