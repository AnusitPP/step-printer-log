import { sourceFolder } from "@/config/source-folder";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import { openWithDefaultApp } from "@/features/printer-dashboard/infrastructure/open-file";
import { readSourcePath } from "@/features/printer-dashboard/infrastructure/request-body";

export const runtime = "nodejs";

/** Opens one source workbook in Excel on this machine. */
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    if (!sourceFolder.configured)
      throw new ImportError("ยังไม่ได้ตั้งค่าโฟลเดอร์ต้นทาง", 404);
    const { absolute } = await sourceFolder.resolve(
      await readSourcePath(request),
    );
    openWithDefaultApp(absolute);
    return Response.json({ opened: true });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Source open failed", error);
    return Response.json({ error: "เปิดไฟล์ไม่สำเร็จ" }, { status: 500 });
  }
}
