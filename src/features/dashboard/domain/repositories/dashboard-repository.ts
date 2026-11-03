import type { DashboardRecord } from "../entities/dashboard";
export interface DashboardRepository {
  getByFiscalYear(fiscalYear: number): Promise<DashboardRecord | null>;
}
