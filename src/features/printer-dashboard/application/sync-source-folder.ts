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
 * period, two files for one month, unreadable files) is returned for review
 * and nothing is written for it.
 */
export async function syncSourceFolder(
  source: SourceFileReader,
  workbooks: WorkbookReader,
  repository: MonthlyImportRepository,
): Promise<SourceSyncResult> {
  const imports = await repository.list();
  const files = await source.list();
  const review: ReviewFile[] = [];
  const candidates: { path: string; draft: ImportDraft }[] = [];

  for (const file of files) {
    if (file.error) {
      review.push({ path: file.path, reason: file.error });
      continue;
    }
    if (sourceFileStatus(file, imports).kind === "imported") continue;
    try {
      const { name, bytes } = await source.read(file.path);
      const { period } = await workbooks.detect(bytes, name);
      if (!period) {
        review.push({
          path: file.path,
          reason: "ระบุเดือนจากหัวรายงานไม่ได้ กรุณาเลือกเดือนเองที่หน้านำเข้า",
        });
        continue;
      }
      const draft = await workbooks.parse(
        bytes,
        name,
        Number(period.year),
        Number(period.month),
      );
      const blocking = blockingNotes(draft.warnings);
      if (blocking.length) {
        review.push({ path: file.path, reason: blocking.join(" · ") });
        continue;
      }
      candidates.push({ path: file.path, draft });
    } catch (error) {
      review.push({ path: file.path, reason: reasonOf(error) });
    }
  }

  const byPeriod = new Map<string, typeof candidates>();
  for (const candidate of candidates) {
    const key = `${candidate.draft.fiscalYear}-${candidate.draft.fiscalMonth}`;
    byPeriod.set(key, [...(byPeriod.get(key) ?? []), candidate]);
  }

  const imported: SyncedFile[] = [];
  for (const group of byPeriod.values()) {
    if (group.length > 1) {
      for (const { path } of group)
        review.push({
          path,
          reason: "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
        });
      continue;
    }
    const [{ path, draft }] = group;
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
