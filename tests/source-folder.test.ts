import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  folderPeriod,
  sourceFileStatus,
} from "../src/features/printer-dashboard/domain/source-file";
import { SourceFolder } from "../src/features/printer-dashboard/infrastructure/source-folder";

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
