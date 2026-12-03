import {
  ImportError,
  type ImportDraft,
  type MonthlyImportRepository,
} from "../domain/monthly-import";
import {
  blockingNotes,
  sourceFileStatus,
  type SourceFile,
} from "../domain/source-file";

export interface SourceFileReader {
  list(): Promise<SourceFile[]>;
  read(path: string): Promise<{ name: string; bytes: Buffer }>;
}

export interface WorkbookReader {
  detect(
    bytes: Buffer,
    name: string,
  ): Promise<{ period: { year: string; month: string } | null }>;
  parse(
    bytes: Buffer,
    name: string,
    fiscalYear: number,
    fiscalMonth: number,
  ): Promise<ImportDraft>;
}

export interface SyncedFile {
  path: string;
  fiscalYear: number;
  fiscalMonth: number;
  replaced: boolean;
}

export interface ReviewFile {
  path: string;
  reason: string;
}

export interface SourceSyncResult {
  checked: number;
  imported: SyncedFile[];
  review: ReviewFile[];
}

const reasonOf = (error: unknown) =>
  error instanceof ImportError ? error.message : "อ่านไฟล์ไม่สำเร็จ";

/**
 * Imports every workbook in the source folder that is new or changed and
 * has no blocking note on its usage sheets (see blockingNotes). The period comes from the workbook headings. A
 * month that already has data is replaced and the previous record stays in
 * the repository history. Anything that needs a person (blocking notes, unknown
 * period, unreadable files) is returned for review and nothing is written
 * for it. A month with more than one file in the folder is never written,
 * counting files that already match the stored data or that failed a check.
 */
export async function syncSourceFolder(
  source: SourceFileReader,
  workbooks: WorkbookReader,
  repository: MonthlyImportRepository,
): Promise<SourceSyncResult> {
  const imports = await repository.list();
  const files = await source.list();
  const review: ReviewFile[] = [];

  // First pass: find each file's month (when it can be known) and whether it
  // could be saved. Nothing is written until every file has been inspected.
  type Inspected = {
    path: string;
    period: string | null;
    /** A draft that may be saved, or why it cannot be (null: already imported). */
    outcome: { draft: ImportDraft } | { reason: string } | null;
  };
  const inspected: Inspected[] = [];
  for (const file of files) {
    if (file.error) {
      inspected.push({ path: file.path, period: null, outcome: { reason: file.error } });
      continue;
    }
    const status = sourceFileStatus(file, imports);
    if (status.kind === "imported") {
      inspected.push({
        path: file.path,
        period: `${status.fiscalYear}-${status.fiscalMonth}`,
        outcome: null,
      });
      continue;
    }
    let period: string | null = null;
    try {
      const { name, bytes } = await source.read(file.path);
      const detected = (await workbooks.detect(bytes, name)).period;
      if (!detected) {
        inspected.push({
          path: file.path,
          period: null,
          outcome: {
            reason: "ระบุเดือนจากหัวรายงานไม่ได้ กรุณาเลือกเดือนเองที่หน้านำเข้า",
          },
        });
        continue;
      }
      const year = Number(detected.year),
        month = Number(detected.month);
      period = `${year}-${month}`;
      const draft = await workbooks.parse(bytes, name, year, month);
      const blocking = blockingNotes(draft.warnings);
      inspected.push({
        path: file.path,
        period,
        outcome: blocking.length
          ? { reason: blocking.join(" · ") }
          : { draft },
      });
    } catch (error) {
      inspected.push({ path: file.path, period, outcome: { reason: reasonOf(error) } });
    }
  }

  // A month with more than one file in the folder (including a file that
  // matches the current data, or one that failed a check) is never written.
  const filesPerPeriod = new Map<string, number>();
  for (const { period } of inspected)
    if (period) filesPerPeriod.set(period, (filesPerPeriod.get(period) ?? 0) + 1);

  const imported: SyncedFile[] = [];
  for (const { path, period, outcome } of inspected) {
    if (!outcome) continue;
    if (period && filesPerPeriod.get(period)! > 1) {
      review.push({
        path,
        reason: "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
      });
      continue;
    }
    if ("reason" in outcome) {
      review.push({ path, reason: outcome.reason });
      continue;
    }
    const { draft } = outcome;
    const existing = imports.find(
      (record) =>
        record.fiscalYear === draft.fiscalYear &&
        record.fiscalMonth === draft.fiscalMonth,
    );
    try {
      await repository.save(draft, existing?.id);
      imported.push({
        path,
        fiscalYear: draft.fiscalYear,
        fiscalMonth: draft.fiscalMonth,
        replaced: !!existing,
      });
    } catch (error) {
      review.push({ path, reason: reasonOf(error) });
    }
  }

  return { checked: files.length, imported, review };
}
