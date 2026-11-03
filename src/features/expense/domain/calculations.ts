import type { Expense, ExpenseSummary } from "./expense";

export function summarizeExpense(expense: Expense): ExpenseSummary {
  const rentalCost = expense.rental.reduce((sum, item) => sum + item.amount, 0);
  const printCost = expense.employeePrintCost + expense.projectPrintCost;
  const calculatedCost = rentalCost + printCost;
  return {
    ...expense,
    rentalCost,
    printCost,
    totalCost: expense.reportedTotal,
    calculatedCost,
    difference:
      Math.round((calculatedCost - expense.reportedTotal) * 100) / 100,
  };
}
