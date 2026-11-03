export interface RentalExpense {
  printerName: string;
  machines: number;
  amount: number;
}

export interface PrintCostReport {
  internal: number | null;
  external: number | null;
  sourceLabel: string;
}
export interface Expense {
  fiscalYear: number;
  reportedTotal: number;
  rental: RentalExpense[];
  employeePrintCost: number;
  projectPrintCost: number;
  employeeCount: number;
}
export interface ExpenseSummary extends Expense {
  rentalCost: number;
  printCost: number;
  totalCost: number;
  calculatedCost: number;
  difference: number;
}
