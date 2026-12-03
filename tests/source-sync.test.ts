import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import {
  syncSourceFolder,
  type SourceFileReader,
  type WorkbookReader,
} from "../src/features/printer-dashboard/application/sync-source-folder";
import {
  ImportError,
  type ImportDraft,
  type MonthlyImport,
  type MonthlyImportRepository,
} from "../src/features/printer-dashboard/domain/monthly-import";

const hash = (text: string) => createHash("sha256").update(text).digest("hex");

/**
 * Each fake file's content is "<year>-<month>[-warn|-nodate|-bad]#<tag>".
 * The workbook reader derives the period and warnings from that text.
 */
function fakeSource(
  files: Record<string, string | { error: string }>,
  total = Object.keys(files).length,
  {
    unreadableFolders = [] as string[],
    scanned = {} as Record<string, string>,
  } = {},
) {
  const source: SourceFileReader = {
    async scan() {
      const listed = Object.entries(files).map(([path, content]) => ({
        path,
        name: path.split("/").pop()!,
        folder: path.includes("/") ? path.split("/")[0] : "",
        size: 1,
        modifiedAt: "2026-12-01T00:00:00.000Z",
        // `scanned` overrides the content seen when listing (the file
        // changed between the listing and the read).
        sha256:
          typeof content === "string" ? hash(scanned[path] ?? content) : null,
        error: typeof content === "string" ? null : content.error,
      }));
      return { files: listed, total, unreadableFolders };
    },
    async read(path) {
      const content = files[path];
      if (typeof content !== "string") throw new ImportError("อ่านไฟล์ไม่ได้");
      return {
        name: path.split("/").pop()!,
        bytes: Buffer.from(content),
        sha256: hash(content),
      };
    },
  };
  return source;
}

const workbooks: WorkbookReader = {
  async detect(bytes) {
    const text = bytes.toString();
    if (text.includes("-nodate")) return { period: null };
    const [year, month] = text.split("#")[0].split("-");
    return { period: { year, month } };
  },
  async parse(bytes, name, fiscalYear, fiscalMonth) {
    const text = bytes.toString();
    if (text.includes("-bad")) throw new ImportError("ไม่พบชีต EPSON");
    return {
      fiscalYear,
      fiscalMonth,
      sourceFile: name,
      sourceHash: hash(text),
      usage: [],
      expenses: [],
      warnings: [
        "งบ ESPON: หัวตารางระบุ ตุลาคม 2569 ต่างจากช่วงที่เลือก กรุณายืนยันช่วงข้อมูล",
        "EPSON: 1 รายการค่าใช้จ่ายว่างหรือเป็นขีด เก็บเป็นยังไม่มีข้อมูล",
        ...(text.includes("-warn")
          ? [
              "RICOH: ช่วงวันที่ From [2026-08-01] To [2026-08-31] ต่างจากเดือนที่เลือก กรุณายืนยันช่วงข้อมูล",
            ]
          : []),
      ],
      reportedTotals: [],
    } satisfies ImportDraft;
  },
};

class MemoryRepository implements MonthlyImportRepository {
  history: MonthlyImport[] = [];
  constructor(public imports: MonthlyImport[] = []) {}
  async list() {
    return this.imports;
  }
  async save(draft: ImportDraft, replaceId?: string) {
    const existing = this.imports.find(
      (r) =>
        r.fiscalYear === draft.fiscalYear &&
        r.fiscalMonth === draft.fiscalMonth,
    );
    if (existing && existing.id !== replaceId)
      throw new ImportError("เดือนนี้มีข้อมูลแล้ว", 409);
    const record = {
      ...draft,
      id: `id-${draft.fiscalYear}-${draft.fiscalMonth}-${draft.sourceHash.slice(0, 6)}`,
      importedAt: "2026-12-03T00:00:00.000Z",
    };
    if (existing) this.history.push(existing);
    this.imports = [...this.imports.filter((r) => r !== existing), record];
    return record;
  }
  async delete() {}
}

const imported = (year: number, month: number, content: string) =>
  ({
    id: `old-${year}-${month}`,
    fiscalYear: year,
    fiscalMonth: month,
    sourceFile: "old.xlsx",
    sourceHash: hash(content),
    usage: [],
    expenses: [],
    warnings: [],
    reportedTotals: [],
    importedAt: "2026-11-01T00:00:00.000Z",
  }) satisfies MonthlyImport;

