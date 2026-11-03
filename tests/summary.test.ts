import assert from "node:assert/strict";
import test from "node:test";
import { getSummary } from "../src/features/dashboard/application/use-cases/get-summary";
import { StaticDashboardRepository } from "../src/features/dashboard/infrastructure/repositories/static-dashboard-repository";

test("yearly summaries keep usage, teams, budget and expenses within their fiscal year", async () => {
  const result = await getSummary(new StaticDashboardRepository());
  assert.ok(result);
  const [prior, current] = result.years;
  assert.deepEqual(
    result.years.map((y) => y.summary.fiscalYear),
    [2568, 2569],
  );
  assert.equal(prior.summary.totalPages, 567911);
  assert.equal(current.summary.totalPages, 424020);
  assert.equal(prior.expense, null);
  assert.equal(prior.monthly.length, 0);
  assert.equal(prior.externalMonthly.length, 8);
  assert.equal(prior.externalMonthlyUnit, null);
  assert.equal(current.monthly.length, 11);
  assert.equal(current.monthly[4].colorPages, null);
  assert.equal(current.monthly[4].bwPages, null);
  assert.equal(prior.teams.length, 9);
  assert.equal(prior.teams[0].teamCode, "AFP");
  assert.equal(current.teams.length, 0);
  assert.equal(prior.budget, null);
  assert.equal(current.budget?.spent, 746423);
  assert.equal(prior.expenseContext?.fiscalYear, 2568);
  assert.equal(prior.expenseContext?.reportedTotal, 938204);
  assert.match(prior.expenseSource, /2569.*เปรียบเทียบ/);
  assert.equal(current.expenseContext?.fiscalYear, 2569);
  assert.equal(current.expenseContext?.difference, 37840);
  assert.equal(current.expense?.reportedTotal, 803544);
});

test("yearly summaries do not invent missing expenses or supplementary data", async () => {
  const repository = new StaticDashboardRepository();
  const result = await getSummary({
    getByFiscalYear: async (year) => {
      const record = await repository.getByFiscalYear(year);
      return record
        ? {
            ...record,
            expense: null,
            expenseComparison: [],
            supplementaryAnalysis: undefined,
          }
        : null;
    },
  });
  assert.ok(result);
  for (const year of result.years) {
    assert.equal(year.expenseContext, null);
    assert.equal(year.budget, null);
  }
});

test("summary returns null when source years are unavailable", async () => {
  assert.equal(await getSummary({ getByFiscalYear: async () => null }), null);
});

test("summary still requires both source years even when only one is requested by the route", async () => {
  const repository = new StaticDashboardRepository();
  for (const missingYear of [2568, 2569]) {
    assert.equal(
      await getSummary({
        getByFiscalYear: (year) =>
          year === missingYear
            ? Promise.resolve(null)
            : repository.getByFiscalYear(year),
      }),
      null,
    );
  }
});
