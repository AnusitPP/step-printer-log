import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import ExcelJS from "exceljs";
import JSZip from "jszip";
import {
  summarizeImports,
  validatePeriod,
  usageCostSatang,
} from "../src/features/printer-dashboard/domain/monthly-import";

test("brand rates use integer satang, preserve zero and leave incomplete usage unknown", () => {
  assert.equal(
    usageCostSatang({ brand: "RICOH", bwPages: 100, colorPages: 10 }),
    10800,
  );
  assert.equal(
    usageCostSatang({ brand: "EPSON", bwPages: 100, colorPages: 10 }),
    5000,
  );
  assert.equal(
    usageCostSatang({ brand: "RICOH", bwPages: 0, colorPages: 0 }),
    0,
  );
  assert.equal(
    usageCostSatang({ brand: "EPSON", bwPages: null, colorPages: 10 }),
    null,
  );
});
import {
  parseMonthlyWorkbook,
  detectWorkbookPeriod,
} from "../src/features/printer-dashboard/infrastructure/parse-monthly-workbook";
import { LocalImportRepository } from "../src/features/printer-dashboard/infrastructure/local-import-repository";

async function workbook() {
  const w = new ExcelJS.Workbook();
  const usage = w.addWorksheet("EPSON");
  usage.addRow([
    "Team",
    "Print Color",
    "Print B&W",
    "Copy Color",
    "Copy B&W",
    "Total BW",
    "Cost",
    "Total Color",
    "Cost",
    "Total cost",
    "%usege",
    "จำนวนเงิน",
    "Code สำหรับหักค่าใช้จ่าย",
  ]);
  usage.addRow(["AFP", 2, 10, 1, 5, 15, 3.75, 3, 7.5, null, 1, 100, "70-AF"]);
  usage.addRow([null, null, null, null, null, 15, 3.75, 3, 7.5, 0, 1, 100]);
  const budget = w.addWorksheet("งบ ESPON");
  budget.addRow(["ประจำเดือนสิงหาคม 2569"]);
  budget.addRow([
    "ลำดับ",
    "ทีม",
    "รหัสโครงการ",
    "ชื่อโครงการ",
    "จำนวนเงิน",
    "หมายเหตุ",
  ]);
  budget.addRow([1, "IQI", "70-IQ", "เช่า", 50, "ค่าเช่าประจำเดือน"]);
  budget.addRow([2, "AFP", "70-AF", "ทดสอบ", 100, "ค่าส่วนเกิน"]);
  budget.addRow([3, "LINC", "70-LI", "ทดสอบ", " - ", "ค่าส่วนเกิน"]);
  budget.addRow([
    "รวม",
    null,
    null,
    null,
    { formula: "SUM(E3:E5)", result: 150 },
  ]);
  w.addWorksheet("RICOH").addRow(["User Counter Usage Report by User Code"]);
  const ricoh = w.addWorksheet("งบ Ricoh");
  ricoh.addRow([
    "ลำดับ",
    "ทีม",
    "รหัสโครงการ",
    "ชื่อโครงการ",
    "จำนวนเงินที่หัก",
    "หมายเหตุ",
  ]);
  ricoh.addRow([1, "AFP", "70-AF", "ทดสอบ", null, "ค่าส่วนเกิน"]);
  ricoh.addRow(["รวม", null, null, null, { formula: "SUM(E2:E2)", result: 0 }]);
  return Buffer.from(await w.xlsx.writeBuffer());
}

test("workbook titles determine calendar-to-fiscal period across sheets, never filename", async () => {
  const w = new ExcelJS.Workbook();
  const a = w.addWorksheet("งบ EPSON"),
    b = w.addWorksheet("งบ Ricoh");
  a.mergeCells("A1:E1");
  a.getCell("A1").value =
    "รายงานค่าใช้จ่าย Epson จำนวน 14 เครื่อง ประจำเดือนพฤษภาคม 2569";
  b.getCell("B2").value = "ประจำเดือนพฤษภาคม ๒๕๖๙";
  const detect = async () =>
    detectWorkbookPeriod(
      Buffer.from(await w.xlsx.writeBuffer()),
      "October 70.xlsx",
    );
  let result = await detect();
  assert.deepEqual(result.period, { year: "2569", month: "8" });
  assert.equal(result.evidence.length, 2);
  b.getCell("B2").value = "ประจำเดือนตุลาคม 2569";
  result = await detect();
  assert.equal(result.period, null);
  assert.equal(result.conflict, true);
  a.getCell("A1").value = "ประจำเดือนตุลาคม 2569";
  assert.deepEqual((await detect()).period, { year: "2570", month: "1" });
  a.getCell("A1").value = "ไม่มีช่วงข้อมูล";
  b.getCell("B2").value = "ไม่มีช่วงข้อมูล";
  assert.equal((await detect()).period, null);
});

