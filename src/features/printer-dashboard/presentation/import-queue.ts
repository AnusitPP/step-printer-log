import type { ImportDraft } from "../domain/monthly-import";
import { fiscalMonths } from "../domain/monthly-import";

// Filenames in this workflow use Buddhist fiscal years, including short 68/69/70.
// Do not infer calendar years, numeric months or conflicting filename periods.
export function detectFilenamePeriod(filename: string) {
  const tokens = filename
    .toLowerCase()
    .replace(/\.xlsx$/i, "")
    .replace(/[๐-๙]/g, (digit) => String("๐๑๒๓๔๕๖๗๘๙".indexOf(digit)))
    .replace(/\./g, "")
    .replace(/(?:ปีงบประมาณ|ปีงบ|fy|พศ)(?=\d)/g, " ")
    .split(/[^a-zก-๙0-9]+/u)
    .filter(Boolean);
  const english = [
    "october oct",
    "november nov",
    "december dec",
    "january jan",
    "february feb",
    "march mar",
    "april apr",
    "may",
    "june jun",
    "july jul",
    "august aug",
    "september sep sept",
  ];
  const thai = [
    "ตค",
    "พย",
    "ธค",
    "มค",
    "กพ",
    "มีค",
    "เมย",
    "พค",
    "มิย",
    "กค",
    "สค",
    "กย",
  ];
  const months = fiscalMonths.flatMap((name, index) =>
    tokens.some(
      (token) =>
        token === name ||
        token === thai[index] ||
        english[index].split(" ").includes(token),
    )
      ? [index + 1]
      : [],
  );
  const years = [
    ...new Set(
      tokens
        .filter((token) => /^(?:2[5-6]\d{2}|2700|[6-9]\d)$/.test(token))
        .map((token) =>
          token.length === 2 ? 2500 + Number(token) : Number(token),
        ),
    ),
  ];
  return months.length === 1 && years.length === 1
    ? { year: String(years[0]), month: String(months[0]) }
    : null;
}
export type ImportHistory = {
  id: string;
  fiscalYear: number;
  fiscalMonth: number;
  sourceFile: string;
  importedAt: string;
  warningCount: number;
};
export type ImportPreview = {
  draft: ImportDraft;
  existing: { id: string; sourceFile: string; importedAt: string } | null;
};
export type QueuedImport = {
  id: string;
  file: File;
  year: string;
  month: string;
  preview: ImportPreview | null;
  acknowledged: boolean;
  replace: boolean;
  busy: boolean;
  error: string;
  validationError: string;
  success: boolean;
  periodHint?: string;
};
export const MAX_QUEUED_FILES = 20;
export function validateQueuedFile(file: { name: string; size: number }) {
  if (!file.name.toLowerCase().endsWith(".xlsx"))
    return "รองรับเฉพาะไฟล์ .xlsx";
  if (file.size === 0 || file.size > 5 * 1024 * 1024)
    return "ไฟล์ต้องมีข้อมูลและขนาดไม่เกิน 5 MB";
  return "";
}
export function conflictingPeriods(
  items: {
    id: string;
    year: string;
    month: string;
    success: boolean;
    error?: string;
    validationError?: string;
  }[],
) {
  const periods = new Map<string, string[]>();
  for (const item of items) {
    if (
      item.success ||
      item.error ||
      item.validationError ||
      !item.year ||
      !item.month
    )
      continue;
    const key = `${Number(item.year)}-${Number(item.month)}`;
    periods.set(key, [...(periods.get(key) ?? []), item.id]);
  }
  return new Set([...periods.values()].filter((ids) => ids.length > 1).flat());
}
export function isReadyToImport(item: QueuedImport, conflicts: Set<string>) {
  return (
    !!item.preview &&
    item.acknowledged &&
    (!item.preview.existing || item.replace) &&
    !item.success &&
    !item.busy &&
    !item.validationError &&
    !conflicts.has(item.id)
  );
}
