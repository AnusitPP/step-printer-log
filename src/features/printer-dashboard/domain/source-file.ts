import { fiscalMonths } from "./monthly-import";

const monthCodes = [
  "oct",
  "nov",
  "dec",
  "jan",
  "feb",
  "mar",
  "apr",
  "may",
  "jun",
  "jul",
  "aug",
  "sep",
];

export interface SourceFile {
  /** Path relative to the source root, always with "/" separators. */
  path: string;
  name: string;
  folder: string;
  /** null when the file could not be inspected (e.g. removed during sync). */
  size: number | null;
  modifiedAt: string | null;
  sha256: string | null;
  error: string | null;
}

export type SourceFileStatus =
  | { kind: "imported"; fiscalYear: number; fiscalMonth: number }
  | { kind: "changed"; fiscalYear: number; fiscalMonth: number }
  | { kind: "new"; fiscalYear: number; fiscalMonth: number }
  | { kind: "unknown" };

/**
 * Folder names follow the SharePoint convention "<Mon>_<YY>", where YY is the
 * Buddhist fiscal year (Oct_70 = FY2570 month 1). This is only a hint for
 * status display; the import itself still detects the period from the
 * workbook's report headings.
 */
export function folderPeriod(folder: string) {
  const match = /^([a-z]{3})_(\d{2})$/i.exec(folder.trim());
  if (!match) return null;
  const month = monthCodes.indexOf(match[1].toLowerCase()) + 1;
  if (!month) return null;
  return { fiscalYear: 2500 + Number(match[2]), fiscalMonth: month };
}

export function sourceFileStatus(
  file: Pick<SourceFile, "folder" | "sha256">,
  imports: { fiscalYear: number; fiscalMonth: number; sourceHash: string }[],
): SourceFileStatus {
  const sameFile = file.sha256
    ? imports.find((record) => record.sourceHash === file.sha256)
    : undefined;
  if (sameFile)
    return {
      kind: "imported",
      fiscalYear: sameFile.fiscalYear,
      fiscalMonth: sameFile.fiscalMonth,
    };
  const period = folderPeriod(file.folder);
  if (!period) return { kind: "unknown" };
  const samePeriod = imports.some(
    (record) =>
      record.fiscalYear === period.fiscalYear &&
      record.fiscalMonth === period.fiscalMonth,
  );
  return { kind: samePeriod ? "changed" : "new", ...period };
}

/**
 * Import notes that stop an automatic import from the source folder. Only the
 * usage sheets (EPSON, RICOH) matter for this: a usage period that differs
 * from the detected month, or a brand without usage numbers. Everything else
 * (budget-sheet notes, empty expense cells, per-user RICOH data, rounding) is
 * informational. Matches the parser's note texts.
 */
const BLOCKING_NOTES = [
  /^(EPSON|RICOH): ช่วงวันที่ .* ต่างจากเดือนที่เลือก/,
  /^(EPSON|RICOH): ยังไม่มีข้อมูลปริมาณพิมพ์/,
];

export function blockingNotes(warnings: string[]) {
  return warnings.filter((warning) =>
    BLOCKING_NOTES.some((pattern) => pattern.test(warning)),
  );
}

/**
 * Picks which pending source files fit in the import queue, in list order,
 * so a bulk add never fetches files the queue would reject.
 */
export function planSourceAdd<T>(pending: T[], capacity: number) {
  const room = Math.max(0, Math.floor(capacity));
  return { selected: pending.slice(0, room), skipped: pending.slice(room) };
}

export function periodLabel(fiscalYear: number, fiscalMonth: number) {
  return `${fiscalMonths[fiscalMonth - 1]} ปีงบ ${fiscalYear}`;
}
