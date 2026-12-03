import { ImportError } from "../domain/monthly-import";

/** Reads the request body, aborting as soon as it exceeds `limit` bytes. */
export async function readLimitedText(request: Request, limit: number) {
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > limit)
    throw new Error("too large");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("too large");
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

const MAX_PATH_BODY_BYTES = 4096;

/** Parses `{ "path": "<relative workbook path>" }` from a small JSON body. */
export async function readSourcePath(request: Request) {
  let path: unknown;
  try {
    const body = await readLimitedText(request, MAX_PATH_BODY_BYTES);
    path = (JSON.parse(body) as { path?: unknown }).path;
  } catch {
    throw new ImportError("ข้อมูลคำขอไม่ถูกต้อง");
  }
  if (typeof path !== "string" || !path)
    throw new ImportError("ข้อมูลคำขอไม่ถูกต้อง");
  return path;
}
