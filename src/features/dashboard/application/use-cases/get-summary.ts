import type { DashboardRepository } from "../../domain/repositories/dashboard-repository";
import type { SummaryYearData } from "../dto/summary-year-data";
import { getDashboard } from "./get-dashboard";

export async function getSummary(
  repository: DashboardRepository,
): Promise<{ years: SummaryYearData[] } | null> {
  const records = await Promise.all(
    [2568, 2569].map((year) => getDashboard(repository, year)),
  );
  if (!records[0] || !records[1]) return null;
  const years = [records[0], records[1]];
  return {
    years: years.map((m) => {
      const fiscalYear = m.summary.fiscalYear;
      // Page 5 of FY2569 also reports FY2568 comparison context, not a primary record.
      const expenseSource = m.expense
        ? m
        : years.find((y) =>
            y.expenseComparison.some((e) => e.fiscalYear === fiscalYear),
          );
      const expenseContext =
        m.expense ??
        expenseSource?.expenseComparison.find(
          (e) => e.fiscalYear === fiscalYear,
        ) ??
        null;
      return {
        ...m,
        expenseContext,
        expenseSource: expenseSource
          ? `PDF หน้า 5 ชุดปี ${expenseSource.summary.fiscalYear}${m.expense ? "" : " (บริบทเปรียบเทียบ)"}`
          : "",
        budget: m.supplementaryAnalysis,
      };
    }),
  };
}
