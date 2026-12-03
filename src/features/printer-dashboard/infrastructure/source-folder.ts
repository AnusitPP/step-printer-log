import { createHash } from "node:crypto";
import { lstat, open, readdir } from "node:fs/promises";
import { join } from "node:path";
import { ImportError } from "../domain/monthly-import";
import type { SourceFile } from "../domain/source-file";
import { MAX_FILE_BYTES } from "./parse-monthly-workbook";

const MAX_SOURCE_FILES = 100;
const isWorkbook = (name: string) =>
  name.toLowerCase().endsWith(".xlsx") && !name.startsWith("~$");
const isPlainSegment = (segment: string) =>
  !!segment &&
  segment !== "." &&
  segment !== ".." &&
  !/[\\/:*?"<>|\0]/.test(segment);

/**
 * Reads at most `limit` bytes; throws when the file is larger, even if it grew
 * after it was listed (for example while OneDrive is still syncing it).
 */
async function readCapped(path: string, limit: number) {
  const handle = await open(path, "r");
  try {
    const buffer = Buffer.alloc(limit + 1);
    let length = 0;
    while (length <= limit) {
      const { bytesRead } = await handle.read(
        buffer,
        length,
        buffer.length - length,
        length,
      );
      if (!bytesRead) break;
      length += bytesRead;
    }
    if (length > limit) throw new ImportError("ไฟล์ใหญ่เกิน 5 MB");
    return buffer.subarray(0, length);
  } finally {
    await handle.close();
  }
}

/**
 * Read-only view of a folder of monthly workbooks, such as a SharePoint
 * library synced by OneDrive. Files are read from the root and from one level
 * of real subfolders (Oct_70, Nov_70, ...); symbolic links are not followed.
 */
export class SourceFolder {
  constructor(
    private readonly root: string | null,
    private readonly maxBytes = MAX_FILE_BYTES,
  ) {}

  get configured() {
    return this.root !== null;
  }

  async list(): Promise<SourceFile[]> {
    if (!this.root) return [];
    const root = this.root;
    let entries;
    try {
      entries = await readdir(root, { withFileTypes: true });
    } catch {
      throw new ImportError(
        "เปิดโฟลเดอร์ต้นทางไม่ได้ กรุณาตรวจสอบ IQI_SOURCE_DIR และการ sync ของ OneDrive",
        500,
      );
    }
    const found: { folder: string; name: string }[] = [];
    for (const entry of entries) {
      if (entry.isFile() && isWorkbook(entry.name))
        found.push({ folder: "", name: entry.name });
      else if (entry.isDirectory())
        for (const child of await readdir(join(root, entry.name), {
          withFileTypes: true,
        }).catch(() => []))
          if (child.isFile() && isWorkbook(child.name))
            found.push({ folder: entry.name, name: child.name });
    }
    found.sort(
      (a, b) =>
        a.folder.localeCompare(b.folder) || a.name.localeCompare(b.name),
    );
    return Promise.all(
      found
        .slice(0, MAX_SOURCE_FILES)
        .map(({ folder, name }) => this.describe(folder, name)),
    );
  }

  /** Never throws: one file vanishing or failing mid-sync must not hide the others. */
  private async describe(folder: string, name: string): Promise<SourceFile> {
    const path = folder ? `${folder}/${name}` : name;
    const base = { path, name, folder };
    let size: number, modifiedAt: string;
    try {
      const info = await lstat(join(this.root!, path));
      if (!info.isFile()) throw new Error("not a file");
      size = info.size;
      modifiedAt = info.mtime.toISOString();
    } catch {
      return {
        ...base,
        size: null,
        modifiedAt: null,
        sha256: null,
        error: "อ่านไฟล์ไม่ได้",
      };
    }
    if (size > this.maxBytes)
      return { ...base, size, modifiedAt, sha256: null, error: "ไฟล์ใหญ่เกิน 5 MB" };
    try {
      // Reading a OneDrive "online-only" file downloads it first.
      const bytes = await readCapped(join(this.root!, path), this.maxBytes);
      return {
        ...base,
        size,
        modifiedAt,
        sha256: createHash("sha256").update(bytes).digest("hex"),
        error: null,
      };
    } catch (error) {
      return {
        ...base,
        size,
        modifiedAt,
        sha256: null,
        error:
          error instanceof ImportError ? error.message : "อ่านไฟล์ไม่ได้",
      };
    }
  }

  /**
   * Resolves a listed workbook path to an absolute path. Applies the same
   * eligibility rules as list() — a relative "<file>.xlsx" or
   * "<subfolder>/<file>.xlsx" path, a real subfolder, a regular file —
   * without listing or hashing other files.
   */
  async resolve(path: string) {
    const missing = new ImportError("ไม่พบไฟล์นี้ในโฟลเดอร์ต้นทาง", 404);
    if (!this.root) throw missing;
    const segments = path.split("/");
    if (
      segments.length > 2 ||
      !segments.every(isPlainSegment) ||
      !isWorkbook(segments[segments.length - 1])
    )
      throw missing;
    try {
      if (segments.length === 2) {
        const folder = await lstat(join(this.root, segments[0]));
        if (!folder.isDirectory() || folder.isSymbolicLink()) throw missing;
      }
      const absolute = join(this.root, ...segments);
      const file = await lstat(absolute);
      if (!file.isFile()) throw missing;
      return { name: segments[segments.length - 1], absolute, size: file.size };
    } catch {
      throw missing;
    }
  }

  /** Reads one workbook (see resolve) with the size cap enforced while reading. */
  async read(path: string) {
    const { name, absolute, size } = await this.resolve(path);
    if (size > this.maxBytes) throw new ImportError("ไฟล์ใหญ่เกิน 5 MB");
    try {
      return { name, bytes: await readCapped(absolute, this.maxBytes) };
    } catch (error) {
      if (error instanceof ImportError) throw error;
      throw new ImportError("ไม่พบไฟล์นี้ในโฟลเดอร์ต้นทาง", 404);
    }
  }
}
