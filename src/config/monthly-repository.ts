import { join } from "node:path";
import { LocalImportRepository } from "@/features/printer-dashboard/infrastructure/local-import-repository";
import type { MonthlyImportRepository } from "@/features/printer-dashboard/domain/monthly-import";
export const monthlyImportRepository: MonthlyImportRepository =
  new LocalImportRepository(
    process.env.IQI_MONTHLY_DATA_DIR ?? join(process.cwd(), ".data"),
  );
