"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Upload, ArrowUpRight } from "lucide-react";
import { Input } from "@/shared/components/ui/input";
import { Badge } from "@/shared/components/ui/badge";

import { Button, buttonVariants } from "@/shared/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/shared/components/ui/card";
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@/shared/components/ui/alert";

import { cn } from "@/shared/lib/utils";
import { fiscalMonths } from "../domain/monthly-import";
import { ImportFileCard } from "./import-file-card";
import { ImportedMonthsGrid } from "./imported-months-grid";
import { SourceFolderCard, type SourceFileView } from "./source-folder-card";
import {
  MAX_QUEUED_FILES,
  detectFilenamePeriod,
  conflictingPeriods,
  isReadyToImport,
  validateQueuedFile,
  type ImportHistory,
  type QueuedImport,
} from "./import-queue";

export function ImportWorkspace({
  imports,
  currentYear,
  source = null,
}: {
  imports: ImportHistory[];
  currentYear: number;
  source?: {
    folderName: string;
    files: SourceFileView[];
    error: string;
  } | null;
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<QueuedImport[]>([]);
  const queue = useRef<QueuedImport[]>([]);
  const locks = useRef(new Set<string>());
  const batchLock = useRef(false),
    dragDepth = useRef(0);
  const [batchBusy, setBatchBusy] = useState(false),
    [dragging, setDragging] = useState(false);
  const [error, setError] = useState(""),
    [progress, setProgress] = useState("");
  const busy = batchBusy || items.some((item) => item.busy);
  const conflicts = conflictingPeriods(items);
  const readyCount = items.filter((item) =>
    isReadyToImport(item, conflicts),
  ).length;
  const successCount = items.filter((item) => item.success).length;
  async function deleteImport(record: ImportHistory) {
    if (batchLock.current || locks.current.size) return;
    if (
      !window.confirm(
        `ลบข้อมูล ${fiscalMonths[record.fiscalMonth - 1]} ปีงบประมาณ ${record.fiscalYear}\nไฟล์: ${record.sourceFile}\nข้อมูลเดือนนี้จะไม่ถูกนำมาคำนวณใน Dashboard จนกว่าจะนำเข้าใหม่\nยืนยันการลบหรือไม่?`,
      )
    )
      return;
    batchLock.current = true;
    setBatchBusy(true);
    setError("");
    setProgress("");
    try {
      const params = new URLSearchParams({
        id: record.id,
        year: String(record.fiscalYear),
        month: String(record.fiscalMonth),
        confirmed: "true",
      });
      const response = await fetch(`/api/printer/import?${params}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "ลบข้อมูลไม่สำเร็จ");
      setProgress(
        `ลบข้อมูล ${fiscalMonths[record.fiscalMonth - 1]} ปีงบประมาณ ${record.fiscalYear} แล้ว`,
      );
      router.refresh();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "ลบไม่สำเร็จ กรุณาลองใหม่",
      );
    } finally {
      batchLock.current = false;
      setBatchBusy(false);
    }
  }
  const publish = useCallback((next: QueuedImport[]) => {
    queue.current = next;
    setItems(next);
  }, []);
  function update(id: string, patch: Partial<QueuedImport>) {
    publish(
      queue.current.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
    );
  }
  const addFiles = useCallback(
    (files: File[]) => {
      if (batchLock.current || locks.current.size) return;
      if (queue.current.length + files.length > MAX_QUEUED_FILES) {
        setError(
          `เพิ่มได้ครั้งละไม่เกิน ${MAX_QUEUED_FILES} ไฟล์ในคิว กรุณานำรายการเดิมออกหรือแบ่งไฟล์เป็นชุด`,
        );
        return;
      }
      setError("");
      setProgress("");
      const added: QueuedImport[] = files.map((file) => {
        return {
          id: crypto.randomUUID(),
          file,
          year: "",
          month: "",
          periodHint: "กำลังอ่านหัวรายงานภายในทุกชีต…",
          preview: null,
          acknowledged: false,
          replace: false,
          busy: !validateQueuedFile(file),
          error: "",
          validationError: validateQueuedFile(file),
          success: false,
        };
      });
      const pending = added.filter((item) => !item.validationError);
      pending.forEach((item) => locks.current.add(item.id));
      publish([...queue.current, ...added]);
      void (async () => {
        for (const item of pending) {
          let patch: Partial<QueuedImport>;
          try {
            const form = new FormData();
            form.set("file", item.file);
            form.set("intent", "detect");
            const response = await fetch("/api/printer/import", {
              method: "POST",
              body: form,
            });
            const result = await response.json();
            if (!response.ok)
              throw new Error(result.error || "อ่านหัวรายงานไม่สำเร็จ");
            const period = result.period as {
              year: string;
              month: string;
            } | null;
            const filenamePeriod = detectFilenamePeriod(item.file.name);
            const mismatch =
              period &&
              filenamePeriod &&
              (period.year !== filenamePeriod.year ||
                period.month !== filenamePeriod.month);
            const evidence = result.evidence as {
              sheet: string;
              title: string;
            }[];
            patch = {
              year: period?.year ?? "",
              month: period?.month ?? "",
              periodHint: period
                ? `อ่านจากหัวชีต: ${evidence.map((row) => `${row.sheet}: ${row.title}`).join(" · ")}${mismatch ? " · ชื่อไฟล์ไม่ตรงกับหัวชีต กรุณาตรวจสอบหรือแก้ช่วงด้วยตนเอง" : ""}`
                : result.conflict
                  ? `หัวแต่ละชีตระบุช่วงไม่ตรงกัน: ${evidence.map((row) => `${row.sheet}: ${row.title}`).join(" · ")} กรุณาตรวจสอบและเลือกช่วงเอง`
                  : "ไม่พบหัวรายงานที่ระบุเดือนและปีชัดเจน กรุณาเลือกช่วงเอง",
            };
          } catch (cause) {
            patch = {
              periodHint:
                "อ่านหัวรายงานไม่สำเร็จ กรุณาตรวจสอบไฟล์หรือเลือกช่วงเอง",
              error:
                cause instanceof Error ? cause.message : "อ่านไฟล์ไม่สำเร็จ",
            };
          } finally {
            locks.current.delete(item.id);
          }
          publish(
            queue.current.map((row) =>
              row.id === item.id ? { ...row, ...patch, busy: false } : row,
            ),
          );
        }
      })();
    },
    [publish],
  );
  async function submit(
    item: QueuedImport,
    intent: "preview" | "confirm",
    fromBatch = false,
  ) {
    if (
      (batchLock.current && !fromBatch) ||
      locks.current.has(item.id) ||
      item.success ||
      item.validationError
    )
      return;
    if (!item.year || !item.month) {
      update(item.id, { error: "กรุณาเลือกปีงบประมาณและเดือนก่อนตรวจสอบ" });
      return;
    }
    if (
      intent === "confirm" &&
      !isReadyToImport(item, conflictingPeriods(queue.current))
    )
      return;
    locks.current.add(item.id);
    update(item.id, {
      busy: true,
      error: "",
      ...(intent === "preview"
        ? { preview: null, acknowledged: false, replace: false }
        : {}),
    });
    try {
      const form = new FormData();
      form.set("file", item.file);
      form.set("year", item.year);
      form.set("month", item.month);
      form.set("intent", intent);
      if (intent === "confirm") {
        form.set("acknowledged", String(item.acknowledged));
        if (item.replace && item.preview?.existing)
          form.set("replaceId", item.preview.existing.id);
      }
      const response = await fetch("/api/printer/import", {
        method: "POST",
        body: form,
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "นำเข้าไม่สำเร็จ");
      if (intent === "preview") update(item.id, { preview: result });
      else {
        update(item.id, {
          success: true,
          preview: null,
          acknowledged: false,
          replace: false,
        });
        if (!fromBatch) router.refresh();
      }
    } catch (cause) {
      update(item.id, {
        error: cause instanceof Error ? cause.message : "นำเข้าไม่สำเร็จ",
        preview: null,
        acknowledged: false,
        replace: false,
      });
    } finally {
      locks.current.delete(item.id);
      update(item.id, { busy: false });
    }
  }
  async function runBatch(intent: "preview" | "confirm") {
    if (batchLock.current || locks.current.size) return;
    const targets = queue.current.filter((item) =>
      intent === "preview"
        ? !item.success && !item.validationError
        : isReadyToImport(item, conflictingPeriods(queue.current)),
    );
    if (!targets.length) return;
    batchLock.current = true;
    setBatchBusy(true);
    try {
      for (let i = 0; i < targets.length; i++) {
        setProgress(
          `${intent === "preview" ? "กำลังตรวจสอบ" : "กำลังนำเข้า"} ${i + 1}/${targets.length} ไฟล์`,
        );
        await submit(targets[i], intent, true);
      }
      setProgress(
        `${intent === "preview" ? "ตรวจสอบครบแล้ว" : "ประมวลผลนำเข้าครบแล้ว"} ${targets.length} ไฟล์ · ดูผลแยกแต่ละรายการด้านล่าง`,
      );
      if (intent === "confirm") router.refresh();
    } finally {
      batchLock.current = false;
      setBatchBusy(false);
    }
  }
  useEffect(() => {
    const isFileDrag = (event: DragEvent) =>
      event.dataTransfer?.types.includes("Files");
    const enter = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      dragDepth.current++;
      setDragging(true);
    };
    const over = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      if (event.dataTransfer)
        event.dataTransfer.dropEffect =
          batchLock.current || locks.current.size ? "none" : "copy";
    };
    const leave = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      dragDepth.current = Math.max(0, dragDepth.current - 1);
      if (!dragDepth.current) setDragging(false);
    };
    const end = () => {
      dragDepth.current = 0;
      setDragging(false);
    };
    const drop = (event: DragEvent) => {
      if (!isFileDrag(event)) return;
      event.preventDefault();
      end();
      addFiles(Array.from(event.dataTransfer?.files ?? []));
    };
    window.addEventListener("dragenter", enter);
    window.addEventListener("dragover", over);
    window.addEventListener("dragleave", leave);
    window.addEventListener("drop", drop);
    window.addEventListener("dragend", end);
    window.addEventListener("blur", end);
    return () => {
      window.removeEventListener("dragenter", enter);
      window.removeEventListener("dragover", over);
      window.removeEventListener("dragleave", leave);
      window.removeEventListener("drop", drop);
      window.removeEventListener("dragend", end);
      window.removeEventListener("blur", end);
      dragDepth.current = 0;
    };
  }, [addFiles]);
  return (
    <div className="flex min-w-0 flex-col gap-4 p-4 md:p-8">
      {dragging && (
        <div
          data-slot="page-file-drop-overlay"
          role="status"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center border-4 border-primary bg-background/90 p-6"
        >
          <div className="text-center">
            <Upload
              className="mx-auto mb-4 size-12 text-primary"
              aria-hidden="true"
            />
            <p className="text-2xl font-semibold">
              {busy
                ? "กำลังประมวลผลไฟล์ กรุณารอสักครู่"
                : "วางไฟล์ Excel เพื่อเพิ่มเข้าคิว"}
            </p>
            <p className="mt-2 text-muted-foreground">
              รองรับหลายไฟล์ วางได้ทุกจุดในหน้านี้
            </p>
          </div>
        </div>
      )}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-5 gap-y-2">
          <h1 className="text-2xl font-semibold">นำเข้าข้อมูลรายเดือน</h1>
          <p className="text-sm text-muted-foreground">
            ลากไฟล์มาวางได้ทั้งหน้า
          </p>
          {/* <p className="mt-2 text-sm text-muted-foreground">
            เพิ่มหลายไฟล์ → กำหนดปี/เดือนแยกไฟล์ → ตรวจสอบ → ยืนยันนำเข้า
          </p> */}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/dashboard"
            className={buttonVariants({ variant: "outline" })}
          >
            ดู dashboard <ArrowUpRight size={16} />
          </Link>
          <Button disabled={busy} onClick={() => fileInput.current?.click()}>
            <Upload size={16} data-icon="inline-start" />
            อัพโหลด
          </Button>
        </div>
      </header>
      <Input
        ref={fileInput}
        id="batch-import-files"
        aria-label="ไฟล์ Excel"
        className="hidden"
        type="file"
        multiple
        accept=".xlsx"
        disabled={busy}
        onChange={(event) => {
          addFiles(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
      {source && (
        <SourceFolderCard
          folderName={source.folderName}
          files={source.files}
          error={source.error}
          busy={busy}
          capacity={Math.max(0, MAX_QUEUED_FILES - items.length)}
          onFiles={addFiles}
        />
      )}
      {!!items.length && (
        <Card>
          <CardHeader>
            <CardTitle>คิวนำเข้า {items.length} ไฟล์</CardTitle>
            <CardDescription>
              แต่ละไฟล์บันทึกแยกกัน ไฟล์ที่สำเร็จแล้วจะไม่ถูกส่งซ้ำ
              ส่วนไฟล์ที่ผิดพลาดแก้ไขแล้วลองใหม่ได้
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p role="status" aria-live="polite" className="text-sm">
              {progress && `${progress} · `}
              สำเร็จ {successCount} ไฟล์ · พร้อมนำเข้า {readyCount} ไฟล์
              {items.some((item) => item.error || item.validationError) &&
                ` · ต้องแก้ไข ${items.filter((item) => item.error || item.validationError).length} ไฟล์`}
            </p>
            <ul
              className="grid max-h-72 gap-2 overflow-y-auto sm:grid-cols-2 xl:grid-cols-3"
              aria-label="ไฟล์ในคิวนำเข้า"
            >
              {items.map((item) => {
                const ready = isReadyToImport(item, conflicts);
                const problem =
                  item.validationError ||
                  item.error ||
                  (conflicts.has(item.id) ? "ปี/เดือนซ้ำกับไฟล์อื่นในคิว" : "");
                const status = item.busy
                  ? "กำลังประมวลผล"
                  : item.success
                    ? "นำเข้าสำเร็จ"
                    : item.validationError || item.error
                      ? "ต้องตรวจสอบอีกครั้ง"
                      : conflicts.has(item.id)
                        ? "ปี/เดือนซ้ำ"
                        : ready
                          ? "พร้อมนำเข้า"
                          : item.preview
                            ? "รอยืนยัน"
                            : "รอตรวจสอบ";
                return (
                  <li
                    key={item.id}
                    className={cn(
                      "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-background p-3",
                      problem
                        ? "border-destructive!"
                        : (item.preview || item.success) &&
                            "border-success! bg-success-soft",
                    )}
                  >
                    {problem && (
                      <p className="break-words text-xs font-medium text-destructive">
                        {problem}
                      </p>
                    )}
                    <a
                      href={`#queued-import-${item.id}`}
                      className="break-all text-sm font-medium underline-offset-4 hover:underline"
                    >
                      {item.file.name}
                    </a>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {item.year && item.month
                          ? `${fiscalMonths[Number(item.month) - 1]} · ปีงบ ${item.year}`
                          : "ยังไม่ระบุปี/เดือน"}
                      </span>
                      <Badge
                        variant={item.success || ready ? "default" : "outline"}
                      >
                        {status}
                      </Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                disabled={
                  busy ||
                  !items.some((item) => !item.success && !item.validationError)
                }
                onClick={() => runBatch("preview")}
              >
                ตรวจสอบทั้งหมด
              </Button>
              <Button
                disabled={busy || !readyCount}
                onClick={() => runBatch("confirm")}
              >
                นำเข้าไฟล์ที่ยืนยันแล้ว ({readyCount})
              </Button>
              <Button
                variant="ghost"
                disabled={busy || !successCount}
                onClick={() =>
                  publish(queue.current.filter((item) => !item.success))
                }
              >
                ล้างรายการที่สำเร็จ
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
      {error && (
        <Alert variant="destructive">
          <AlertTitle>เพิ่มไฟล์ไม่สำเร็จ</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {!!items.length && (
        <div className="grid min-w-0 items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => (
            <ImportFileCard
              key={item.id}
              item={item}
              disabled={busy}
              conflict={conflicts.has(item.id)}
              ready={isReadyToImport(item, conflicts)}
              onChange={(patch) => update(item.id, patch)}
              onSubmit={(intent) => submit(item, intent)}
              onRemove={() => {
                if (!batchLock.current && !locks.current.size)
                  publish(
                    queue.current.filter((entry) => entry.id !== item.id),
                  );
              }}
            />
          ))}
        </div>
      )}
      <ImportedMonthsGrid
        imports={imports}
        currentYear={currentYear}
        busy={busy}
        onDelete={deleteImport}
      />
    </div>
  );
}
