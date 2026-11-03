import { monthlyImportRepository } from "@/config/monthly-repository";
import { ImportWorkspace } from "@/features/printer-dashboard/presentation/import-workspace";
import { currentFiscalPeriod } from "@/features/printer-dashboard/application/get-dashboard-selection";
export const dynamic = "force-dynamic";
export default async function ImportPage() {
  const imports = await monthlyImportRepository.list();
  return (
    <ImportWorkspace
      currentYear={currentFiscalPeriod().year}
      imports={imports.map(
        ({
          id,
          fiscalYear,
          fiscalMonth,
          sourceFile,
          importedAt,
          warnings,
        }) => ({
          id,
          fiscalYear,
          fiscalMonth,
          sourceFile,
          importedAt,
          warningCount: warnings.length,
        }),
      )}
    />
  );
}
