import { spawn } from "node:child_process";
import { ImportError } from "../domain/monthly-import";

/**
 * Opens a file on the machine that runs the server with its default app
 * (Excel for .xlsx). The dashboard runs locally, so that is the user's own
 * desktop. explorer.exe receives the path as one argument with no shell, so
 * characters in file names are never interpreted as commands.
 */
export function openWithDefaultApp(absolutePath: string) {
  if (process.platform !== "win32")
    throw new ImportError("เปิดไฟล์ได้เฉพาะเมื่อเว็บรันบน Windows", 501);
  const child = spawn("explorer.exe", [absolutePath], {
    detached: true,
    stdio: "ignore",
    windowsHide: false,
  });
  child.on("error", (error) => console.error("Open file failed", error));
  child.unref();
}
