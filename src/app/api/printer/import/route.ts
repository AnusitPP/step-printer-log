import { assertLocalImportRequest } from "@/features/printer-dashboard/infrastructure/local-request";
import { revalidatePath } from "next/cache";
import { monthlyImportRepository } from "@/config/monthly-repository";
import {
  parseMonthlyWorkbook,
  MAX_FILE_BYTES,
  detectWorkbookPeriod,
} from "@/features/printer-dashboard/infrastructure/parse-monthly-workbook";
import {
  ImportError,
  validatePeriod,
} from "@/features/printer-dashboard/domain/monthly-import";
export const runtime = "nodejs";
export async function DELETE(request: Request) {
  try {
    assertLocalImportRequest(request);
    const url = new URL(request.url);
    const id = url.searchParams.get("id");
    const year = Number(url.searchParams.get("year"));
    const month = Number(url.searchParams.get("month"));
    validatePeriod(year, month);
    if (
      !id ||
      !/^[0-9a-f-]{36}$/i.test(id) ||
      url.searchParams.get("confirmed") !== "true"
    )
      throw new ImportError("กรุณายืนยันรายการที่ต้องการลบ");
    await monthlyImportRepository.delete(id, year, month);
    revalidatePath("/dashboard");
    revalidatePath("/printer/import");
    return Response.json({ deleted: id });
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Monthly deletion failed", error);
    return Response.json(
      { error: "ลบไม่สำเร็จ กรุณารีเฟรชเพื่อตรวจสอบรายการแล้วลองใหม่" },
      { status: 500 },
    );
  }
}
async function boundedForm(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new ImportError("ไม่พบไฟล์อัปโหลด");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_FILE_BYTES + 128 * 1024) {
      await reader.cancel();
      throw new ImportError("ไฟล์ต้องมีขนาดไม่เกิน 5 MB", 413);
    }
    chunks.push(value);
  }
  try {
    return await new Request(request.url, {
      method: "POST",
      headers: { "content-type": request.headers.get("content-type") ?? "" },
      body: Buffer.concat(chunks),
    }).formData();
  } catch {
    throw new ImportError("ข้อมูลอัปโหลดไม่ถูกต้อง");
  }
}
export async function POST(request: Request) {
  try {
    assertLocalImportRequest(request);
    const form = await boundedForm(request);
    const file = form.get("file");
    if (!(file instanceof File) || file.size > MAX_FILE_BYTES)
      throw new ImportError("เลือกไฟล์ .xlsx ขนาดไม่เกิน 5 MB");
    if (form.get("intent") === "detect")
      return Response.json(
        await detectWorkbookPeriod(
          Buffer.from(await file.arrayBuffer()),
          file.name,
        ),
      );
    const year = Number(form.get("year")),
      month = Number(form.get("month"));
    validatePeriod(year, month);
    if (!(file instanceof File) || file.size > MAX_FILE_BYTES)
      throw new ImportError("เลือกไฟล์ .xlsx ขนาดไม่เกิน 5 MB");
    const draft = await parseMonthlyWorkbook(
      Buffer.from(await file.arrayBuffer()),
      file.name,
      year,
      month,
      { ricohNoUsageConfirmed: form.get("ricohNoUsageConfirmed") === "true" },
    );
    const intent = form.get("intent");
    if (intent === "preview") {
      const existing = (await monthlyImportRepository.list()).find(
        (r) => r.fiscalYear === year && r.fiscalMonth === month,
      );
      return Response.json({
        draft,
        existing: existing
          ? {
              id: existing.id,
              sourceFile: existing.sourceFile,
              importedAt: existing.importedAt,
            }
          : null,
      });
    }
    if (intent !== "confirm")
      throw new ImportError("ระบุขั้นตอนนำเข้าไม่ถูกต้อง");
    if (form.get("acknowledged") !== "true")
      throw new ImportError("กรุณาตรวจสอบและยืนยันหมายเหตุก่อนนำเข้า");
    const replaceId = form.get("replaceId");
    if (replaceId !== null && typeof replaceId !== "string")
      throw new ImportError("ข้อมูลแทนที่ไม่ถูกต้อง");
    const record = await monthlyImportRepository.save(
      draft,
      replaceId || undefined,
    );
    revalidatePath("/dashboard");
    revalidatePath("/printer/import");
    return Response.json(
      { id: record.id, fiscalYear: year, fiscalMonth: month },
      { status: 201 },
    );
  } catch (error) {
    if (error instanceof ImportError)
      return Response.json({ error: error.message }, { status: error.status });
    console.error("Monthly import failed", error);
    return Response.json(
      { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่ ข้อมูลเดิมยังคงอยู่" },
      { status: 500 },
    );
  }
}
