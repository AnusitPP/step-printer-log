"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, ExternalLink, FolderSync, RefreshCw } from "lucide-react";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@/shared/components/ui/alert";
import { periodLabel } from "../domain/source-file";
import type { SourceSyncResult } from "../application/sync-source-folder";
import { SourceFilePreview, useOpenInExcel } from "./source-file-preview";

type State =
  | { kind: "idle" | "loading" }
  | { kind: "done"; result: SourceSyncResult; at: number }
  | { kind: "error"; message: string };

// Survives the remount that router.refresh() causes when the selected period
// changes, so the result of the sync that imported new data stays visible.
let lastSync: { result: SourceSyncResult; at: number } | null = null;
const REUSE_MS = 15_000;

const timeFormat = new Intl.DateTimeFormat("th-TH", { timeStyle: "short" });

/** Pulls new or changed workbooks from the SharePoint folder on open and on demand. */
export function SourceSyncBar() {
  const router = useRouter();
  const excel = useOpenInExcel();
  const [previewing, setPreviewing] = useState<{
    path: string;
    name: string;
  } | null>(null);
  const [state, setState] = useState<State>(() =>
    lastSync && Date.now() - lastSync.at < REUSE_MS
      ? { kind: "done", ...lastSync }
      : { kind: "idle" },
  );

  const sync = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/printer/source/sync", {
        method: "POST",
      });
      const body = (await response.json().catch(() => ({}))) as
        SourceSyncResult | { error?: string };
      if (!response.ok || !("imported" in body))
        throw new Error(
          ("error" in body && body.error) || "ดึงข้อมูลจาก SharePoint ไม่สำเร็จ",
        );
      lastSync = { result: body, at: Date.now() };
      setState({ kind: "done", ...lastSync });
      if (body.imported.length) router.refresh();
    } catch (error) {
      setState({
        kind: "error",
        message:
          error instanceof Error
            ? error.message
            : "ดึงข้อมูลจาก SharePoint ไม่สำเร็จ",
      });
    }
  }, [router]);

  useEffect(() => {
    if (state.kind !== "idle") return;
    // Fetching on mount is the point: opening the dashboard pulls new files.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void sync();
  }, [state.kind, sync]);

  const loading = state.kind === "loading" || state.kind === "idle";
  const result = state.kind === "done" ? state.result : null;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
        <p className="flex items-center gap-2" role="status">
          <FolderSync size={16} aria-hidden="true" />
          {loading && "กำลังตรวจไฟล์จาก SharePoint…"}
          {result &&
            (result.stopped
              ? "ไม่ได้ดึงข้อมูลอัตโนมัติ"
              : result.imported.length
              ? `อัปเดตจาก SharePoint ${result.imported.length} เดือน: ${result.imported
                  .map(
                    (file) =>
                      `${periodLabel(file.fiscalYear, file.fiscalMonth)}${file.replaced ? " (แทนที่ข้อมูลเดิม)" : ""}`,
                  )
                  .join(", ")}`
              : result.review.length
                ? `ไม่มีข้อมูลใหม่ที่นำเข้าอัตโนมัติได้ (ตรวจ ${result.checked} ไฟล์)`
                : `ข้อมูลตรงกับ SharePoint แล้ว (ตรวจ ${result.checked} ไฟล์)`)}
          {state.kind === "done" && ` · ${timeFormat.format(state.at)}`}
          {state.kind === "error" && "ดึงข้อมูลจาก SharePoint ไม่สำเร็จ"}
        </p>
        <Button
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void sync()}
        >
          <RefreshCw
            size={16}
            data-icon="inline-start"
            className={loading ? "animate-spin" : undefined}
          />
          รีเฟรชข้อมูล
        </Button>
      </div>
      {state.kind === "error" && (
        <Alert variant="destructive">
          <AlertTitle>ดึงข้อมูลจาก SharePoint ไม่สำเร็จ</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      {result?.stopped && (
        <Alert variant="destructive">
          <AlertTitle>หยุดการดึงข้อมูลอัตโนมัติ</AlertTitle>
          <AlertDescription>{result.stopped}</AlertDescription>
        </Alert>
      )}
      {!!result?.review.length && (
        <Alert>
          <AlertTitle>มี {result.review.length} ไฟล์ที่ต้องตรวจก่อนนำเข้า</AlertTitle>
          <AlertDescription className="flex flex-col gap-2">
            <ul className="flex flex-col gap-1">
              {result.review.map((file) => (
                <li key={file.path} className="flex flex-col gap-1">
                  <span>
                    <span className="font-medium text-foreground">
                      {file.path}
                    </span>{" "}
                    — {file.reason}
                  </span>
                  <span className="flex flex-wrap gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        setPreviewing({
                          path: file.path,
                          name: file.path.split("/").pop() ?? file.path,
                        })
                      }
                    >
                      <Eye size={16} data-icon="inline-start" />
                      ดูตัวอย่าง
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void excel.open(file.path)}
                    >
                      <ExternalLink size={16} data-icon="inline-start" />
                      เปิดใน Excel
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
            <Link
              className={buttonVariants({ variant: "outline", size: "sm" })}
              href="/printer/import"
            >
              ไปหน้านำเข้าเพื่อตรวจ
            </Link>
          </AlertDescription>
        </Alert>
      )}
      {excel.error && (
        <Alert variant="destructive">
          <AlertTitle>เปิดไฟล์ไม่สำเร็จ</AlertTitle>
          <AlertDescription>{excel.error}</AlertDescription>
        </Alert>
      )}
      <SourceFilePreview
        file={previewing}
        onClose={() => setPreviewing(null)}
      />
    </div>
  );
}
