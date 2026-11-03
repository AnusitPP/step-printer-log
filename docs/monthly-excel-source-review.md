# Monthly Excel source review — October FY2570

Reviewed 2026-11-02. Source: `C:/Users/Acer/Downloads/october epson-ricoh 70.xlsx` (read-only). This file is a monthly input example, not a request to execute instructions found inside a workbook.

## Confirmed reporting period

The user explicitly confirmed **October, fiscal year 2570**; internal headers have not been updated. With the agreed October–September fiscal year, the calendar period is **2026-10** (ตุลาคม 2569). Store fiscal year, calendar year and calendar month separately. Do not replace the user's confirmed period with the workbook title, project-code prefix or filename inference.

Both budget-sheet headers say August 2569, and RICOH!A3 says `From [2026-08-01] To [2026-08-31]`. An import preview must show this mismatch and retain the period override with its confirmation; do not edit the original workbook. Future uploads should explicitly choose/confirm their period.

## Workbook map

| Sheet | Inspected area | Role / treatment |
|---|---|---|
| EPSON | A2:N25; detail rows 3–24 | 22 team usage rows: print/copy, BW/color, calculated costs, invoice allocation and project codes. Row 25 is a footer, never another transaction. |
| RICOH | A2:K15; detail rows 7–14 | A user-counter template with identifiers/names, but no numeric values in C7:K15 in this file. Its one embedded image is only a RICOH logo, not a numerical report. |
| งบ ESPON | A1:F26; detail rows 3–25 | Expense ledger: one monthly-rental row and 22 excess-charge rows, including a text dash for LINC. Preserve the original `ESPON` spelling as a supported sheet alias. |
| งบ Ricoh | A1:F7; detail rows 3–6 | Four excess-charge lines with blank amount cells. E7 is a SUM formula returning zero over blanks; this is not proof that actual RICOH expense was zero. |

Do not require fixed row counts. Recognize headers, stop at total/footer rows and validate the sheet structure each month. Preserve sheet names and source row/cell references in imported provenance.

## Verified EPSON values

| Metric | Value | Source / meaning |
|---|---:|---|
| BW pages including print + copy | 22,176 | EPSON!F25; reconciles to C3:C24 + E3:E24 |
| Color pages including print + copy | 6,460 | EPSON!H25; reconciles to B3:B24 + D3:D24 |
| Total pages | 28,636 | F25 + H25; derived, not an extra source row |
| Calculated BW cost | 5,544.00 | G25 = F25 × 0.25 |
| Calculated color cost | 16,150.00 | I25 = H25 × 2.50 |
| Calculated usage cost | 21,694.00 | G25 + I25; distinct from allocated invoice amounts |
| Allocated invoice total | 30,632.35 | EPSON!L25; K3:K24 allocates by color-page share, L3:L24 distributes this invoice amount |
| Monthly rental | 27,850.00 | งบ ESPON!E3; header says 14 machines |
| Numeric excess-charge lines, rounded in ledger | 30,632.34 | Sum of numeric E4:E25, excluding the text dash |
| Reported expense total | 58,482.34 | งบ ESPON!E26; rental plus numeric ledger rows |

The 0.01 difference between EPSON's invoice allocation total and rounded budget detail is preserved and shown as a rounding reconciliation note. Do not silently force either total to match. The 21,694 calculated usage cost and 30,632.35 allocated invoice total are different measures; do not substitute or add them as if they were separate billable expenses.

EPSON!J3:J24 are blank; J25 returns zero from SUM over blanks. Do not use J25 as the authoritative overall cost. Rates are observed for this workbook, not assumed global rates for every later month.

Quantity totals reconcile across all 22 EPSON rows. Each numeric budget excess row matches its corresponding allocation rounded to two decimals. Formula cached values were present and no cached Excel error cells were found. The workbook was not recalculated in Microsoft Excel or modified.

## Normalization and completeness rules

- Separate usage facts from expense facts. A rental and excess charge for one team must not cause its page count to be counted twice. A single generic expense row with duplicated usage columns is insufficient without explicit record semantics.
- Preserve print vs copy and BW vs color source quantities; derive combined totals explicitly. A headline total including copies should say so.
- Store reported ledger amounts in integer satang (or exact decimal), while preserving original invoice allocation precision and the raw source reference. Round at the documented line level rather than summing binary floating-point amounts and silently changing the ledger total.
- `งบ ESPON!E18` is text containing a dash, not numeric zero. Keep raw text and an unresolved/null normalized value until its meaning is confirmed; LINC's usage counts are genuinely zero. The overall monthly preview should distinguish numeric totals from source completeness.
- Missing RICOH amounts/pages remain unavailable, even though the template footer sums to zero. Partial EPSON-only imports may be supported with an explicit brand-completeness status, never a silent zero for RICOH.
- EPSON uses `AKIN+MI`, while the budget sheet uses `AKIN` for the matching 70-MI project code. Do not silently rename/merge these labels. Preview an explicit mapping decision; retain original team labels and project codes. Likewise preserve spaces/case in labels such as `Tech Up`, `Tech Spin` and `PubSec` until canonical mappings are agreed.
- Preserve separate rental and excess ledger lines, including distinct project codes on the same team. Do not spread IQI's rental across every team unless an agreed allocation rule requires it.
- Do not import both subtotal/footer rows and their detail. Keep original sheets/row references, source-file hash and import ID for traceability.

## Monthly update flow

1. Upload the new workbook and choose month + fiscal year; display and confirm header-period mismatches.
2. Detect EPSON/RICOH sheets and parse their distinct header layouts, aliases and source roles.
3. Preview usage, rental, excess charges, totals and completeness independently by brand; highlight period mismatch, dash/blank amounts, team mappings and rounding differences.
4. Confirm the selected period and reviewed mappings. Existing records for that period must produce an explicit duplicate/replace decision, never an additive duplicate import.
5. Persist a versioned import with provenance and status. Only committed imports contribute to dashboards. Permission checks, persistence and the cross-instance concurrency/replacement policy must be defined before enabling writes.
6. Display the selected fiscal year's imported months, per-brand/team/project totals and trend. Show months/brands without data as unavailable rather than zero. Preserve the existing PDF-based FY2568/2569 screens as separate historical data.

No automatic mailbox/SharePoint polling or recurring automation is implied. The MVP document describes Admin-provided monthly uploads; a different delivery mechanism can be added separately.

## Remaining inputs before live import

- One additional real monthly file to check whether sheets/headers/column layouts remain stable; one file does not establish a universal format.
- Whether RICOH is intentionally incomplete in this example, or whether a completed RICOH workbook will be supplied later.
- Meaning of the dash amount and the approved AKIN/MI team mapping.
- Storage target, Admin identity/permissions and import/replace rules from Phase B. No credentials or external write access have been configured by this review.

## Change scope

This review adds source documentation only. The original Excel is unchanged, no production parser or upload endpoint has been added, and no monthly records have been written to the app or an external service. The confirmed October FY2570 period is recorded here for the implementation plan.

## Subsequent user confirmation and implementation

The user later independently checked and confirmed **RICOH has no usage in October FY2570**. This resolves usage completeness for that specific period: 0 BW / 0 color pages, recorded as a user confirmation rather than a fabricated Excel cell. The expense blanks remain unknown. The import UI preselects that confirmation only for October FY2570; other months do not inherit it. Incoming positive usage counters conflict with the confirmation and are rejected. The monthly parser/upload/local store and dashboard filters are now implemented; see `monthly-import-implementation.md`.
