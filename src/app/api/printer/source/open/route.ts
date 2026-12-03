import { sourceFolder } from "@/config/source-folder";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import { openWithDefaultApp } from "@/features/printer-dashboard/infrastructure/open-file";
import { readSourcePath } from "@/features/printer-dashboard/infrastructure/request-body";

export const runtime = "nodejs";

/** Hands one source workbook to Excel on this machine (see openWithDefaultApp). */
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    if (!sourceFolder.configured)
      throw new ImportError("ยังไม่ได้ตั้งค่าโฟลเดอร์ต้นทาง", 404);
    const target = await sourceFolder.openTarget(
      await readSourcePath(request),
    );
    await openWithDefaultApp(target);
    // The launcher started; Excel opens the workbook on its own afterwards.
    return Response.json({ dispatched: true });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Source open failed", error);
    return Response.json({ error: "เปิดไฟล์ไม่สำเร็จ" }, { status: 500 });
  }
}
