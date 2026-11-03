import type { DashboardRepository } from "../../domain/repositories/dashboard-repository";
import { percentageChange } from "../../domain/calculations";
import { totalPages } from "@/shared/domain/print-usage";
import { summarizeExpense } from "@/features/expense/domain/calculations";

export async function getDashboard(
  repository: DashboardRepository,
  fiscalYear: number,
) {
  const [record, previous] = await Promise.all([
    repository.getByFiscalYear(fiscalYear),
    repository.getByFiscalYear(fiscalYear - 1),
  ]);
  if (!record) return null;
  const { summary } = record;
  const previousExpense =
    record.expenseComparison?.find(
      (item) => item.fiscalYear === fiscalYear - 1,
    ) ?? previous?.expense;
  const current = [
    summary.totalPages,
    summary.colorPages,
    summary.bwPages,
    record.expense?.reportedTotal ?? null,
  ];
  const prior = previous
    ? [
        previous.summary.totalPages,
        previous.summary.colorPages,
        previous.summary.bwPages,
        previousExpense?.reportedTotal ?? null,
      ]
    : null;
  const printerPages = record.printers.reduce(
    (sum, item) => sum + totalPages(item),
    0,
  );
  const categoryPages = record.categories.reduce(
    (sum, item) => sum + totalPages(item),
    0,
  );
  const printerCostTotal = record.printerCosts.reduce(
    (sum, item) => sum + item.colorCost + item.bwCost,
    0,
  );
  return {
    ...record,
    supplementaryAnalysis: record.supplementaryAnalysis
      ? {
          ...record.supplementaryAnalysis,
          derivedBudget:
            record.supplementaryAnalysis.spent +
            record.supplementaryAnalysis.remaining,
          spentShare:
            record.supplementaryAnalysis.spent +
              record.supplementaryAnalysis.remaining ===
            0
              ? 0
              : (record.supplementaryAnalysis.spent /
                  (record.supplementaryAnalysis.spent +
                    record.supplementaryAnalysis.remaining)) *
                100,
          previousProjectCostShare:
            record.supplementaryAnalysis.projectPrintCostCurrent === 0
              ? 0
              : (record.supplementaryAnalysis.projectPrintCostPrevious /
                  record.supplementaryAnalysis.projectPrintCostCurrent) *
                100,
          projectCostChange: percentageChange(
            record.supplementaryAnalysis.projectPrintCostCurrent,
            record.supplementaryAnalysis.projectPrintCostPrevious,
          ),
        }
      : null,
    reconciliation: {
      printerPages,
      categoryPages,
      printerCostTotal,
      printerPagesGap: printerPages - summary.totalPages,
      categoryPagesGap: categoryPages - summary.totalPages,
      printerCostGap:
        record.printerCosts.length && record.printCosts.internal !== null
          ? Math.round((printerCostTotal - record.printCosts.internal) * 100) /
            100
          : null,
    },
    kpis: current.map((value, index) => ({
      value,
      change:
        prior && value !== null && prior[index] !== null
          ? percentageChange(value, prior[index])
          : null,
    })),
    printers: record.printers.map((printer) => ({
      ...printer,
      totalPages: totalPages(printer),
    })),
    categories: record.categories.map((category) => ({
      ...category,
      totalPages: totalPages(category),
    })),
    expense: record.expense ? summarizeExpense(record.expense) : null,
    expenseComparison: [
      ...(record.expenseComparison ?? []),
      ...(record.expense ? [record.expense] : []),
    ]
      .sort((a, b) => a.fiscalYear - b.fiscalYear)
      .map(summarizeExpense),
    colorShare:
      summary.totalPages === 0
        ? 0
        : (summary.colorPages / summary.totalPages) * 100,
  };
}
export type DashboardViewModel = NonNullable<
  Awaited<ReturnType<typeof getDashboard>>
>;
