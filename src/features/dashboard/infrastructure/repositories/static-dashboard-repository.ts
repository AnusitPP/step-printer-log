import type { DashboardRepository } from "../../domain/repositories/dashboard-repository";
import { pdfData } from "../data/pdf-data";
export class StaticDashboardRepository implements DashboardRepository {
  async getByFiscalYear(fiscalYear: number) {
    const record = pdfData[fiscalYear];
    return record ? structuredClone(record) : null;
  }
}
