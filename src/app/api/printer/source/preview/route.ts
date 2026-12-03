import { sourceFolder } from "@/config/source-folder";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import { readWorkbookGrid } from "@/features/printer-dashboard/infrastructure/parse-monthly-workbook";
import { readSourcePath } from "@/features/printer-dashboard/infrastructure/request-body";

export const runtime = "nodejs";

/** Returns every sheet of one source workbook as a read-only grid. */
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    if (!sourceFolder.configured)
      throw new ImportError("ยังไม่ได้ตั้งค่าโฟลเดอร์ต้นทาง", 404);
    const { name, bytes } = await sourceFolder.read(
      await readSourcePath(request),
    );
    return Response.json(await readWorkbookGrid(bytes, name), {
      headers: { "cache-control": "no-store" },
    });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Source preview failed", error);
    return Response.json(
      { error: "แสดงตัวอย่างไฟล์ไม่สำเร็จ" },
      { status: 500 },
    );
  }
}
