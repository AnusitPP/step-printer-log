export interface BudgetAnalysis {
  sourceLabel: string;
  monthsCovered: number;
  spent: number;
  remaining: number;
  reportedMonthlyAllowance: number;
  projectPrintCostPrevious: number;
  projectPrintCostCurrent: number;
  projectsPrevious: number;
  projectsCurrent: number;
  epsonMachinesPrevious: number;
  epsonMachinesCurrent: number;
  epsonCurrentRental: number;
  epsonPreviousRental: number;
  epsonPreviousMonths: number;
  projectContext: string;
  actions: {
    title: string;
    description: string;
    sourceLabel: string;
    status: string;
  }[];
}
export interface BudgetAnalysisView extends BudgetAnalysis {
  derivedBudget: number;
  projectCostChange: number | null;
}
