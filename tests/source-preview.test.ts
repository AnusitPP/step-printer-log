import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, mkdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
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
import {
  openWithDefaultApp,
  type Spawn,
} from "../src/features/printer-dashboard/infrastructure/open-file";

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

test("numbers use simple formats and keep raw values for anything else", async () => {
  const w = new ExcelJS.Workbook();
  const sheet = w.addWorksheet("N");
  const cases: [number, string, string][] = [
    [12.34, "0.##", "12.34"],
    [12.3, "0.##", "12.3"],
    [5, "0.##", "5"],
    [12.345, "0.00", "12.35"],
    [1234.5, "#,##0", "1,235"],
    [0.256, "0.0%", "25.6%"],
    [1234.5, '"฿"#,##0.00', "1234.5"],
    [12.34, "0.0E+00", "12.34"],
    [7.25, "General", "7.25"],
  ];
  cases.forEach(([value, format], i) => {
    const cell = sheet.getCell(i + 1, 1);
    cell.value = value;
    cell.numFmt = format;
  });
  const grid = await readWorkbookGrid(
    Buffer.from(await w.xlsx.writeBuffer()),
    "numbers.xlsx",
  );
  assert.deepEqual(
    grid.sheets[0].rows.map((row) => row[0]),
    cases.map(([, , shown]) => shown),
  );
});

function stubSpawn(behaviour: "spawn" | "error" | "throw") {
  const calls: { command: string; args: string[]; options: object }[] = [];
  let unrefs = 0;
  const spawn: Spawn = (command, args, options) => {
    calls.push({ command, args, options });
    if (behaviour === "throw") throw new Error("EACCES");
    const listeners: Record<string, (arg?: unknown) => void> = {};
    queueMicrotask(() =>
      behaviour === "spawn"
        ? listeners.spawn?.()
        : listeners.error?.(new Error("ENOENT")),
    );
    return {
      once(event: string, listener: (arg?: never) => void) {
        listeners[event] = listener as (arg?: unknown) => void;
        return this;
      },
      unref() {
        unrefs += 1;
      },
    } as ReturnType<Spawn>;
  };
  return { spawn, calls, unrefs: () => unrefs };
}

test("the launcher reports success only after the process starts", async () => {
  const ok = stubSpawn("spawn");
  const target = String.raw`C:\src\Oct_70\a & b.xlsx`;
  await openWithDefaultApp(target, ok.spawn, "win32");
  assert.deepEqual(ok.calls, [
    {
      command: "explorer.exe",
      args: [target],
      options: { detached: true, stdio: "ignore", windowsHide: false },
    },
  ]);
  assert.equal(ok.unrefs(), 1);

  for (const behaviour of ["error", "throw"] as const) {
    const failing = stubSpawn(behaviour);
    await assert.rejects(
      openWithDefaultApp(String.raw`C:\x.xlsx`, failing.spawn, "win32"),
      (error: Error & { status?: number }) =>
        /เริ่มโปรแกรมเปิดไฟล์ไม่สำเร็จ/.test(error.message) && error.status === 500,
      behaviour,
    );
  }

  const linux = stubSpawn("spawn");
  await assert.rejects(
    openWithDefaultApp("/x.xlsx", linux.spawn, "linux"),
    (error: Error & { status?: number }) => error.status === 501,
  );
  assert.deepEqual(linux.calls, []);
});

test("open target is the canonical file inside the source root", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  const outside = await mkdtemp(join(tmpdir(), "iqi-outside-"));
  try {
    await mkdir(join(root, "Oct_70"));
    await writeFile(join(root, "Oct_70", "oct.xlsx"), "x");
    await writeFile(join(outside, "secret.xlsx"), "secret");
    const folder = new SourceFolder(root);
    assert.equal(
      await folder.openTarget("Oct_70/oct.xlsx"),
      await realpath(join(root, "Oct_70", "oct.xlsx")),
    );
    for (const path of ["../oct.xlsx", "Oct_70/missing.xlsx", String.raw`Oct_70\oct.xlsx`])
      await assert.rejects(folder.openTarget(path), /ไม่พบไฟล์/, path);

    // A junction (directory reparse point) to a folder outside the root.
    await symlink(outside, join(root, "Link_70"), "junction");
    await assert.rejects(folder.openTarget("Link_70/secret.xlsx"), /ไม่พบไฟล์/);

    // A file symbolic link, where the OS allows creating one.
    try {
      await symlink(join(outside, "secret.xlsx"), join(root, "Oct_70", "link.xlsx"), "file");
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EPERM") throw error;
    }
    await assert.rejects(folder.openTarget("Oct_70/link.xlsx"), /ไม่พบไฟล์/);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});
