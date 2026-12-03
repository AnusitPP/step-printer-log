import { basename } from "node:path";
import { monthlyImportRepository } from "@/config/monthly-repository";
import { sourceFolder } from "@/config/source-folder";
import { ImportWorkspace } from "@/features/printer-dashboard/presentation/import-workspace";
import { currentFiscalPeriod } from "@/features/printer-dashboard/application/get-dashboard-selection";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { sourceFileStatus } from "@/features/printer-dashboard/domain/source-file";
export const dynamic = "force-dynamic";
async function loadSource(
  imports: Awaited<ReturnType<typeof monthlyImportRepository.list>>,
) {
  if (!sourceFolder.configured) return null;
  const folderName = basename(process.env.IQI_SOURCE_DIR!.trim());
  try {
    const files = await sourceFolder.list();
    return {
      folderName,
      error: "",
      files: files.map((file) => ({
        ...file,
        status: sourceFileStatus(file, imports),
      })),
    };
  } catch (error) {
    return {
      folderName,
      files: [],
      error:
        error instanceof ImportError
          ? error.message
          : "อ่านโฟลเดอร์ต้นทางไม่สำเร็จ",
    };
  }
}
export default async function ImportPage() {
  const imports = await monthlyImportRepository.list();
  return (
    <ImportWorkspace
      currentYear={currentFiscalPeriod().year}
      source={await loadSource(imports)}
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
