import assert from "node:assert/strict";
import test from "node:test";
import {
  conflictingPeriods,
  validateQueuedFile,
  detectFilenamePeriod,
} from "../src/features/printer-dashboard/presentation/import-queue";

test("mixed fiscal years/months are selected per filename with safe ambiguous fallback", () => {
  assert.deepEqual(detectFilenamePeriod("october epson-ricoh 70.xlsx"), {
    year: "2570",
    month: "1",
  });
  assert.deepEqual(detectFilenamePeriod("November_69.xlsx"), {
    year: "2569",
    month: "2",
  });
  assert.deepEqual(detectFilenamePeriod("ก.ย. 2568.xlsx"), {
    year: "2568",
    month: "12",
  });
  assert.deepEqual(detectFilenamePeriod("ตุลาคม ปีงบ2570.xlsx"), {
    year: "2570",
    month: "1",
  });
  assert.deepEqual(detectFilenamePeriod("ธันวาคม ๒๕๖๙.xlsx"), {
    year: "2569",
    month: "3",
  });
  assert.equal(detectFilenamePeriod("report.xlsx"), null);
  assert.equal(detectFilenamePeriod("October.xlsx"), null);
  assert.equal(detectFilenamePeriod("October 2026.xlsx"), null);
  assert.equal(detectFilenamePeriod("October November 70.xlsx"), null);
  assert.equal(detectFilenamePeriod("October 68 70.xlsx"), null);
  assert.equal(detectFilenamePeriod("01-70.xlsx"), null);
  assert.equal(
    conflictingPeriods([
      { id: "a", year: "", month: "", success: false },
      { id: "b", year: "", month: "", success: false },
    ]).size,
    0,
  );
});

test("batch upload flags both uncommitted files assigned to the same fiscal period", () => {
  const files = [
    { id: "a", year: "2570", month: "1", success: false },
    { id: "b", year: "2570", month: "1", success: false },
    { id: "c", year: "2570", month: "2", success: false },
  ];
  assert.deepEqual([...conflictingPeriods(files)].sort(), ["a", "b"]);
  assert.equal(conflictingPeriods(files.slice(1)).size, 0);
  assert.equal(
    conflictingPeriods([{ ...files[0], success: true }, files[1]]).size,
    0,
  );
  assert.equal(
    conflictingPeriods([{ ...files[0], validationError: "bad file" }, files[1]])
      .size,
    0,
  );
  assert.equal(
    conflictingPeriods([{ ...files[0], error: "preview failed" }, files[1]])
      .size,
    0,
  );
  assert.equal(
    conflictingPeriods([files[0], { ...files[1], year: "2569" }]).size,
    0,
  );
});
test("file queue keeps per-file format and size errors separate from valid Excel files", () => {
  assert.equal(validateQueuedFile({ name: "october.xlsx", size: 100 }), "");
  assert.equal(validateQueuedFile({ name: "OLD.XLSX", size: 100 }), "");
  assert.ok(validateQueuedFile({ name: "bad.xls", size: 100 }));
  assert.ok(
    validateQueuedFile({ name: "big.xlsx", size: 5 * 1024 * 1024 + 1 }),
  );
  assert.ok(validateQueuedFile({ name: "empty.xlsx", size: 0 }));
});
