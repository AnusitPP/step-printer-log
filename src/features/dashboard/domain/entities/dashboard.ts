import type {
  MonthlyUsage,
  ExternalMonthlyUsage,
} from "@/features/monthly-usage/domain/monthly-usage";
import type {
  PrinterUsage,
  PrinterPrintCost,
} from "@/features/printer-usage/domain/printer-usage";
import type { UsageCategory } from "@/features/usage-category/domain/usage-category";
import type { TeamUsage } from "@/features/team-usage/domain/team-usage";
import type { BudgetAnalysis } from "@/features/budget-analysis/domain/budget-analysis";
import type {
  Expense,
  PrintCostReport,
} from "@/features/expense/domain/expense";

export interface PrintUsageSummary {
  fiscalYear: number;
  colorPages: number;
  bwPages: number;
  totalPages: number;
}
export interface DashboardRecord {
  sourceLabel: string;
  summary: PrintUsageSummary;
  asOf: string;
  monthly: MonthlyUsage[];
  externalMonthly: ExternalMonthlyUsage[];
  externalMonthlyUnit: string | null;
  printCosts: PrintCostReport;
  printerCosts: PrinterPrintCost[];
  sectionSources: {
    monthly: string;
    printers: string;
    categories: string;
    teams: string;
  };
  printers: PrinterUsage[];
  categories: UsageCategory[];
  teams: TeamUsage[];
  expense: Expense | null;
  expenseComparison?: Expense[];
  notes: string[];
  supplementaryAnalysis?: BudgetAnalysis;
}
