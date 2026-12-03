import { revalidatePath } from "next/cache";
import { monthlyImportRepository } from "@/config/monthly-repository";
import { sourceFolder } from "@/config/source-folder";
import {
  syncSourceFolder,
  type SourceSyncResult,
} from "@/features/printer-dashboard/application/sync-source-folder";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import {
  detectWorkbookPeriod,
  parseMonthlyWorkbook,
} from "@/features/printer-dashboard/infrastructure/parse-monthly-workbook";

export const runtime = "nodejs";

/** One sync at a time per server; concurrent callers share the running result. */
let running: Promise<SourceSyncResult> | null = null;

function runSync() {
  running ??= syncSourceFolder(
    sourceFolder,
    {
      detect: detectWorkbookPeriod,
      parse: (bytes, name, year, month) =>
        parseMonthlyWorkbook(bytes, name, year, month),
    },
    monthlyImportRepository,
  ).finally(() => {
    running = null;
  });
  return running;
}

/** Imports new or changed workbooks from IQI_SOURCE_DIR (see syncSourceFolder). */
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    if (!sourceFolder.configured)
      throw new ImportError("ยังไม่ได้ตั้งค่าโฟลเดอร์ต้นทาง", 404);
    const result = await runSync();
    if (result.imported.length) {
      revalidatePath("/dashboard");
      revalidatePath("/printer/import");
    }
    return Response.json(result, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Source folder sync failed", error);
    return Response.json(
      { error: "ดึงข้อมูลจากโฟลเดอร์ต้นทางไม่สำเร็จ ข้อมูลเดิมยังคงอยู่" },
      { status: 500 },
    );
  }
}
