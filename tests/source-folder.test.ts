import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  blockingNotes,
  folderPeriod,
  planSourceAdd,
  sourceFileStatus,
} from "../src/features/printer-dashboard/domain/source-file";
import { SourceFolder } from "../src/features/printer-dashboard/infrastructure/source-folder";
import { readLimitedText } from "../src/features/printer-dashboard/infrastructure/request-body";

test("folder names map Mon_YY to the Buddhist fiscal period", () => {
  assert.deepEqual(folderPeriod("Oct_70"), { fiscalYear: 2570, fiscalMonth: 1 });
  assert.deepEqual(folderPeriod("sep_70"), { fiscalYear: 2570, fiscalMonth: 12 });
  assert.deepEqual(folderPeriod("Jan_71"), { fiscalYear: 2571, fiscalMonth: 4 });
  assert.equal(folderPeriod("October_70"), null);
  assert.equal(folderPeriod("Xyz_70"), null);
  assert.equal(folderPeriod(""), null);
});

test("status prefers identical content, then the folder's period", () => {
  const imports = [
    { fiscalYear: 2570, fiscalMonth: 1, sourceHash: "aaa" },
    { fiscalYear: 2569, fiscalMonth: 6, sourceHash: "bbb" },
  ];
  // Same bytes count as imported even when the folder name disagrees.
  assert.deepEqual(sourceFileStatus({ folder: "Nov_70", sha256: "bbb" }, imports), {
    kind: "imported",
    fiscalYear: 2569,
    fiscalMonth: 6,
  });
  assert.deepEqual(sourceFileStatus({ folder: "Oct_70", sha256: "ccc" }, imports), {
    kind: "changed",
    fiscalYear: 2570,
    fiscalMonth: 1,
  });
  assert.deepEqual(sourceFileStatus({ folder: "Nov_70", sha256: "ccc" }, imports), {
    kind: "new",
    fiscalYear: 2570,
    fiscalMonth: 2,
  });
  assert.deepEqual(sourceFileStatus({ folder: "misc", sha256: null }, imports), {
    kind: "unknown",
  });
});

test("source folder lists only workbooks one level deep and reads only listed files", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  const outside = await mkdtemp(join(tmpdir(), "iqi-outside-"));
  try {
    await mkdir(join(root, "Oct_70"));
    await mkdir(join(root, "Nov_70", "archive"), { recursive: true });
    await writeFile(join(root, "Oct_70", "october.xlsx"), "oct");
    await writeFile(join(root, "Oct_70", "~$october.xlsx"), "lock");
    await writeFile(join(root, "Oct_70", "notes.txt"), "txt");
    await writeFile(join(root, "Nov_70", "archive", "old.xlsx"), "deep");
    await writeFile(join(root, "root.xlsx"), "root");
    await writeFile(join(outside, "secret.xlsx"), "secret");

    const folder = new SourceFolder(root);
    const files = await folder.list();
    assert.deepEqual(
      files.map((file) => file.path),
      ["root.xlsx", "Oct_70/october.xlsx"],
    );
    const october = files.find((file) => file.path === "Oct_70/october.xlsx")!;
    assert.equal(october.folder, "Oct_70");
    assert.equal(october.size, 3);
    assert.equal(
      october.sha256,
      createHash("sha256").update("oct").digest("hex"),
    );

    assert.equal(
      (await folder.read("Oct_70/october.xlsx")).bytes.toString(),
      "oct",
    );
    for (const path of [
      "Nov_70/archive/old.xlsx",
      "Oct_70/notes.txt",
      "../" + outside.split(/[\\/]/).pop() + "/secret.xlsx",
      join(outside, "secret.xlsx"),
      "Oct_70\\october.xlsx",
    ])
      await assert.rejects(folder.read(path), path);
  } finally {
    await rm(root, { recursive: true, force: true });
    await rm(outside, { recursive: true, force: true });
  }
});

test("unconfigured or missing source folders fail safely", async () => {
  const none = new SourceFolder(null);
  assert.equal(none.configured, false);
  assert.deepEqual(await none.list(), []);
  await assert.rejects(
    new SourceFolder(join(tmpdir(), "iqi-missing-" + Date.now())).list(),
    /IQI_SOURCE_DIR/,
  );
});

