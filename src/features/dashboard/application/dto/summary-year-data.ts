import type { DashboardViewModel } from "../use-cases/get-dashboard";
import type { ExpenseSummary } from "@/features/expense/domain/expense";

export type SummaryYearData = DashboardViewModel & {
  expenseContext: ExpenseSummary | null;
  expenseSource: string;
  budget: DashboardViewModel["supplementaryAnalysis"];
};
