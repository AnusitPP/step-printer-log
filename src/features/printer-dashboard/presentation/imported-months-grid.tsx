"use client";
import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Clock } from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/shared/components/ui/card";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/shared/components/ui/select";
import { Badge } from "@/shared/components/ui/badge";
import { Button, buttonVariants } from "@/shared/components/ui/button";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { fiscalMonths } from "../domain/monthly-import";
import type { ImportHistory } from "./import-queue";

export function ImportedMonthsGrid({
  imports,
  currentYear,
  busy,
  onDelete,
}: {
  imports: ImportHistory[];
  currentYear: number;
  busy: boolean;
  onDelete: (record: ImportHistory) => void;
}) {
  const [year, setYear] = useState(String(currentYear));
  const years = [
    ...new Set([
      2568,
      2569,
      currentYear,
      ...imports.map((record) => record.fiscalYear),
    ]),
  ].sort((a, b) => b - a);
  const selected = imports.filter(
    (record) => record.fiscalYear === Number(year),
  );
  return (
    <section
      aria-label="ข้อมูลรายเดือนตามปีงบประมาณ"
      className="flex min-w-0 flex-col gap-4"
    >
      <div>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <CardTitle>ข้อมูลรายเดือนตามปีงบประมาณ</CardTitle>
            <CardDescription className="mt-2">
              อัปโหลดแล้ว {selected.length}/12 เดือน · ตุลาคม–กันยายน
            </CardDescription>
          </div>
          <Field className="w-full sm:w-48">
            <FieldLabel>ปีงบประมาณ</FieldLabel>
            <Select value={year} onValueChange={setYear}>
              <SelectTrigger aria-label="ปีงบประมาณที่แสดง">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {years.map((value) => (
                    <SelectItem key={value} value={String(value)}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
        </div>
      </div>
      <div>
        <div
          className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4"
          role="group"
          aria-label={`สถานะข้อมูลรายเดือน ปีงบประมาณ ${year}`}
        >
          {fiscalMonths.map((month, index) => {
            const record = selected.find(
              (row) => row.fiscalMonth === index + 1,
            );
            const calendarYear = Number(year) - (index < 3 ? 1 : 0);
            return (
              <Card
                className="rounded-xl shadow-none"
                key={month}
                role="region"
                aria-label={`${month} ปีงบประมาณ ${year}`}
              >
                <CardHeader className="p-4 pb-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>{month}</CardTitle>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {calendarYear}
                      </p>
                    </div>
                    <Badge variant={record ? "default" : "outline"}>
                      {record ? (
                        <CheckCircle2 aria-hidden="true" />
                      ) : (
                        <Clock aria-hidden="true" />
                      )}
                      {record ? "อัปโหลดแล้ว" : "ยังไม่มีข้อมูล"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex flex-1 flex-col gap-3 p-4 pt-0">
                  {record ? (
                    <>
                      <p className="break-all text-sm">{record.sourceFile}</p>
                      <p className="text-xs text-muted-foreground">
                        นำเข้าเมื่อ{" "}
                        <time dateTime={record.importedAt}>
                          {new Date(record.importedAt).toLocaleString("th-TH", {
                            timeZone: "Asia/Bangkok",
                          })}
                        </time>
                      </p>
                      <div className="mt-auto flex flex-wrap gap-2">
                        <Link
                          className={buttonVariants({
                            variant: "outline",
                            size: "sm",
                          })}
                          href={`/dashboard?source=monthly&year=${year}&mode=range&from=${index + 1}&to=${index + 1}`}
                        >
                          ดูข้อมูล
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={() => onDelete(record)}
                          aria-label={`ลบข้อมูล ${month} ปีงบประมาณ ${year}`}
                        >
                          ลบข้อมูล
                        </Button>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      รออัปโหลดไฟล์ของเดือนนี้
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
