import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import ExcelJS from "exceljs";
import {
  columnLabel,
  mergeLayout,
} from "../src/features/printer-dashboard/domain/workbook-grid";
import { readWorkbookGrid } from "../src/features/printer-dashboard/infrastructure/parse-monthly-workbook";
import { SourceFolder } from "../src/features/printer-dashboard/infrastructure/source-folder";
import { readSourcePath } from "../src/features/printer-dashboard/infrastructure/request-body";

test("column labels follow Excel", () => {
  assert.deepEqual(
    [1, 2, 26, 27, 52, 53, 702, 703].map(columnLabel),
    ["A", "B", "Z", "AA", "AZ", "BA", "ZZ", "AAA"],
  );
});

test("merge layout gives spans to the top-left cell and hides the rest", () => {
  const layout = mergeLayout(["A1:C1", "B3:B6", "bad"], 4);
  assert.deepEqual(layout.get("1:1"), { rowSpan: 1, colSpan: 3 });
  assert.equal(layout.get("1:2"), "covered");
  assert.equal(layout.get("1:3"), "covered");
  // Clipped to the visible rows.
  assert.deepEqual(layout.get("3:2"), { rowSpan: 2, colSpan: 1 });
  assert.equal(layout.get("4:2"), "covered");
  assert.equal(layout.get("5:2"), undefined);
  assert.equal(layout.get("2:1"), undefined);
});

test("workbook grid shows every sheet as Excel displays it", async () => {
  const w = new ExcelJS.Workbook();
  const epson = w.addWorksheet("EPSON");
  epson.mergeCells("A1:C1");
  epson.getCell("A1").value = "รายงาน EPSON";
  epson.getCell("A2").value = "ทีม";
  epson.getCell("B2").value = 1234.5;
  epson.getCell("B2").numFmt = "#,##0.00";
  epson.getCell("C2").value = { formula: "B2*2", result: 2469 };
  epson.getCell("D2").value = { formula: "1/0", result: { error: "#DIV/0!" } };
  epson.getCell("A3").value = new Date(Date.UTC(2026, 9, 1));
  epson.getCell("B3").value = {
    richText: [{ text: "สี" }, { text: "ขาวดำ" }],
  };
  for (let row = 4; row <= 8; row++) epson.getCell(row, 1).value = row;
  w.addWorksheet("RICOH").getCell("A1").value = "ว่าง";

  const grid = await readWorkbookGrid(
    Buffer.from(await w.xlsx.writeBuffer()),
    "preview.xlsx",
    5,
  );
  assert.deepEqual(
    grid.sheets.map((sheet) => sheet.name),
    ["EPSON", "RICOH"],
  );
  const [sheet] = grid.sheets;
  assert.equal(sheet.rowCount, 8);
  assert.equal(sheet.columnCount, 4);
  assert.equal(sheet.rows.length, 5);
  assert.deepEqual(sheet.merges, ["A1:C1"]);
  assert.deepEqual(sheet.rows[0], ["รายงาน EPSON", "รายงาน EPSON", "รายงาน EPSON", ""]);
  assert.deepEqual(sheet.rows[1], ["ทีม", "1,234.50", "2469", "#DIV/0!"]);
  assert.deepEqual(sheet.rows[2], ["2026-10-01", "สีขาวดำ", "", ""]);
  await assert.rejects(
    readWorkbookGrid(Buffer.from("x"), "notes.txt"),
    /เฉพาะไฟล์ .xlsx/,
  );
});

test("resolve applies the read rules and returns the absolute path", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await mkdir(join(root, "Oct_70"));
    await writeFile(join(root, "Oct_70", "oct.xlsx"), "x");
    const folder = new SourceFolder(root);
    assert.deepEqual(await folder.resolve("Oct_70/oct.xlsx"), {
      name: "oct.xlsx",
      absolute: join(root, "Oct_70", "oct.xlsx"),
      size: 1,
    });
    for (const path of ["../oct.xlsx", "Oct_70/missing.xlsx", "Oct_70"])
      await assert.rejects(folder.resolve(path), /ไม่พบไฟล์/, path);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("source path bodies are validated", async () => {
  const post = (body: string) =>
    new Request("http://localhost/", { method: "POST", body });
  assert.equal(await readSourcePath(post('{"path":"a.xlsx"}')), "a.xlsx");
  for (const body of ["{", "{}", '{"path":3}', '{"path":""}', "x".repeat(5000)])
    await assert.rejects(readSourcePath(post(body)), /ข้อมูลคำขอไม่ถูกต้อง/);
});
