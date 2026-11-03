import { currentFiscalPeriod } from "./get-dashboard-selection";
import {
  summarizeImports,
  type MonthlyImportRepository,
} from "../domain/monthly-import";
export async function getMonthlyDashboard(
  repository: MonthlyImportRepository,
  year: number,
  from: number,
  to: number,
  months?: number[],
) {
  const imports = await repository.list();
  return {
    ...summarizeImports(imports, year, from, to, months),
    years: [
      ...new Set([
        2568,
        2569,
        currentFiscalPeriod().year,
        year,
        ...imports.map((r) => r.fiscalYear),
      ]),
    ].sort((a, b) => b - a),
  };
}
