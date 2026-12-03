import { createHash } from "node:crypto";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import { isAbsolute, join, relative, sep } from "node:path";
import { ImportError } from "../domain/monthly-import";
import type { SourceFile } from "../domain/source-file";
import { MAX_FILE_BYTES } from "./parse-monthly-workbook";

const isWorkbook = (name: string) =>
  name.toLowerCase().endsWith(".xlsx") && !name.startsWith("~$");
const isPlainSegment = (segment: string) =>
  !!segment &&
  segment !== "." &&
  segment !== ".." &&
  !/[\\/:*?"<>|\0]/.test(segment);

const MAX_SOURCE_FILES = 100;
/** Files described (stat + capped read + hash) at the same time while listing. */
const LIST_CONCURRENCY = 4;
const READ_CHUNK_BYTES = 64 * 1024;

/**
 * Reads at most `limit` bytes; throws when the file is larger, even if it grew
 * after it was listed (for example while OneDrive is still syncing it).
 * Memory grows with the data actually read, in 64 KiB chunks.
 */
async function readCapped(path: string, limit: number) {
  const handle = await open(path, "r");
  try {
    const chunks: Buffer[] = [];
    let length = 0;
    for (;;) {
      const chunk = Buffer.alloc(Math.min(READ_CHUNK_BYTES, limit + 1 - length));
      const { bytesRead } = await handle.read(chunk, 0, chunk.length, length);
      if (!bytesRead) break;
      length += bytesRead;
      if (length > limit) throw new ImportError("ไฟล์ใหญ่เกิน 5 MB");
      chunks.push(bytesRead === chunk.length ? chunk : chunk.subarray(0, bytesRead));
    }
    return Buffer.concat(chunks, length);
  } finally {
    await handle.close();
  }
}

/** Runs `task` over `items` with at most `limit` in flight, keeping order. */
async function mapLimited<T, R>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<R>,
) {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index]);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, worker),
  );
  return results;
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
    return (await this.scan()).files;
  }

  /**
   * Lists at most 100 workbooks (see list()) and reports how many eligible
   * workbooks exist and which subfolders could not be read, so callers can
   * tell when the listing is incomplete. The listing itself keeps every
   * workbook that could be found.
   */
  async scan(): Promise<{
    files: SourceFile[];
    total: number;
    unreadableFolders: string[];
  }> {
    if (!this.root) return { files: [], total: 0, unreadableFolders: [] };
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
    const unreadableFolders: string[] = [];
    for (const entry of entries) {
      if (entry.isFile() && isWorkbook(entry.name))
        found.push({ folder: "", name: entry.name });
      else if (entry.isDirectory()) {
        let children;
        try {
          children = await this.readFolder(join(root, entry.name));
        } catch {
          unreadableFolders.push(entry.name);
          continue;
        }
        for (const child of children)
          if (child.isFile() && isWorkbook(child.name))
            found.push({ folder: entry.name, name: child.name });
      }
    }
    found.sort(
      (a, b) =>
        a.folder.localeCompare(b.folder) || a.name.localeCompare(b.name),
    );
    const files = await mapLimited(
      found.slice(0, MAX_SOURCE_FILES),
      LIST_CONCURRENCY,
      ({ folder, name }) => this.describe(folder, name),
    );
    return { files, total: found.length, unreadableFolders };
  }

  /** Lists one subfolder; a seam so tests can simulate a failing read. */
  protected readFolder(path: string) {
    return readdir(path, { withFileTypes: true });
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

  /**
   * Canonical absolute path of a listed workbook, for handing to another
   * program. On top of resolve(), the real path (links, junctions and other
   * reparse points resolved) must lie inside the real source root and name
   * exactly the validated "<file>" or "<subfolder>/<file>" entry; anything
   * that resolves elsewhere is treated as missing.
   */
  async openTarget(path: string) {
    const { absolute } = await this.resolve(path);
    const missing = new ImportError("ไม่พบไฟล์นี้ในโฟลเดอร์ต้นทาง", 404);
    try {
      const [root, target] = await Promise.all([
        realpath(this.root!),
        realpath(absolute),
      ]);
      const inside = relative(root, target);
      const same =
        process.platform === "win32"
          ? (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
          : (a: string, b: string) => a === b;
      if (
        !inside ||
        isAbsolute(inside) ||
        inside.split(sep)[0] === ".." ||
        !same(inside.split(sep).join("/"), path)
      )
        throw missing;
      if (!(await lstat(target)).isFile()) throw missing;
      return target;
    } catch {
      throw missing;
    }
  }

  /**
   * Reads one workbook (see resolve) with the size cap enforced while reading,
   * and returns the SHA-256 of exactly the bytes read.
   */
  async read(path: string) {
    const { name, absolute, size } = await this.resolve(path);
    if (size > this.maxBytes) throw new ImportError("ไฟล์ใหญ่เกิน 5 MB");
    try {
      const bytes = await readCapped(absolute, this.maxBytes);
      return {
        name,
        bytes,
        sha256: createHash("sha256").update(bytes).digest("hex"),
      };
    } catch (error) {
      if (error instanceof ImportError) throw error;
      throw new ImportError("ไม่พบไฟล์นี้ในโฟลเดอร์ต้นทาง", 404);
    }
  }
}
