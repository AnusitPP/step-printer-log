import { spawn as nodeSpawn } from "node:child_process";
import { ImportError } from "../domain/monthly-import";

/** The subset of child_process.spawn the launcher needs (stubbed in tests). */
export type Spawn = (
  command: string,
  args: string[],
  options: { detached: boolean; stdio: "ignore"; windowsHide: boolean },
) => {
  once(event: "spawn", listener: () => void): unknown;
  once(event: "error", listener: (error: Error) => void): unknown;
  unref(): void;
};

/**
 * Hands a file to the Windows shell so it opens with its default app (Excel
 * for .xlsx) on the machine that runs the server — the user's own desktop in
 * this local deployment. explorer.exe receives the path as a single argument
 * with no shell, so characters in file names are never interpreted.
 *
 * Resolves once the launcher process has started; that only means the request
 * was handed to Windows, not that Excel finished opening the workbook.
 * Rejects when the launcher cannot be started.
 */
export function openWithDefaultApp(
  absolutePath: string,
  spawn: Spawn = nodeSpawn as unknown as Spawn,
  platform: NodeJS.Platform = process.platform,
): Promise<void> {
  if (platform !== "win32")
    return Promise.reject(
      new ImportError("เปิดไฟล์ได้เฉพาะเมื่อเว็บรันบน Windows", 501),
    );
  return new Promise((resolve, reject) => {
    let child: ReturnType<Spawn>;
    try {
      child = spawn("explorer.exe", [absolutePath], {
        detached: true,
        stdio: "ignore",
        windowsHide: false,
      });
    } catch (error) {
      console.error("Open file failed", error);
      reject(new ImportError("เริ่มโปรแกรมเปิดไฟล์ไม่สำเร็จ", 500));
      return;
    }
    child.once("error", (error) => {
      console.error("Open file failed", error);
      reject(new ImportError("เริ่มโปรแกรมเปิดไฟล์ไม่สำเร็จ", 500));
    });
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}
