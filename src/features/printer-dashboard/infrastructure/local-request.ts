import { ImportError } from "../domain/monthly-import";
export function assertLocalImportRequest(request: Request) {
  let host: URL;
  try {
    host = new URL(
      `${new URL(request.url).protocol}//${request.headers.get("host") ?? new URL(request.url).host}`,
    );
  } catch {
    throw new ImportError("ชื่อโฮสต์ไม่ถูกต้อง", 403);
  }
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(host.hostname) ||
    request.headers.get("origin") !== host.origin ||
    request.headers.get("sec-fetch-site") === "cross-site"
  ) {
    throw new ImportError(
      "การนำเข้ารอบนี้เปิดใช้เฉพาะเว็บบนเครื่องนี้ กรุณาเปิดผ่าน localhost หรือ 127.0.0.1",
      403,
    );
  }
}
