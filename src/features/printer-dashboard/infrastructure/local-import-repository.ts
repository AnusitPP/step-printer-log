import lockfile from "proper-lockfile";
import { mkdir, readFile, writeFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import {
  ImportError,
  validatePeriod,
  type ImportDraft,
  type MonthlyImport,
  type MonthlyImportRepository,
} from "../domain/monthly-import";
interface Store {
  schemaVersion: 1;
  imports: MonthlyImport[];
  history: MonthlyImport[];
}
export class LocalImportRepository implements MonthlyImportRepository {
  constructor(private readonly directory: string) {}
  private async read(): Promise<Store> {
    try {
      const data = JSON.parse(
        await readFile(join(this.directory, "monthly-imports.json"), "utf8"),
      ) as Store;
      if (
        data.schemaVersion !== 1 ||
        !Array.isArray(data.imports) ||
        !Array.isArray(data.history)
      )
        throw new Error("Invalid monthly store");
      for (const row of data.imports) {
        validatePeriod(row.fiscalYear, row.fiscalMonth);
        if (
          typeof row.id !== "string" ||
          !Array.isArray(row.usage) ||
          !Array.isArray(row.expenses)
        )
          throw new Error("Invalid import record");
      }
      return data;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT")
        return { schemaVersion: 1, imports: [], history: [] };
      throw error;
    }
  }
  async list() {
    return (await this.read()).imports;
  }
  async save(draft: ImportDraft, replaceId?: string) {
    validatePeriod(draft.fiscalYear, draft.fiscalMonth);
    return this.mutate((store) => {
      const existing = store.imports.find(
        (r) =>
          r.fiscalYear === draft.fiscalYear &&
          r.fiscalMonth === draft.fiscalMonth,
      );
      if (existing && !replaceId)
        throw new ImportError(
          "เดือนนี้มีข้อมูลแล้ว กรุณาตรวจสอบและยืนยันการแทนที่",
          409,
        );
      if (replaceId && existing?.id !== replaceId)
        throw new ImportError(
          "ข้อมูลเดือนนี้เปลี่ยนไปแล้ว กรุณาดูตัวอย่างใหม่ก่อนแทนที่",
          409,
        );
      if (
        store.imports.some(
          (r) => r.sourceHash === draft.sourceHash && r.id !== existing?.id,
        )
      )
        throw new ImportError(
          "ไฟล์นี้ถูกนำเข้าเป็นเดือนอื่นแล้ว กรุณาตรวจสอบไฟล์",
          409,
        );
      const record: MonthlyImport = {
        ...draft,
        id: randomUUID(),
        importedAt: new Date().toISOString(),
      };
      if (existing) store.history.push(existing);
      store.imports = [
        ...store.imports.filter((r) => r.id !== existing?.id),
        record,
      ];
      return record;
    });
  }
  async delete(id: string, year: number, month: number) {
    validatePeriod(year, month);
    await this.mutate((store) => {
      const existing = store.imports.find(
        (r) => r.fiscalYear === year && r.fiscalMonth === month,
      );
      if (!existing || existing.id !== id)
        throw new ImportError(
          "ข้อมูลเดือนนี้เปลี่ยนไปแล้ว กรุณารีเฟรชก่อนลบอีกครั้ง",
          409,
        );
      store.history.push(existing);
      store.imports = store.imports.filter((r) => r.id !== id);
    });
  }
  private async mutate<T>(change: (store: Store) => T): Promise<T> {
    await mkdir(this.directory, { recursive: true });
    const lock = join(this.directory, "monthly-imports.lock");
    let release: () => Promise<void>;
    let compromised: Error | null = null;
    try {
      release = await lockfile.lock(this.directory, {
        lockfilePath: lock,
        stale: 10000,
        update: 2000,
        retries: { retries: 20, minTimeout: 100, maxTimeout: 250 },
        onCompromised: (error) => {
          compromised = error;
        },
      });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ELOCKED")
        throw new ImportError(
          "มีการบันทึกข้อมูลอื่นอยู่ กรุณาลองใหม่อีกครั้ง",
          503,
        );
      throw error;
    }
    const temporary = join(
      this.directory,
      `monthly-imports.${randomUUID()}.tmp`,
    );
    try {
      const store = await this.read();
      const result = change(store);
      await writeFile(temporary, JSON.stringify(store, null, 2), {
        encoding: "utf8",
        flag: "wx",
      });
      if (compromised) throw compromised;
      await rename(temporary, join(this.directory, "monthly-imports.json"));
      return result;
    } finally {
      try {
        await rm(temporary, { force: true });
      } finally {
        await release();
      }
    }
  }
}