test("deletion checks revision and period, preserves other months/history and permits reimport", async () => {
  const dir = await mkdtemp(join(tmpdir(), "iqi-delete-"));
  try {
    const repo = new LocalImportRepository(dir);
    const draft = await parseMonthlyWorkbook(
      await workbook(),
      "test.xlsx",
      2570,
      1,
    );
    const first = await repo.save(draft);
    const other = await repo.save({
      ...draft,
      fiscalMonth: 2,
      sourceHash: "other",
    });
    const replacement = await repo.save(draft, first.id);
    await assert.rejects(repo.delete(first.id, 2570, 1), /เปลี่ยนไปแล้ว/);
    await assert.rejects(repo.delete(replacement.id, 2570, 2), /เปลี่ยนไปแล้ว/);
    assert.equal((await repo.list()).length, 2);
    await repo.delete(replacement.id, 2570, 1);
    assert.deepEqual(
      (await new LocalImportRepository(dir).list()).map((r) => r.id),
      [other.id],
    );
    const store = JSON.parse(
      await readFile(join(dir, "monthly-imports.json"), "utf8"),
    );
    assert.deepEqual(
      store.history.map((r: { id: string }) => r.id),
      [first.id, replacement.id],
    );
    await assert.rejects(repo.delete(replacement.id, 2570, 1), /เปลี่ยนไปแล้ว/);
    assert.equal(summarizeImports(await repo.list(), 2570, 1, 1).pages, null);
    await repo.save(draft);
    assert.equal((await repo.list()).length, 2);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("comparison totals exclude skipped months and retain selected missing months as unknown", async () => {
  const draft = await parseMonthlyWorkbook(
    await workbook(),
    "test.xlsx",
    2570,
    1,
  );
  const imports = [1, 2, 3].map((month) => ({
    ...draft,
    id: String(month),
    importedAt: "now",
    fiscalMonth: month,
  }));
  const result = summarizeImports(imports, 2570, 1, 12, [12, 1, 3]);
  assert.deepEqual(
    result.months.map((row) => row.month),
    [1, 3, 12],
  );
  assert.equal(result.importedMonths, 2);
  assert.equal(result.pages, summarizeImports(imports, 2570, 1, 1).pages! * 2);
  assert.equal(
    result.expenseSatang,
    summarizeImports(imports, 2570, 1, 1).expenseSatang! * 2,
  );
  assert.equal(result.months[2].pages, null);
  assert.equal(
    result.selected.some((row) => row.fiscalMonth === 2),
    false,
  );
  assert.throws(() => summarizeImports(imports, 2570, 1, 12, []));
});

test("monthly parser keeps usage separate from expenses, blanks and stale source periods", async () => {
  const preview = await parseMonthlyWorkbook(
    await workbook(),
    "test.xlsx",
    2570,
    1,
  );
  assert.equal(preview.usage.length, 1);
  assert.equal(preview.usage[0].bwPages, 15);
  assert.equal(preview.usage[0].colorPages, 3);
  assert.equal(preview.expenses.filter((r) => r.brand === "EPSON").length, 3);
  assert.equal(
    preview.expenses.find((r) => r.team === "LINC")?.amountSatang,
    null,
  );
  assert.equal(
    preview.expenses.find((r) => r.brand === "RICOH")?.amountSatang,
    null,
  );
  assert.ok(preview.warnings.some((w) => w.includes("สิงหาคม")));
  const result = summarizeImports(
    [{ ...preview, id: "one", importedAt: "2026-11-02T00:00:00Z" }],
    2570,
    1,
    2,
  );
  assert.equal(result.pages, 18);
  assert.equal(result.expenseSatang, 15000);
  assert.equal(result.months[1].pages, null);
  assert.equal(result.months[1].expenseSatang, null);
  assert.equal(
    result.brands.find((r) => r.brand === "RICOH")?.expenseSatang,
    null,
  );
  assert.equal(summarizeImports([], 2569, 1, 12).pages, null);
  assert.equal(
    summarizeImports([{ ...preview, id: "one", importedAt: "now" }], 2570, 2, 2)
      .pages,
    null,
  );
});

test("monthly validation rejects invalid periods, non-XLSX and unexpected workbook formats", async () => {
  assert.throws(() => validatePeriod(2570, 0));
  assert.throws(() => validatePeriod(2570, 13));
  assert.throws(() => validatePeriod(2570.5, 1));
  await assert.rejects(
    parseMonthlyWorkbook(Buffer.from("bad"), "bad.xlsx", 2570, 1),
  );
  await assert.rejects(
    parseMonthlyWorkbook(await workbook(), "bad.xls", 2570, 1),
  );
  const w = new ExcelJS.Workbook();
  w.addWorksheet("Wrong").addRow(["other data"]);
  await assert.rejects(
    parseMonthlyWorkbook(
      Buffer.from(await w.xlsx.writeBuffer()),
      "wrong.xlsx",
      2570,
      1,
    ),
  );
});

test("workbooks with default-namespace drawings parse like Excel-saved ones and keep the original hash", async () => {
  const w = new ExcelJS.Workbook();
  await w.xlsx.load(
    (await workbook()) as unknown as Parameters<typeof w.xlsx.load>[0],
  );
  const logo = w.addImage({
    base64:
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    extension: "png",
  });
  w.getWorksheet("งบ ESPON")!.addImage(logo, "H1:I2");
  const zip = await JSZip.loadAsync(await w.xlsx.writeBuffer());
  const name = Object.keys(zip.files).find((n) =>
    /^xl\/drawings\/drawing\d+\.xml$/.test(n),
  )!;
  const xml = await zip.file(name)!.async("string");
  // Same shape as workbooks from non-Excel generators: no xdr: prefix.
  zip.file(
    name,
    xml.replace(/<(\/?)xdr:/g, "<$1").replace("xmlns:xdr=", "xmlns="),
  );
  const buffer = await zip.generateAsync({ type: "nodebuffer" });
  const raw = new ExcelJS.Workbook();
  await assert.rejects(
    raw.xlsx.load(buffer as unknown as Parameters<typeof raw.xlsx.load>[0]),
  );
  const preview = await parseMonthlyWorkbook(buffer, "drawing.xlsx", 2570, 1);
  const plain = await parseMonthlyWorkbook(
    await workbook(),
    "plain.xlsx",
    2570,
    1,
  );
  assert.deepEqual(preview.usage, plain.usage);
  assert.deepEqual(preview.expenses, plain.expenses);
  assert.equal(
    preview.sourceHash,
    createHash("sha256").update(buffer).digest("hex"),
  );
  const detected = await detectWorkbookPeriod(buffer, "drawing.xlsx");
  assert.ok(detected.period);
  assert.deepEqual(
    detected.period,
    (await detectWorkbookPeriod(await workbook(), "plain.xlsx")).period,
  );
});

test("local monthly imports persist, reject duplicates and replace only the matching revision", async () => {
  const dir = await mkdtemp(join(tmpdir(), "iqi-monthly-"));
  try {
    const repo = new LocalImportRepository(dir);
    const draft = await parseMonthlyWorkbook(
      await workbook(),
      "test.xlsx",
      2570,
      1,
    );
    const first = await repo.save(draft);
    assert.equal((await new LocalImportRepository(dir).list()).length, 1);
    await assert.rejects(repo.save(draft), /เดือนนี้/);
    await assert.rejects(repo.save(draft, "wrong-revision"), /เปลี่ยน/);
    const replaced = await repo.save(draft, first.id);
    assert.notEqual(replaced.id, first.id);
    await assert.rejects(repo.save(draft, first.id), /เปลี่ยน/);
    const second = { ...draft, fiscalMonth: 2, sourceHash: "second" };
    await Promise.all([
      repo.save(second),
      repo.save({ ...draft, fiscalMonth: 3, sourceHash: "third" }),
    ]);
    assert.equal((await repo.list()).length, 3);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("RICOH validates quantity columns and its own source dates", async () => {
  const w = new ExcelJS.Workbook();
  const s = w.addWorksheet("RICOH");
  s.getCell("A3").value = "From [2026-08-01] To [2026-08-31]";
  s.getCell("B5").value = "User Name";
  s.getCell("D5").value = "Copies";
  s.getCell("G5").value = "Prints";
  s.getCell("J5").value = "Total";
  for (const [cell, value] of Object.entries({
    D6: "BW",
    E6: "Color",
    G6: "BW",
    H6: "Color",
    J6: "B&W",
    K6: "Color",
  }))
    s.getCell(cell).value = value;
  for (const [cell, value] of Object.entries({
    D7: 1,
    E7: 1,
    G7: 3,
    H7: 1,
    J7: 4,
    K7: 2,
  }))
    s.getCell(cell).value = value;
  const draft = await parseMonthlyWorkbook(
    Buffer.from(await w.xlsx.writeBuffer()),
    "ricoh.xlsx",
    2570,
    1,
  );
  assert.equal(draft.usage[0].bwPages, 4);
  assert.equal(draft.usage[0].team, null);
  assert.ok(draft.warnings.some((warning) => warning.includes("2026-08-01")));
  s.getCell("J6").value = "Color";
  s.getCell("K6").value = "B&W";
  await assert.rejects(
    parseMonthlyWorkbook(
      Buffer.from(await w.xlsx.writeBuffer()),
      "ricoh.xlsx",
      2570,
      1,
    ),
    /หัวตาราง/,
  );
});

test("local repository recovers a stale lock after an interrupted server", async () => {
  const dir = await mkdtemp(join(tmpdir(), "iqi-stale-"));
  try {
    const { mkdir, utimes } = await import("node:fs/promises");
    const lock = join(dir, "monthly-imports.lock");
    await mkdir(lock);
    const stale = new Date(Date.now() - 60000);
    await utimes(lock, stale, stale);
    const repo = new LocalImportRepository(dir);
    await repo.save(
      await parseMonthlyWorkbook(await workbook(), "test.xlsx", 2570, 1),
    );
    assert.equal((await repo.list()).length, 1);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("explicit RICOH no-usage confirmation is zero pages, not zero expenses", async () => {
  const draft = await parseMonthlyWorkbook(
    await workbook(),
    "confirmed.xlsx",
    2570,
    1,
    { ricohNoUsageConfirmed: true },
  );
  const result = summarizeImports(
    [{ ...draft, id: "confirmed", importedAt: "now" }],
    2570,
    1,
    1,
  );
  const ricoh = result.brands.find((row) => row.brand === "RICOH")!;
  assert.equal(ricoh.pages, 0);
  assert.equal(ricoh.bwPages, 0);
  assert.equal(ricoh.colorPages, 0);
  assert.equal(ricoh.expenseSatang, null);
  assert.equal(ricoh.usageMonths, 1);
  assert.equal(ricoh.expenseMonths, 0);
  assert.equal(draft.ricohNoUsageConfirmed, true);
});

test("zero-usage confirmation cannot turn an unrelated workbook into a supported format", async () => {
  const w = new ExcelJS.Workbook();
  w.addWorksheet("Unrelated").addRow(["No printer columns"]);
  await assert.rejects(
    parseMonthlyWorkbook(
      Buffer.from(await w.xlsx.writeBuffer()),
      "wrong.xlsx",
      2570,
      1,
      { ricohNoUsageConfirmed: true },
    ),
  );
});

test("RICOH mismatched counters warn and retain source totals for usage and rates", async () => {
  const w = new ExcelJS.Workbook(),
    s = w.addWorksheet("RICOH");
  for (const [cell, value] of Object.entries({
    B5: "User Name",
    D5: "Copies",
    G5: "Prints",
    J5: "Total",
    D6: "BW",
    E6: "Color",
    G6: "BW",
    H6: "Color",
    J6: "B&W",
    K6: "Color",
    D7: 34,
    E7: 56,
    G7: 16,
    H7: 151,
    J7: 50,
    K7: 167,
  }))
    s.getCell(cell).value = value;
  const draft = await parseMonthlyWorkbook(
    Buffer.from(await w.xlsx.writeBuffer()),
    "ricoh.xlsx",
    2569,
    6,
  );
  assert.equal(draft.usage[0].colorPages, 167);
  assert.equal(draft.usage[0].copyColor, 56);
  assert.equal(draft.usage[0].printColor, 151);
  assert.equal(usageCostSatang(draft.usage[0]), 50760);
  assert.ok(
    draft.warnings.some(
      (w) =>
        w.includes("แถว 7 (สี)") &&
        w.includes("Total 167") &&
        w.includes("Print 151 + Copy 56"),
    ),
  );
});

test("RICOH cannot be confirmed zero while print counters are positive and totals blank or zero", async () => {
  for (const total of [null, 0]) {
    const w = new ExcelJS.Workbook(),
      s = w.addWorksheet("RICOH");
    for (const [cell, value] of Object.entries({
      B5: "User Name",
      D5: "Copies",
      G5: "Prints",
      J5: "Total",
      D6: "BW",
      E6: "Color",
      G6: "BW",
      H6: "Color",
      J6: "B&W",
      K6: "Color",
    }))
      s.getCell(cell).value = value;
    s.getCell("G7").value = 10;
    s.getCell("J7").value = total;
    s.getCell("K7").value = total;
    await assert.rejects(
      parseMonthlyWorkbook(
        Buffer.from(await w.xlsx.writeBuffer()),
        "ricoh.xlsx",
        2570,
        1,
        { ricohNoUsageConfirmed: true },
      ),
    );
  }
});
