import assert from "node:assert/strict";
import test from "node:test";
import { getSummary } from "../src/features/dashboard/application/use-cases/get-summary";
import { StaticDashboardRepository } from "../src/features/dashboard/infrastructure/repositories/static-dashboard-repository";
import { mapSummaryYear } from "../src/features/dashboard/presentation/mappers/summary-view-model";

test("summary presentation preserves per-year scales, rental values, ranking and null gaps", async () => {
  const result = await getSummary(new StaticDashboardRepository());
  assert.ok(result);
  const before = structuredClone(result);
  const [prior, current] = result.years.map(mapSummaryYear);
  assert.equal(prior.teams[0].teamCode, "AFP");
  assert.equal(current.teams.length, 0);
  assert.equal(current.monthly[4].colorPages, null);
  assert.equal(current.monthly[4].colorWidth, 0);
  assert.equal(current.monthly[4].bwPages, null);
  assert.equal(
    prior.expenseRows.find((r) => r.label === "เช่า EPSON")?.value,
    288000,
  );
  assert.equal(
    current.expenseRows.find((r) => r.label === "เช่า EPSON")?.value,
    334080,
  );
  for (const year of [prior, current]) {
    for (const row of [
      ...year.printers,
      ...year.categories,
      ...year.teams,
      ...year.expenseRows,
    ]) {
      assert.ok(row.width >= 0 && row.width <= 100);
    }
    assert.equal(Math.max(...year.printers.map((r) => r.width)), 100);
    for (const row of year.teams)
      assert.equal(row.fiscalYear, year.summary.fiscalYear);
  }
  assert.deepEqual(result, before);
});

test("summary presentation handles empty series and zero totals without inventing missing expenses", async () => {
  const result = await getSummary(new StaticDashboardRepository());
  assert.ok(result);
  const empty = mapSummaryYear({
    ...result.years[0],
    printers: [],
    categories: [],
    teams: [],
    monthly: [],
    externalMonthly: [],
    expenseContext: null,
  });
  for (const rows of [
    empty.printers,
    empty.categories,
    empty.teams,
    empty.monthly,
    empty.externalMonthly,
    empty.expenseRows,
  ])
    assert.deepEqual(rows, []);
  const zero = mapSummaryYear({
    ...result.years[0],
    printers: [
      { printerName: "TEST", colorPages: 0, bwPages: 0, totalPages: 0 },
    ],
    categories: [],
    teams: [],
    monthly: [],
    externalMonthly: [],
    expenseContext: null,
  });
  assert.equal(zero.printers[0].width, 0);
  assert.equal(zero.printers[0].colorShare, 0);
});
