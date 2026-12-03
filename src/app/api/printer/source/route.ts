import { sourceFolder } from "@/config/source-folder";
import { ImportError } from "@/features/printer-dashboard/domain/monthly-import";
import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import { readSourcePath } from "@/features/printer-dashboard/infrastructure/request-body";

export const runtime = "nodejs";

/** Returns one workbook from IQI_SOURCE_DIR so the browser can queue it like an upload. */
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    if (!sourceFolder.configured)
      throw new ImportError("ยังไม่ได้ตั้งค่าโฟลเดอร์ต้นทาง", 404);
    const { name, bytes } = await sourceFolder.read(
      await readSourcePath(request),
    );
    return new Response(new Uint8Array(bytes), {
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "x-source-name": encodeURIComponent(name),
        "cache-control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Source folder read failed", error);
    return Response.json(
      { error: "อ่านไฟล์จากโฟลเดอร์ต้นทางไม่สำเร็จ" },
      { status: 500 },
    );
  }
}
