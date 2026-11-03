import assert from "node:assert/strict";
import test from "node:test";
import {
  getDashboardSelection,
  latestImportedPeriod,
} from "../src/features/printer-dashboard/application/get-dashboard-selection";

test("latest import follows fiscal period rather than upload order, with no fabricated empty period", () => {
  assert.equal(latestImportedPeriod([]), null);
  assert.deepEqual(
    latestImportedPeriod([
      { fiscalYear: 2570, fiscalMonth: 2 },
      { fiscalYear: 2569, fiscalMonth: 12 },
      { fiscalYear: 2570, fiscalMonth: 1 },
    ]),
    { fiscalYear: 2570, fiscalMonth: 2 },
  );
  assert.deepEqual(
    latestImportedPeriod([
      { fiscalYear: 2569, fiscalMonth: 12 },
      { fiscalYear: 2570, fiscalMonth: 1 },
    ]),
    { fiscalYear: 2570, fiscalMonth: 1 },
  );
});

test("comparison supports non-adjacent months, normalizes duplicates and rejects invalid input", () => {
  assert.deepEqual(
    getDashboardSelection({
      source: "monthly",
      year: "2570",
      mode: "compare",
      months: "12,1,3,1",
    }),
    {
      source: "monthly",
      year: 2570,
      from: 1,
      to: 12,
      mode: "compare",
      months: [1, 3, 12],
    },
  );
  for (const months of ["", "0", "13", "1,,3", "1.5", "1,x"])
    assert.throws(() =>
      getDashboardSelection({ source: "monthly", mode: "compare", months }),
    );
  assert.throws(() =>
    getDashboardSelection({
      source: "monthly",
      mode: "compare",
      months: ["1", "3"],
    }),
  );
  assert.throws(() =>
    getDashboardSelection({ source: "monthly", months: "1,3" }),
  );
});

test("plain dashboard defaults to current Bangkok fiscal year/month, never historical PDF", () => {
  assert.deepEqual(
    getDashboardSelection({}, new Date("2026-11-02T00:00:00Z")),
    { source: "monthly", year: 2570, from: 1, to: 2, mode: "year" },
  );
  assert.deepEqual(
    getDashboardSelection({}, new Date("2027-10-01T00:00:00Z")),
    { source: "monthly", year: 2571, from: 1, to: 1, mode: "year" },
  );
});
test("current fiscal period respects the Bangkok October boundary", () => {
  assert.deepEqual(
    getDashboardSelection({}, new Date("2026-09-30T16:59:59Z")),
    { source: "monthly", year: 2569, from: 1, to: 12, mode: "year" },
  );
  assert.deepEqual(
    getDashboardSelection({}, new Date("2026-09-30T17:00:00Z")),
    { source: "monthly", year: 2570, from: 1, to: 1, mode: "year" },
  );
});
test("explicit PDF and old bookmarked fiscal years still select historical data", () => {
  assert.deepEqual(getDashboardSelection({ source: "pdf", year: "2568" }), {
    source: "pdf",
    year: 2568,
  });
  assert.deepEqual(getDashboardSelection({ year: "2569" }), {
    source: "pdf",
    year: 2569,
  });
  assert.equal(
    getDashboardSelection({ source: "monthly", year: "2568" }).source,
    "monthly",
  );
});
test("explicit monthly range is preserved and invalid ranges are rejected", () => {
  assert.deepEqual(
    getDashboardSelection({
      source: "monthly",
      year: "2570",
      mode: "range",
      from: "2",
      to: "4",
    }),
    { source: "monthly", year: 2570, from: 2, to: 4, mode: "range" },
  );
  assert.throws(() =>
    getDashboardSelection({ source: "monthly", year: "bad" }),
  );
  assert.throws(() =>
    getDashboardSelection({
      source: "monthly",
      mode: "range",
      from: "5",
      to: "2",
    }),
  );
});