test("sync imports new months and replaces changed ones, keeping history", async () => {
  const repository = new MemoryRepository([
    imported(2570, 1, "2570-1#v1"),
    imported(2570, 2, "2570-2#same"),
  ]);
  const result = await syncSourceFolder(
    fakeSource({
      "Oct_70/oct.xlsx": "2570-1#v2",
      "Nov_70/nov.xlsx": "2570-2#same",
      "Dec_70/dec.xlsx": "2570-3#new",
    }),
    workbooks,
    repository,
  );
  assert.equal(result.checked, 3);
  assert.deepEqual(result.review, []);
  assert.deepEqual(
    result.imported.map(({ path, fiscalMonth, replaced }) => ({
      path,
      fiscalMonth,
      replaced,
    })),
    [
      { path: "Oct_70/oct.xlsx", fiscalMonth: 1, replaced: true },
      { path: "Dec_70/dec.xlsx", fiscalMonth: 3, replaced: false },
    ],
  );
  assert.deepEqual(
    repository.history.map((r) => r.id),
    ["old-2570-1"],
  );
  assert.equal(
    repository.imports.find((r) => r.fiscalMonth === 1)?.sourceHash,
    hash("2570-1#v2"),
  );

  // A second sync finds everything already imported and writes nothing.
  const again = await syncSourceFolder(
    fakeSource({
      "Oct_70/oct.xlsx": "2570-1#v2",
      "Nov_70/nov.xlsx": "2570-2#same",
      "Dec_70/dec.xlsx": "2570-3#new",
    }),
    workbooks,
    repository,
  );
  assert.deepEqual(again.imported, []);
  assert.deepEqual(again.review, []);
});

test("files that need a person are reported and never written", async () => {
  const repository = new MemoryRepository([imported(2570, 1, "2570-1#v1")]);
  const result = await syncSourceFolder(
    fakeSource({
      "Oct_70/oct.xlsx": "2570-1-warn#v2",
      "Nov_70/nov.xlsx": "2570-2-nodate",
      "Dec_70/dec.xlsx": "2570-3-bad",
      "Jan_70/a.xlsx": "2570-4#a",
      "Jan_70/b.xlsx": "2570-4#b",
      "Feb_70/big.xlsx": { error: "ไฟล์ใหญ่เกิน 5 MB" },
    }),
    workbooks,
    repository,
  );
  assert.deepEqual(result.imported, []);
  assert.deepEqual(
    Object.fromEntries(result.review.map((file) => [file.path, file.reason])),
    {
      "Oct_70/oct.xlsx":
        "RICOH: ช่วงวันที่ From [2026-08-01] To [2026-08-31] ต่างจากเดือนที่เลือก กรุณายืนยันช่วงข้อมูล",
      "Nov_70/nov.xlsx": "ระบุเดือนจากหัวรายงานไม่ได้ กรุณาเลือกเดือนเองที่หน้านำเข้า",
      "Dec_70/dec.xlsx": "ไม่พบชีต EPSON",
      "Jan_70/a.xlsx": "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
      "Jan_70/b.xlsx": "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
      "Feb_70/big.xlsx": "ไฟล์ใหญ่เกิน 5 MB",
    },
  );
  assert.deepEqual(
    repository.imports.map((r) => r.id),
    ["old-2570-1"],
  );
  assert.deepEqual(repository.history, []);
});

test("a save that loses a race is reported instead of failing the sync", async () => {
  const repository = new MemoryRepository();
  repository.save = async () => {
    throw new ImportError("ข้อมูลเดือนนี้เปลี่ยนไปแล้ว", 409);
  };
  const result = await syncSourceFolder(
    fakeSource({ "Mar_70/mar.xlsx": "2570-6#x" }),
    workbooks,
    repository,
  );
  assert.deepEqual(result.imported, []);
  assert.deepEqual(result.review, [
    { path: "Mar_70/mar.xlsx", reason: "ข้อมูลเดือนนี้เปลี่ยนไปแล้ว" },
  ]);
});

test("a month with a second file is never written, even if one file matches or is blocked", async () => {
  const duplicate =
    "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า";

  // One file matches the active import, the other changed: no replacement.
  const matching = new MemoryRepository([imported(2570, 2, "2570-2#same")]);
  const pair = await syncSourceFolder(
    fakeSource({
      "Nov_70/nov.xlsx": "2570-2#same",
      "Nov_70/nov-v2.xlsx": "2570-2#changed",
    }),
    workbooks,
    matching,
  );
  assert.deepEqual(pair.imported, []);
  assert.deepEqual(pair.review, [{ path: "Nov_70/nov-v2.xlsx", reason: duplicate }]);
  assert.deepEqual(matching.imports.map((r) => r.id), ["old-2570-2"]);
  assert.deepEqual(matching.history, []);

  // One file has a blocking note or a parse error, the other is valid.
  for (const blocked of ["2570-3-warn#a", "2570-3-bad"]) {
    const repository = new MemoryRepository();
    const result = await syncSourceFolder(
      fakeSource({
        "Dec_70/a.xlsx": blocked,
        "Dec_70/b.xlsx": "2570-3#b",
      }),
      workbooks,
      repository,
    );
    assert.deepEqual(result.imported, [], blocked);
    assert.deepEqual(
      result.review,
      [
        { path: "Dec_70/a.xlsx", reason: duplicate },
        { path: "Dec_70/b.xlsx", reason: duplicate },
      ],
      blocked,
    );
    assert.deepEqual(repository.imports, [], blocked);
  }
});

