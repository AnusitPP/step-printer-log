"use client";
import { useState } from "react";
import { Dialog } from "radix-ui";
import { Input } from "@/shared/components/ui/input";
import { InfoHint } from "@/shared/components/info-hint";
import { cn } from "@/shared/lib/utils";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Field, FieldGroup, FieldLabel } from "@/shared/components/ui/field";
import Link from "next/link";
import { Upload, Check, Eye, X } from "lucide-react";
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
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/shared/components/ui/table";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/shared/components/ui/select";
import { fiscalMonths, summarizeImports } from "../domain/monthly-import";
import { formatNumber, formatMoney } from "@/shared/utils/format";
import type { QueuedImport } from "./import-queue";
export function ImportFileCard({
  item,
  disabled,
  conflict,
  ready,
  onChange,
  onSubmit,
  onRemove,
}: {
  item: QueuedImport;
  disabled: boolean;
  conflict: boolean;
  ready: boolean;
  onChange: (patch: Partial<QueuedImport>) => void;
  onSubmit: (intent: "preview" | "confirm") => void;
  onRemove: () => void;
}) {
  const { file, year, month, preview, acknowledged, replace, error, success } =
    item;
  const busy = disabled || item.busy;
  const [detailsOpen, setDetailsOpen] = useState(false);
  const problem =
    item.validationError ||
    error ||
    (conflict
      ? "ปี/เดือนซ้ำกับไฟล์อื่นในคิว · เปลี่ยนปี/เดือนให้ตรงกับไฟล์ หรือนำไฟล์ที่ซ้ำออกก่อนยืนยัน"
      : "");
  const setYear = (year: string) =>
    onChange({
      year,
      periodHint: "ใช้ปีงบและเดือนที่เลือกเอง กรุณาตรวจสอบก่อนยืนยัน",
    });
  const setMonth = (month: string) =>
    onChange({
      month,
      periodHint: "ใช้ปีงบและเดือนที่เลือกเอง กรุณาตรวจสอบก่อนยืนยัน",
    });
  const setAcknowledged = (acknowledged: boolean) => onChange({ acknowledged });
  const setReplace = (replace: boolean) => onChange({ replace });
  const submit = onSubmit;
  function reset() {
    onChange({
      preview: null,
      acknowledged: false,
      replace: false,
      success: false,
      error: "",
    });
  }
  const model = preview
    ? summarizeImports(
        [{ ...preview.draft, id: "preview", importedAt: "" }],
        Number(year),
        Number(month),
        Number(month),
      )
    : null;
  return (
    <Dialog.Root open={detailsOpen && !!preview} onOpenChange={setDetailsOpen}>
      <section
        aria-label={`ไฟล์ ${file.name}`}
        data-file-name={file.name}
        id={`queued-import-${item.id}`}
        className="flex min-w-0 scroll-mt-4 flex-col gap-3"
      >
        <Card
          className={cn(
            "min-w-0",
            problem
              ? "border-destructive!"
              : (preview || success) && "border-success! bg-success-soft",
          )}
        >
          <CardHeader className="p-3 pb-2">
            {problem && (
              <p
                role="alert"
                className="break-words text-xs font-medium text-destructive"
              >
                {problem}
              </p>
            )}
            <div className="flex items-center gap-1">
              <CardTitle className="break-all">{file.name}</CardTitle>
              <InfoHint label="ข้อมูลช่วงเวลาจากไฟล์">
                {item.periodHint || "ยังไม่มีข้อมูลช่วงเวลาจากไฟล์"} ·
                ตุลาคม–ธันวาคมนับเป็นปีงบถัดจากปี พ.ศ. บนหัวรายงาน
              </InfoHint>
            </div>
          </CardHeader>
          <CardContent className="p-3 pt-0">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p role="status" className="text-xs text-muted-foreground">
                {item.busy
                  ? "กำลังประมวลผล…"
                  : success
                    ? "นำเข้าสำเร็จ"
                    : item.validationError || error
                      ? "ต้องตรวจสอบอีกครั้ง"
                      : preview
                        ? "ตรวจสอบแล้ว · รอยืนยัน"
                        : "รอตรวจสอบ"}
              </p>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy}
                onClick={onRemove}
                aria-label={`นำไฟล์ ${file.name} ออกจากคิว`}
              >
                นำออก
              </Button>
            </div>
            <div className="min-w-0">
              <div className="flex min-w-0 flex-wrap items-end gap-3">
                {" "}
                <FieldGroup className="grid min-w-0 flex-1 basis-full grid-cols-2 gap-2">
                  <Field>
                    <FieldLabel htmlFor={`import-year-${item.id}`}>
                      ปีงบประมาณ (พ.ศ.)
                    </FieldLabel>
                    <Input
                      id={`import-year-${item.id}`}
                      aria-label="ปีงบประมาณนำเข้า"
                      type="number"
                      min="2500"
                      max="2700"
                      value={year}
                      disabled={busy || success}
                      onChange={(e) => {
                        setYear(e.target.value);
                        reset();
                      }}
                    />
                  </Field>
                  <Field>
                    <FieldLabel htmlFor={`import-month-${item.id}`}>
                      เดือน
                    </FieldLabel>
                    <Select
                      value={month}
                      disabled={busy || success}
                      onValueChange={(v) => {
                        setMonth(v);
                        reset();
                      }}
                    >
                      <SelectTrigger
                        id={`import-month-${item.id}`}
                        aria-label="เดือนนำเข้า"
                      >
                        <SelectValue placeholder="เลือกเดือน" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {fiscalMonths.map((label, i) => (
                            <SelectItem key={label} value={String(i + 1)}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                </FieldGroup>
                <div className="grid w-full grid-cols-2 gap-2">
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={
                      busy ||
                      success ||
                      !!item.validationError ||
                      !year ||
                      !month
                    }
                    onClick={() => submit("preview")}
                  >
                    <Upload size={16} />
                    {busy ? "กำลังตรวจสอบ…" : "ตรวจสอบไฟล์"}
                  </Button>
                  {success ? (
                    <Link
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                      })}
                      href={`/dashboard?source=monthly&year=${year}&mode=range&from=${month}&to=${month}`}
                    >
                      ดู Dashboard
                    </Link>
                  ) : (
                    <Dialog.Trigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        className={cn("w-full", !preview && "invisible")}
                        disabled={busy || !preview}
                      >
                        <Eye size={16} />
                        ดูข้อมูล
                      </Button>
                    </Dialog.Trigger>
                  )}
                </div>
              </div>
            </div>{" "}
          </CardContent>
        </Card>
        {preview && model && (
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40" />
            <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-background shadow-lg outline-none">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between gap-3">
                    <Dialog.Title asChild>
                      <CardTitle>
                        ตรวจสอบก่อนนำเข้า · {fiscalMonths[Number(month) - 1]}{" "}
                        ปีงบ {year}
                      </CardTitle>
                    </Dialog.Title>
                    <Dialog.Close asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="ปิดข้อมูลตรวจสอบ"
                      >
                        <X size={18} />
                      </Button>
                    </Dialog.Close>
                  </div>
                  <Dialog.Description asChild>
                    <CardDescription className="break-all">
                      {preview.draft.sourceFile} · จำนวนแผ่นรวม Print + Copy ·
                      ค่าใช้จ่ายนับเฉพาะรายการที่มีตัวเลข
                    </CardDescription>
                  </Dialog.Description>
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>ยี่ห้อ</TableHead>
                          <TableHead>จำนวนแผ่น</TableHead>
                          <TableHead>ค่าเช่า</TableHead>
                          <TableHead>ค่าส่วนเกิน</TableHead>
                          <TableHead>รวมค่าใช้จ่าย</TableHead>
                          <TableHead>ค่าพิมพ์ตามอัตรา (บาท)</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {model.brands.map((b) => (
                          <TableRow key={b.brand}>
                            <TableCell>{b.brand}</TableCell>
                            <TableCell>
                              {b.pages === null
                                ? "ไม่มีข้อมูล"
                                : formatNumber(b.pages)}
                            </TableCell>
                            <TableCell>
                              {b.rentalSatang === null
                                ? "—"
                                : formatMoney(b.rentalSatang / 100)}
                            </TableCell>
                            <TableCell>
                              {b.excessSatang === null
                                ? "—"
                                : formatMoney(b.excessSatang / 100)}
                            </TableCell>
                            <TableCell>
                              {b.expenseSatang === null
                                ? "ไม่มีข้อมูล"
                                : formatMoney(b.expenseSatang / 100)}
                            </TableCell>
                            <TableCell>
                              {b.usageCostSatang === null
                                ? "—"
                                : formatMoney(b.usageCostSatang / 100)}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    <p className="mt-2 text-sm text-muted-foreground">
                      RICOH สี 2.80 / ขาวดำ 0.80 · EPSON สี 2.50 / ขาวดำ 0.25
                      บาทต่อแผ่น · คำนวณเฉพาะแถวที่มียอดครบ ไม่รวมค่าเช่า
                      และแยกจากยอดตามชีตงบ
                    </p>
                  </div>
                  <details className="rounded-lg border border-border p-3">
                    <summary className="text-sm">
                      ดูรายการค่าใช้จ่าย {preview.draft.expenses.length} รายการ
                    </summary>
                    <div className="mt-3 overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>ยี่ห้อ / แถวต้นฉบับ</TableHead>
                            <TableHead>ทีม</TableHead>
                            <TableHead>รหัสโครงการ</TableHead>
                            <TableHead>ประเภท</TableHead>
                            <TableHead>จำนวนเงิน</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {preview.draft.expenses.map((r, i) => (
                            <TableRow key={i}>
                              <TableCell>
                                {r.brand} · {r.sourceSheet}!{r.sourceRow}
                              </TableCell>
                              <TableCell>{r.team}</TableCell>
                              <TableCell>{r.projectCode}</TableCell>
                              <TableCell>
                                {r.type === "RENTAL"
                                  ? "ค่าเช่า"
                                  : "ค่าส่วนเกิน"}
                              </TableCell>
                              <TableCell>
                                {r.amountSatang === null
                                  ? "ยังไม่มีข้อมูล"
                                  : formatMoney(r.amountSatang / 100)}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </details>
                  <Alert>
                    <AlertTitle>หมายเหตุที่ต้องตรวจสอบ</AlertTitle>
                    <AlertDescription>
                      <ul className="list-disc pl-5">
                        {preview.draft.warnings.map((w, i) => (
                          <li key={i}>{w}</li>
                        ))}
                      </ul>
                    </AlertDescription>
                  </Alert>
                  {preview.existing && (
                    <Alert>
                      <AlertTitle>เดือนนี้มีข้อมูลอยู่แล้ว</AlertTitle>
                      <AlertDescription>
                        ไฟล์เดิม: {preview.existing.sourceFile}{" "}
                        การยืนยันจะแทนที่ข้อมูลเฉพาะเดือนนี้
                        และเก็บฉบับเดิมในประวัติ
                      </AlertDescription>
                    </Alert>
                  )}
                  <FieldGroup>
                    <Field orientation="horizontal">
                      <Checkbox
                        id={`import-ack-${item.id}`}
                        checked={acknowledged}
                        disabled={busy || success}
                        onCheckedChange={(value) =>
                          setAcknowledged(value === true)
                        }
                      />
                      <FieldLabel htmlFor={`import-ack-${item.id}`}>
                        ยืนยันปี/เดือนที่เลือก
                        และยอมรับหมายเหตุหรือข้อมูลบางส่วนตามตัวอย่างนี้
                      </FieldLabel>
                    </Field>
                    {preview.existing && (
                      <Field orientation="horizontal">
                        <Checkbox
                          id={`import-replace-${item.id}`}
                          checked={replace}
                          disabled={busy || success}
                          onCheckedChange={(value) =>
                            setReplace(value === true)
                          }
                        />
                        <FieldLabel htmlFor={`import-replace-${item.id}`}>
                          ยืนยันแทนที่ข้อมูลเดิมของเดือนนี้
                        </FieldLabel>
                      </Field>
                    )}
                  </FieldGroup>
                  <Button
                    disabled={busy || !ready}
                    onClick={() => submit("confirm")}
                  >
                    <Check size={16} />
                    {busy
                      ? "กำลังบันทึก…"
                      : preview.existing
                        ? "ยืนยันแทนที่ข้อมูล"
                        : "ยืนยันนำเข้า"}
                  </Button>
                </CardContent>
              </Card>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </section>
    </Dialog.Root>
  );
}
