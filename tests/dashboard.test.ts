import assert from "node:assert/strict";
import test from "node:test";
import { percentageChange } from "../src/features/dashboard/domain/calculations";
import { totalPages } from "../src/shared/domain/print-usage";
import { rankTeams } from "../src/features/team-usage/domain/calculations";
import { summarizeExpense } from "../src/features/expense/domain/calculations";
import { StaticDashboardRepository } from "../src/features/dashboard/infrastructure/repositories/static-dashboard-repository";
import { getDashboard } from "../src/features/dashboard/application/use-cases/get-dashboard";

test("page totals and percentage change preserve the sign and handle zero baseline", () => {
  assert.equal(totalPages({ colorPages: 125022, bwPages: 298998 }), 424020);
  assert.equal(percentageChange(10, 0), null);
  assert.equal(percentageChange(90, 100), -10);
});
test("team ranking uses the selected print type without mutating source", () => {
  const teams = [
    { teamCode: "A", fiscalYear: 2568, colorPages: 1, bwPages: 20 },
    { teamCode: "B", fiscalYear: 2568, colorPages: 10, bwPages: 2 },
  ];
  assert.equal(rankTeams(teams, "all")[0].teamCode, "A");
  assert.equal(rankTeams(teams, "color")[0].teamCode, "B");
  assert.equal(teams[0].teamCode, "A");
});
test("PDF gaps stay null and source totals are never silently reconciled", async () => {
  const repo = new StaticDashboardRepository();
  const model = await getDashboard(repo, 2569);
  assert.ok(model);
  assert.equal(model.summary.totalPages, 424020);
  assert.equal(model.monthly[0].bwPages, null);
  assert.equal(model.monthly[4].colorPages, null);
  assert.equal(model.teams.length, 0);
  assert.ok(model.expense);
  assert.equal(model.expense.totalCost, 803544);
  assert.equal(model.expense.calculatedCost, 841384);
  assert.equal(
    model.printers.reduce((n, p) => n + p.totalPages, 0),
    424056,
  );
  assert.ok(model.kpis.every((k) => k.change !== null));
  const prior = await getDashboard(repo, 2568);
  assert.equal(prior?.summary.totalPages, 567911);
  assert.equal(prior?.monthly.length, 0);
  assert.equal(prior?.teams.length, 9);
  assert.ok(prior?.kpis.every((k) => k.change === null));
  assert.equal(await getDashboard(repo, 2570), null);
});

test("year sections keep page 5 comparison out of the 2568 dataset", async () => {
  const repo = new StaticDashboardRepository();
  const current = await getDashboard(repo, 2569);
  const prior = await getDashboard(repo, 2568);
  assert.ok(current && prior);
  assert.equal(current.sourceLabel, "PDF หน้า 1–5");
  assert.equal(prior.sourceLabel, "PDF หน้า 6–9");
  assert.equal(prior.expense, null);
  assert.equal(prior.kpis[3].value, null);
  assert.deepEqual(prior.expenseComparison, []);
  assert.deepEqual(
    current.expenseComparison.map((item) => item.fiscalYear),
    [2568, 2569],
  );
});

test("external monthly values and print costs are represented without inventing units or total expenses", async () => {
  const repo = new StaticDashboardRepository();
  const prior = await getDashboard(repo, 2568);
  const current = await getDashboard(repo, 2569);
  assert.ok(prior && current);
  assert.deepEqual(
    prior.externalMonthly.map((item) => item.value),
    [13283, 12089, 4681, 7881, 9493, 11909, 10043, 11349],
  );
  assert.equal(prior.externalMonthly[0].period, "เดือน 1");
  assert.equal(prior.externalMonthlyUnit, null);
  assert.equal(prior.printCosts.internal, 446153.96);
  assert.equal(prior.printCosts.external, 262000);
  assert.equal(prior.expense, null);
  assert.deepEqual(current.externalMonthly, []);
  assert.equal(current.printCosts.internal, 387304.5);
  assert.equal(current.printCosts.external, null);
  assert.equal(current.printerCosts[0].bwCost, 51273);
  assert.equal(current.printerCosts[0].colorCost, 232035);
  assert.equal(current.reconciliation.printerCostTotal, 466864);
  assert.equal(current.reconciliation.printerCostGap, 79559.5);
  assert.equal(current.reconciliation.printerPagesGap, 36);
  assert.equal(current.reconciliation.categoryPagesGap, 0);
  assert.equal(prior.reconciliation.categoryPagesGap, -13570);
  assert.equal(prior.reconciliation.printerPagesGap, 154527);
});

test("repository results are isolated and data-source failures reach the route boundary", async () => {
  const repo = new StaticDashboardRepository();
  const first = await repo.getByFiscalYear(2568);
  assert.ok(first);
  first.externalMonthly[0].value = 0;
  const second = await repo.getByFiscalYear(2568);
  assert.equal(second?.externalMonthly[0].value, 13283);
  await assert.rejects(
    getDashboard(
      {
        getByFiscalYear: async () => {
          throw new Error("source unavailable");
        },
      },
      2569,
    ),
    /source unavailable/,
  );
});

test("supplementary 10-month analysis does not replace original expenses or fill unlabeled chart values", async () => {
  const repo = new StaticDashboardRepository();
  const current = await getDashboard(repo, 2569);
  const prior = await getDashboard(repo, 2568);
  assert.ok(current?.supplementaryAnalysis);
  assert.equal(current.supplementaryAnalysis.monthsCovered, 10);
  assert.equal(current.supplementaryAnalysis.spent, 746423);
  assert.equal(current.supplementaryAnalysis.remaining, 183577);
  assert.equal(current.supplementaryAnalysis.derivedBudget, 930000);
  assert.equal(current.supplementaryAnalysis.reportedMonthlyAllowance, 91000);
  assert.equal(current.supplementaryAnalysis.epsonCurrentRental, 278400);
  assert.equal(current.expense?.reportedTotal, 803544);
  assert.equal(current.monthly[4].colorPages, null);
  assert.equal(current.teams.length, 0);
  assert.equal(prior?.supplementaryAnalysis, null);
});

test("team ties use teamCode and expense reconciliation keeps two-decimal rounding", () => {
  const teams = [
    { teamCode: "B", fiscalYear: 2568, colorPages: 5, bwPages: 10 },
    { teamCode: "A", fiscalYear: 2568, colorPages: 5, bwPages: 10 },
  ];
  for (const kind of ["all", "color", "bw"] as const) {
    assert.deepEqual(
      rankTeams(teams, kind).map((team) => team.teamCode),
      ["A", "B"],
    );
  }
  assert.deepEqual(
    teams.map((team) => team.teamCode),
    ["B", "A"],
  );
  const expense = {
    fiscalYear: 2568,
    reportedTotal: 10.01,
    rental: [{ printerName: "TEST", machines: 1, amount: 5 }],
    employeePrintCost: 2.5,
    projectPrintCost: 2.505,
    employeeCount: 1,
  };
  assert.equal(summarizeExpense(expense).difference, -0.01);
  assert.equal(summarizeExpense(expense).totalCost, expense.reportedTotal);
});