test("files are grouped by their heading month even when stored under another month", async () => {
  // nov-a.xlsx was imported by hand as October (its headings say November).
  const stored = { ...imported(2570, 1, "2570-2#a"), id: "manual-oct" };
  const repository = new MemoryRepository([stored, imported(2570, 2, "2570-2#old")]);
  const result = await syncSourceFolder(
    fakeSource({
      "Nov_70/nov-a.xlsx": "2570-2#a",
      "Nov_70/nov-b.xlsx": "2570-2#b",
    }),
    workbooks,
    repository,
  );
  assert.deepEqual(result.imported, []);
  assert.deepEqual(result.review, [
    {
      path: "Nov_70/nov-b.xlsx",
      reason: "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
    },
  ]);
  assert.deepEqual(repository.imports.map((r) => r.id), ["manual-oct", "old-2570-2"]);
  assert.deepEqual(repository.history, []);
});

test("a capped listing stops the sync without writing", async () => {
  const repository = new MemoryRepository([imported(2570, 2, "2570-2#old")]);
  const result = await syncSourceFolder(
    // 101 eligible workbooks, but only the first 100 could be listed; the
    // listed November file differs from the stored one.
    fakeSource({ "Nov_70/nov.xlsx": "2570-2#new" }, 101),
    workbooks,
    repository,
  );
  assert.deepEqual(result.imported, []);
  assert.deepEqual(result.review, []);
  assert.match(result.stopped ?? "", /101 ไฟล์/);
  assert.deepEqual(repository.imports.map((r) => r.id), ["old-2570-2"]);
  assert.deepEqual(repository.history, []);
});

test("an unreadable subfolder stops the sync without writing", async () => {
  const repository = new MemoryRepository([imported(2570, 2, "2570-2#old")]);
  const result = await syncSourceFolder(
    // Nov_70 could not be listed; it may hold a second November workbook.
    fakeSource({ "Dec_70/nov.xlsx": "2570-2#new" }, 1, {
      unreadableFolders: ["Nov_70"],
    }),
    workbooks,
    repository,
  );
  assert.deepEqual(result.imported, []);
  assert.deepEqual(result.review, []);
  assert.match(result.stopped ?? "", /Nov_70.*ตรวจรายการได้ไม่ครบ/);
  assert.deepEqual(repository.imports.map((r) => r.id), ["old-2570-2"]);
  assert.deepEqual(repository.history, []);
});

test("already-imported is decided from the bytes that are read, not the listing hash", async () => {
  // The listing saw other bytes, but the file now matches the active import:
  // nothing is written and no history is added.
  const unchanged = new MemoryRepository([imported(2570, 2, "2570-2#same")]);
  const settled = await syncSourceFolder(
    fakeSource({ "Nov_70/nov.xlsx": "2570-2#same" }, 1, {
      scanned: { "Nov_70/nov.xlsx": "2570-2#while-syncing" },
    }),
    workbooks,
    unchanged,
  );
  assert.deepEqual(settled.imported, []);
  assert.deepEqual(settled.review, []);
  assert.deepEqual(unchanged.imports.map((r) => r.id), ["old-2570-2"]);
  assert.deepEqual(unchanged.history, []);

  // The listing matched the active import, but the bytes read have changed:
  // the new content replaces the month and the old record goes to history.
  const changed = new MemoryRepository([imported(2570, 2, "2570-2#same")]);
  const updated = await syncSourceFolder(
    fakeSource({ "Nov_70/nov.xlsx": "2570-2#edited" }, 1, {
      scanned: { "Nov_70/nov.xlsx": "2570-2#same" },
    }),
    workbooks,
    changed,
  );
  assert.deepEqual(
    updated.imported.map(({ path, replaced }) => ({ path, replaced })),
    [{ path: "Nov_70/nov.xlsx", replaced: true }],
  );
  assert.equal(changed.imports[0].sourceHash, hash("2570-2#edited"));
  assert.deepEqual(changed.history.map((r) => r.id), ["old-2570-2"]);

  // A file whose read bytes match an import still counts for its heading
  // month, so a second file for that month is not written.
  const pair = new MemoryRepository([imported(2570, 2, "2570-2#same")]);
  const both = await syncSourceFolder(
    fakeSource(
      {
        "Nov_70/a.xlsx": "2570-2#same",
        "Nov_70/b.xlsx": "2570-2#other",
      },
      2,
      { scanned: { "Nov_70/a.xlsx": "2570-2#while-syncing" } },
    ),
    workbooks,
    pair,
  );
  assert.deepEqual(both.imported, []);
  assert.deepEqual(both.review, [
    {
      path: "Nov_70/b.xlsx",
      reason: "มีหลายไฟล์เป็นเดือนเดียวกัน กรุณาเลือกไฟล์ที่ถูกต้องที่หน้านำเข้า",
    },
  ]);
  assert.deepEqual(pair.history, []);
});
