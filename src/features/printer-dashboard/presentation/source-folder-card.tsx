"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, ExternalLink, FolderSync, Plus, RefreshCw } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/shared/components/ui/card";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/shared/components/ui/table";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@/shared/components/ui/alert";
import {
  periodLabel,
  planSourceAdd,
  type SourceFile,
  type SourceFileStatus,
} from "../domain/source-file";
import { SourceFilePreview, useOpenInExcel } from "./source-file-preview";

export type SourceFileView = SourceFile & { status: SourceFileStatus };

const dateFormat = new Intl.DateTimeFormat("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
});

function StatusBadge({ status }: { status: SourceFileStatus }) {
  if (status.kind === "imported")
    return (
      <Badge variant="secondary">
        นำเข้าแล้ว · {periodLabel(status.fiscalYear, status.fiscalMonth)}
      </Badge>
    );
  if (status.kind === "changed")
    return (
      <Badge variant="outline">
        ไฟล์ต่างจากที่นำเข้าไว้ · {periodLabel(status.fiscalYear, status.fiscalMonth)}
      </Badge>
    );
  if (status.kind === "new")
    return (
      <Badge>
        ยังไม่นำเข้า · {periodLabel(status.fiscalYear, status.fiscalMonth)}
      </Badge>
    );
  return <Badge variant="outline">ไม่ทราบเดือนจากชื่อโฟลเดอร์</Badge>;
}

export function SourceFolderCard({
  folderName,
  files,
  error,
  busy,
  capacity,
  onFiles,
}: {
  folderName: string;
  files: SourceFileView[];
  error: string;
  busy: boolean;
  /** Free slots left in the import queue. */
  capacity: number;
  onFiles: (files: File[]) => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [previewing, setPreviewing] = useState<SourceFileView | null>(null);
  const excel = useOpenInExcel();
  const pending = files.filter(
    (file) =>
      !file.error &&
      (file.status.kind === "new" || file.status.kind === "changed"),
  );
  const { selected, skipped } = planSourceAdd(pending, capacity);

  async function add(selected: SourceFileView[]) {
    setLoading(true);
    setLoadError("");
    try {
      const loaded: File[] = [];
      for (const entry of selected) {
        const response = await fetch("/api/printer/source", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ path: entry.path }),
        });
        if (!response.ok) {
          const body = (await response.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(`${entry.path}: ${body.error ?? "อ่านไฟล์ไม่สำเร็จ"}`);
        }
        loaded.push(
          new File([await response.blob()], entry.name, {
            type: response.headers.get("content-type") ?? "",
            // File defaults lastModified to "now" when it is unknown.
            ...(entry.modifiedAt && {
              lastModified: Date.parse(entry.modifiedAt),
            }),
          }),
        );
      }
      onFiles(loaded);
    } catch (reason) {
      setLoadError(
        reason instanceof Error ? reason.message : "อ่านไฟล์ไม่สำเร็จ",
      );
    } finally {
      setLoading(false);
    }
  }

  const disabled = busy || loading;
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2">
            <FolderSync size={18} aria-hidden="true" />
            ไฟล์จากโฟลเดอร์ SharePoint
          </CardTitle>
          <CardDescription>
            {folderName} · sync ผ่าน OneDrive · เลือกไฟล์เพื่อเพิ่มเข้าคิว
            แล้วตรวจสอบและยืนยันเหมือนการอัปโหลด
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={disabled}
            onClick={() => router.refresh()}
          >
            <RefreshCw size={16} data-icon="inline-start" />
            โหลดรายการใหม่
          </Button>
          <Button
            disabled={disabled || !selected.length}
            onClick={() => void add(selected)}
          >
            <Plus size={16} data-icon="inline-start" />
            เพิ่มไฟล์ที่ยังไม่นำเข้า ({selected.length})
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {(error || loadError) && (
          <Alert variant="destructive">
            <AlertTitle>อ่านโฟลเดอร์ต้นทางไม่สำเร็จ</AlertTitle>
            <AlertDescription>{error || loadError}</AlertDescription>
          </Alert>
        )}
        {excel.error && (
          <Alert variant="destructive">
            <AlertTitle>เปิดไฟล์ไม่สำเร็จ</AlertTitle>
            <AlertDescription>{excel.error}</AlertDescription>
          </Alert>
        )}
        {!!pending.length && (
          <div className="flex flex-col gap-1 text-sm text-muted-foreground">
            <p>
              {selected.length
                ? `ปุ่ม "เพิ่มไฟล์ที่ยังไม่นำเข้า" จะเพิ่ม: ${selected
                    .map((file) => file.path)
                    .join(", ")}`
                : "คิวนำเข้าเต็มแล้ว กรุณานำรายการเดิมออกหรือยืนยันนำเข้าก่อนเพิ่มไฟล์"}
            </p>
            {!!selected.length && !!skipped.length && (
              <p>
                คิวเหลือที่ว่าง {capacity} ไฟล์ จะยังไม่เพิ่ม {skipped.length}{" "}
                ไฟล์: {skipped.map((file) => file.path).join(", ")}
              </p>
            )}
          </div>
        )}
        {!error && !files.length && (
          <p className="text-sm text-muted-foreground">
            ยังไม่มีไฟล์ .xlsx ในโฟลเดอร์นี้
          </p>
        )}
        {!!files.length && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>โฟลเดอร์</TableHead>
                <TableHead>ไฟล์</TableHead>
                <TableHead>แก้ไขล่าสุด</TableHead>
                <TableHead>สถานะ</TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">การทำงาน</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files.map((file) => (
                <TableRow key={file.path}>
                  <TableCell>{file.folder || "—"}</TableCell>
                  <TableCell className="max-w-64 truncate" title={file.name}>
                    {file.name}
                  </TableCell>
                  <TableCell className="tabular-nums">
                    {file.modifiedAt
                      ? dateFormat.format(new Date(file.modifiedAt))
                      : "—"}
                  </TableCell>
                  <TableCell>
                    {file.error ? (
                      <Badge variant="destructive">{file.error}</Badge>
                    ) : (
                      <StatusBadge status={file.status} />
                    )}
                  </TableCell>
                  <TableCell className="flex justify-end gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewing(file)}
                    >
                      <Eye size={16} data-icon="inline-start" />
                      ดูตัวอย่าง
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void excel.open(file.path)}
                    >
                      <ExternalLink size={16} data-icon="inline-start" />
                      เปิดใน Excel
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={disabled || !!file.error || capacity < 1}
                      onClick={() => void add([file])}
                    >
                      เพิ่มเข้าคิว
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
      <SourceFilePreview
        file={previewing}
        onClose={() => setPreviewing(null)}
      />
    </Card>
  );
}