test("bulk add only takes files that fit in the remaining queue", () => {
  const pending = ["a", "b", "c"];
  assert.deepEqual(planSourceAdd(pending, 5), { selected: ["a", "b", "c"], skipped: [] });
  assert.deepEqual(planSourceAdd(pending, 2), { selected: ["a", "b"], skipped: ["c"] });
  assert.deepEqual(planSourceAdd(pending, 0), { selected: [], skipped: pending });
  assert.deepEqual(planSourceAdd(pending, -3), { selected: [], skipped: pending });
});

test("read checks the requested file only and caps its size", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await mkdir(join(root, "Oct_70"));
    await writeFile(join(root, "Oct_70", "small.xlsx"), "1234");
    await writeFile(join(root, "Oct_70", "big.xlsx"), "123456789");
    await mkdir(join(root, "Oct_70", "dir.xlsx"));
    const folder = new SourceFolder(root, 5);

    // Oversized files elsewhere in the folder do not affect this read.
    assert.equal((await folder.read("Oct_70/small.xlsx")).bytes.toString(), "1234");
    await assert.rejects(folder.read("Oct_70/big.xlsx"), /5 MB/);
    for (const path of [
      "Oct_70/dir.xlsx",
      "Oct_70/missing.xlsx",
      "Oct_70//small.xlsx",
      "./Oct_70/small.xlsx",
      "Oct_70/./small.xlsx",
      "C:/Oct_70/small.xlsx",
      "Oct_70/~$small.xlsx",
      "",
    ])
      await assert.rejects(folder.read(path), /ไม่พบไฟล์/, path);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("list reports per-file problems without hiding other files", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await writeFile(join(root, "ok.xlsx"), "ok");
    await writeFile(join(root, "large.xlsx"), "123456789");
    const files = await new SourceFolder(root, 5).list();
    const byPath = Object.fromEntries(files.map((file) => [file.path, file]));
    assert.equal(byPath["ok.xlsx"].error, null);
    assert.equal(byPath["large.xlsx"].error, "ไฟล์ใหญ่เกิน 5 MB");
    assert.equal(byPath["large.xlsx"].sha256, null);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("request bodies are rejected once they exceed the byte limit", async () => {
  const post = (body: BodyInit) =>
    new Request("http://localhost/api/printer/source", { method: "POST", body });
  assert.equal(await readLimitedText(post('{"path":"a.xlsx"}'), 4096), '{"path":"a.xlsx"}');
  await assert.rejects(readLimitedText(post("x".repeat(4097)), 4096), /too large/);
  // A streamed body has no content-length, so the limit applies while reading.
  let pulls = 0;
  const stream = new ReadableStream<Uint8Array>({
    pull(controller) {
      pulls += 1;
      controller.enqueue(new Uint8Array(1024));
      if (pulls > 100) controller.close();
    },
  });
  await assert.rejects(
    readLimitedText(
      new Request("http://localhost/", { method: "POST", body: stream, duplex: "half" } as RequestInit),
      4096,
    ),
    /too large/,
  );
  assert.ok(pulls < 10, `stopped after ${pulls} chunks`);
});

test("only usage-sheet period and missing-usage notes block an automatic import", () => {
  const blocking = [
    "RICOH: ช่วงวันที่ From [2026-08-01] To [2026-08-31] ต่างจากเดือนที่เลือก กรุณายืนยันช่วงข้อมูล",
    "RICOH: ยังไม่มีข้อมูลปริมาณพิมพ์ ไม่แทนด้วยศูนย์",
    "EPSON: ยังไม่มีข้อมูลปริมาณพิมพ์ ไม่แทนด้วยศูนย์",
  ];
  const informational = [
    "งบ Ricoh: หัวตารางระบุ ตุลาคม 2569 ต่างจากช่วงที่เลือก กรุณายืนยันช่วงข้อมูล",
    "ไม่พบชีตงบ RICOH",
    "EPSON: 1 รายการค่าใช้จ่ายว่างหรือเป็นขีด เก็บเป็นยังไม่มีข้อมูล",
    "RICOH เป็นข้อมูลรายผู้ใช้ ยังไม่จับคู่เป็นทีม และไม่นำชื่อบุคคลมาแสดงเป็นชื่อทีม",
    "RICOH แถว 7 (A): Total 10 ไม่ตรงกับ Print 4 + Copy 5 · ใช้ยอด Total ตามไฟล์ 10 แผ่น โดยไม่แก้ต้นฉบับ",
    "EPSON: ยอดจัดสรรใบแจ้งหนี้ต่างจากรายการค่าส่วนเกินที่ปัดเศษแล้ว 0.01 บาท คงยอดทั้งสองตามต้นฉบับ",
    "ค่าใช้จ่ายตามชีตงบแยกจากต้นทุนคำนวณจำนวนแผ่น และคงชื่อทีมตามต้นฉบับ ไม่รวมชื่อที่ต่างกันอัตโนมัติ",
  ];
  assert.deepEqual(blockingNotes([...informational, ...blocking]), blocking);
  assert.deepEqual(blockingNotes(informational), []);
});

test("listing many small workbooks and one oversized file keeps each result", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await mkdir(join(root, "Oct_70"));
    for (let i = 0; i < 30; i++)
      await writeFile(
        join(root, "Oct_70", `small-${String(i).padStart(2, "0")}.xlsx`),
        `small ${i}`,
      );
    // Larger than one 64 KiB read chunk and larger than the cap.
    await writeFile(join(root, "Oct_70", "zz-big.xlsx"), Buffer.alloc(200_000, 1));
    const folder = new SourceFolder(root, 100_000);
    const files = await folder.list();
    assert.equal(files.length, 31);
    assert.deepEqual(
      files.slice(0, 30).map((file) => file.sha256),
      Array.from({ length: 30 }, (_, i) =>
        createHash("sha256").update(`small ${i}`).digest("hex"),
      ),
    );
    const big = files[30];
    assert.equal(big.path, "Oct_70/zz-big.xlsx");
    assert.equal(big.sha256, null);
    assert.equal(big.error, "ไฟล์ใหญ่เกิน 5 MB");
    // A file that fits only across several chunks is read completely.
    await writeFile(join(root, "Oct_70", "multi.xlsx"), Buffer.alloc(90_000, 2));
    assert.equal((await folder.read("Oct_70/multi.xlsx")).bytes.length, 90_000);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("scan reports the full workbook count when the listing is capped", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await mkdir(join(root, "Oct_70"));
    for (let i = 0; i < 101; i++)
      await writeFile(join(root, "Oct_70", `f-${String(i).padStart(3, "0")}.xlsx`), `${i}`);
    const { files, total } = await new SourceFolder(root).scan();
    assert.equal(files.length, 100);
    assert.equal(total, 101);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("scan reports subfolders it could not list and keeps the rest for the UI", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await mkdir(join(root, "Oct_70"));
    await mkdir(join(root, "Nov_70"));
    await writeFile(join(root, "Oct_70", "oct.xlsx"), "oct");
    await writeFile(join(root, "Nov_70", "nov.xlsx"), "nov");
    class FailingFolder extends SourceFolder {
      protected override readFolder(path: string) {
        if (path.endsWith("Nov_70")) return Promise.reject(new Error("EACCES"));
        return super.readFolder(path);
      }
    }
    const folder = new FailingFolder(root);
    const { files, total, unreadableFolders } = await folder.scan();
    assert.deepEqual(files.map((file) => file.path), ["Oct_70/oct.xlsx"]);
    assert.equal(total, 1);
    assert.deepEqual(unreadableFolders, ["Nov_70"]);
    // The manual import page still lists what could be read.
    assert.deepEqual((await folder.list()).map((file) => file.path), ["Oct_70/oct.xlsx"]);
    assert.deepEqual((await new SourceFolder(root).scan()).unreadableFolders, []);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("read returns the hash of the bytes it read", async () => {
  const root = await mkdtemp(join(tmpdir(), "iqi-source-"));
  try {
    await writeFile(join(root, "a.xlsx"), "abc");
    const { bytes, sha256 } = await new SourceFolder(root).read("a.xlsx");
    assert.equal(sha256, createHash("sha256").update(bytes).digest("hex"));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
