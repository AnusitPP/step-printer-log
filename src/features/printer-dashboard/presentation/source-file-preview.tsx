"use client";
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/components/ui/alert";
import { cn } from "@/shared/lib/utils";
import {
  columnLabel,
  mergeLayout,
  type SheetGrid,
  type WorkbookGrid,
} from "../domain/workbook-grid";

async function postPath<T>(url: string, path: string): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ path }),
  });
  const body = (await response.json().catch(() => ({}))) as T & {
    error?: string;
  };
  if (!response.ok) throw new Error(body.error ?? "ทำรายการไม่สำเร็จ");
  return body;
}

/** Asks the local server to open the workbook in Excel on this machine. */
export function useOpenInExcel() {
  const [error, setError] = useState("");
  const open = async (path: string) => {
    setError("");
    try {
      await postPath("/api/printer/source/open", path);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "เปิดไฟล์ไม่สำเร็จ");
    }
  };
  return { open, error };
}

// The app's global table styles (padding, right-aligned td, 10px text) are
// unlayered and outrank utilities, so the grid's own alignment and spacing
// use important utilities.
const gridCell = "px-2! py-1! border-r border-b";

function SheetTable({ sheet }: { sheet: SheetGrid }) {
  const layout = mergeLayout(sheet.merges, sheet.rows.length);
  const columns = Array.from({ length: sheet.columnCount }, (_, i) => i + 1);
  if (!sheet.rows.length)
    return <p className="text-sm text-muted-foreground">ชีตนี้ว่าง</p>;
  return (
    <div className="flex flex-col gap-2">
      <div className="max-h-[65vh] overflow-auto rounded-md border">
        <table className="w-auto! border-separate! border-spacing-0 text-xs! tabular-nums">
          <thead>
            <tr>
              <th className={cn(gridCell, "sticky top-0 left-0 z-20 min-w-10 bg-muted!")} />
              {columns.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className={cn(
                    gridCell,
                    "sticky top-0 z-10 min-w-20 bg-muted! text-center! font-medium text-muted-foreground",
                  )}
                >
                  {columnLabel(column)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sheet.rows.map((cells, rowIndex) => {
              const row = rowIndex + 1;
              return (
                <tr key={row}>
                  <th
                    scope="row"
                    className={cn(
                      gridCell,
                      "sticky left-0 z-10 bg-muted text-right! font-medium text-muted-foreground",
                    )}
                  >
                    {row}
                  </th>
                  {cells.map((value, columnIndex) => {
                    const span = layout.get(`${row}:${columnIndex + 1}`);
                    if (span === "covered") return null;
                    return (
                      <td
                        key={columnIndex}
                        rowSpan={span?.rowSpan}
                        colSpan={span?.colSpan}
                        title={value || undefined}
                        className={cn(
                          gridCell,
                          "max-w-64 truncate bg-background",
                          span
                            ? "text-center!"
                            : /^-?[\d,.]+%?$/.test(value)
                              ? "text-right!"
                              : "text-left!",
                        )}
                      >
                        {value}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sheet.rowCount > sheet.rows.length && (
        <p className="text-xs text-muted-foreground">
          แสดง {sheet.rows.length} จาก {sheet.rowCount} แถว
          เปิดใน Excel เพื่อดูทั้งหมด
        </p>
      )}
    </div>
  );
}

type Preview =
  | { kind: "loading" }
  | { kind: "ready"; grid: WorkbookGrid }
  | { kind: "error"; message: string };

function PreviewBody({ path }: { path: string }) {
  const [preview, setPreview] = useState<Preview>({ kind: "loading" });
  useEffect(() => {
    let current = true;
    postPath<WorkbookGrid>("/api/printer/source/preview", path)
      .then((grid) => current && setPreview({ kind: "ready", grid }))
      .catch(
        (reason: unknown) =>
          current &&
          setPreview({
            kind: "error",
            message:
              reason instanceof Error ? reason.message : "แสดงตัวอย่างไฟล์ไม่สำเร็จ",
          }),
      );
    return () => {
      current = false;
    };
  }, [path]);

  if (preview.kind === "loading")
    return <Skeleton className="h-[50vh] w-full" />;
  if (preview.kind === "error")
    return (
      <Alert variant="destructive">
        <AlertTitle>แสดงตัวอย่างไฟล์ไม่สำเร็จ</AlertTitle>
        <AlertDescription>{preview.message}</AlertDescription>
      </Alert>
    );
  const { sheets } = preview.grid;
  return (
    <Tabs defaultValue={sheets[0]?.name} className="min-w-0">
      <TabsList className="max-w-full overflow-x-auto">
        {sheets.map((sheet) => (
          <TabsTrigger key={sheet.name} value={sheet.name}>
            {sheet.name}
          </TabsTrigger>
        ))}
      </TabsList>
      {sheets.map((sheet) => (
        <TabsContent key={sheet.name} value={sheet.name} className="min-w-0">
          <SheetTable sheet={sheet} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

/** Excel-like, read-only view of a source workbook with a button to open it in Excel. */
export function SourceFilePreview({
  file,
  onClose,
}: {
  file: { path: string; name: string } | null;
  onClose: () => void;
}) {
  const excel = useOpenInExcel();
  return (
    <Dialog open={!!file} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex max-h-[95vh] flex-col sm:max-w-[min(1200px,95vw)]">
        {file && (
          <>
            <DialogHeader className="flex-row flex-wrap items-start justify-between gap-3 pr-8">
              <div className="flex min-w-0 flex-col gap-1.5">
                <DialogTitle className="truncate">{file.name}</DialogTitle>
                <DialogDescription>
                  {file.path} · ตัวอย่างแบบอ่านอย่างเดียว
                </DialogDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void excel.open(file.path)}
              >
                <ExternalLink size={16} data-icon="inline-start" />
                เปิดใน Excel
              </Button>
            </DialogHeader>
            {excel.error && (
              <Alert variant="destructive">
                <AlertTitle>เปิดไฟล์ไม่สำเร็จ</AlertTitle>
                <AlertDescription>{excel.error}</AlertDescription>
              </Alert>
            )}
            <PreviewBody key={file.path} path={file.path} />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
