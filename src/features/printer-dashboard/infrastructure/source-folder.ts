import { createHash } from "node:crypto";
import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { ImportError } from "../domain/monthly-import";
import type { SourceFile } from "../domain/source-file";
import { MAX_FILE_BYTES } from "./parse-monthly-workbook";

const MAX_SOURCE_FILES = 100;
const isWorkbook = (name: string) =>
  name.toLowerCase().endsWith(".xlsx") && !name.startsWith("~$");

/**
 * Read-only view of a folder of monthly workbooks, such as a SharePoint
 * library synced by OneDrive. Files are read from the root and from one level
 * of subfolders (Oct_70, Nov_70, ...). Only files returned by list() can be
 * read, so request paths never reach the filesystem directly.
 */
export class SourceFolder {
  constructor(private readonly root: string | null) {}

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
      found.slice(0, MAX_SOURCE_FILES).map(async ({ folder, name }) => {
        const path = folder ? `${folder}/${name}` : name;
        const info = await stat(join(root, path));
        const base = {
          path,
          name,
          folder,
          size: info.size,
          modifiedAt: info.mtime.toISOString(),
        };
        if (info.size > MAX_FILE_BYTES)
          return { ...base, sha256: null, error: "ไฟล์ใหญ่เกิน 5 MB" };
        try {
          // Reading a OneDrive "online-only" file downloads it first.
          const bytes = await readFile(join(root, path));
          return {
            ...base,
            sha256: createHash("sha256").update(bytes).digest("hex"),
            error: null,
          };
        } catch {
          return { ...base, sha256: null, error: "อ่านไฟล์ไม่ได้" };
        }
      }),
    );
  }

  async read(path: string) {
    const file = (await this.list()).find((entry) => entry.path === path);
    if (!file) throw new ImportError("ไม่พบไฟล์นี้ในโฟลเดอร์ต้นทาง", 404);
    if (file.error) throw new ImportError(file.error);
    const bytes = await readFile(join(this.root!, file.path));
    if (bytes.length > MAX_FILE_BYTES)
      throw new ImportError("ไฟล์ใหญ่เกิน 5 MB");
    return { name: file.name, bytes };
  }
}
