import {
  ImportError,
  type ImportDraft,
  type MonthlyImportRepository,
} from "../domain/monthly-import";
import { blockingNotes, type SourceFile } from "../domain/source-file";

export interface SourceFileReader {
  /**
   * Listed files (possibly capped), the number of eligible files, and the
   * subfolders whose contents could not be listed.
   */
  scan(): Promise<{
    files: SourceFile[];
    total: number;
    unreadableFolders: string[];
  }>;
  /** The file's bytes and the SHA-256 of exactly those bytes. */
  read(path: string): Promise<{ name: string; bytes: Buffer; sha256: string }>;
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
  /** Set when the sync stopped before writing anything (incomplete listing). */
  stopped: string | null;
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
 * for it. Files are grouped by the month in their report headings; a month
 * with more than one file in the folder is never written, counting files
 * that already match stored data (under any month) or that failed a check.
 * Whether a file is already imported is decided from the bytes that are
 * detected and parsed, not from the listing's hash. When the listing is
 * incomplete (more workbooks than the limit, or a subfolder that could not be
 * read), nothing is written at all and `stopped` explains why.
 */
export async function syncSourceFolder(
  source: SourceFileReader,
  workbooks: WorkbookReader,
  repository: MonthlyImportRepository,
): Promise<SourceSyncResult> {
  const imports = await repository.list();
  const { files, total, unreadableFolders } = await source.scan();
  const review: ReviewFile[] = [];
  // Duplicate detection needs every file; an incomplete listing could hide a
  // second workbook for a month, so nothing is written automatically.
  if (unreadableFolders.length)
    return {
      checked: files.length,
      stopped: `อ่านรายการไฟล์ในโฟลเดอร์ ${unreadableFolders.join(", ")} ไม่สำเร็จ ตรวจรายการได้ไม่ครบ จึงไม่ดึงข้อมูลอัตโนมัติ กรุณาตรวจการ sync ของ OneDrive แล้วรีเฟรชอีกครั้ง หรือนำเข้าที่หน้านำเข้า`,
      imported: [],
      review: [],
    };
  if (total > files.length)
    return {
      checked: files.length,
      stopped: `โฟลเดอร์ต้นทางมีไฟล์ ${total} ไฟล์ เกินกว่าที่ตรวจได้ครั้งละ ${files.length} ไฟล์ จึงไม่ดึงข้อมูลอัตโนมัติ กรุณาย้ายไฟล์เก่าออก หรือนำเข้าที่หน้านำเข้า`,
      imported: [],
      review: [],
    };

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
    // Every readable file is grouped by the month in its report headings,
    // including files whose bytes are already imported (a manual import may
    // have stored them under a different month). "Already imported" uses the
    // hash of the bytes read here, which are the bytes detected and parsed;
    // the file may have changed since it was listed.
    let alreadyImported = false;
    let period: string | null = null;
    try {
      const { name, bytes, sha256 } = await source.read(file.path);
      alreadyImported = imports.some((record) => record.sourceHash === sha256);
      const detected = (await workbooks.detect(bytes, name)).period;
      if (!detected) {
        inspected.push({
          path: file.path,
          period: null,
          outcome: alreadyImported
            ? null
            : {
                reason:
                  "ระบุเดือนจากหัวรายงานไม่ได้ กรุณาเลือกเดือนเองที่หน้านำเข้า",
              },
        });
        continue;
      }
      const year = Number(detected.year),
        month = Number(detected.month);
      period = `${year}-${month}`;
      if (alreadyImported) {
        inspected.push({ path: file.path, period, outcome: null });
        continue;
      }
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
      inspected.push({
        path: file.path,
        period,
        outcome: alreadyImported ? null : { reason: reasonOf(error) },
      });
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

  return { checked: files.length, stopped: null, imported, review };
}
