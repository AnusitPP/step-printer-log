"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Dialog } from "radix-ui";
import { CalendarDays, X } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectGroup,
  SelectItem,
} from "@/shared/components/ui/select";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";
import { Field, FieldLabel } from "@/shared/components/ui/field";
import { fiscalMonths } from "../domain/monthly-import";
import { cn } from "@/shared/lib/utils";
type Mode = "month" | "range" | "year" | "all" | "compare";
export function PeriodCalendarFilter({
  year,
  from,
  to,
  mode,
  years,
  months,
}: {
  year: number;
  from: number;
  to: number;
  mode: "year" | "range" | "compare";
  months?: number[];
  years: number[];
}) {
  const router = useRouter();
  const initialMode: Mode =
    mode === "compare"
      ? "compare"
      : from === 1 && to === 12
        ? "all"
        : from === to
          ? "month"
          : mode;
  const [open, setOpen] = useState(false),
    [draftYear, setYear] = useState(String(year)),
    [draftMode, setMode] = useState<Mode>(initialMode),
    [start, setStart] = useState(from),
    [end, setEnd] = useState(to),
    [pickingEnd, setPickingEnd] = useState(false),
    [compared, setCompared] = useState<number[]>(months ?? []);
  function changeOpen(next: boolean) {
    if (next) {
      setYear(String(year));
      setMode(initialMode);
      setStart(from);
      setEnd(to);
      setPickingEnd(false);
      setCompared(months ?? []);
    }
    setOpen(next);
  }
  function chooseMonth(month: number) {
    if (draftMode === "compare") {
      setCompared((current) =>
        current.includes(month)
          ? current.filter((value) => value !== month)
          : [...current, month].sort((a, b) => a - b),
      );
    } else if (draftMode === "month") {
      setStart(month);
      setEnd(month);
    } else if (draftMode === "year") {
      setStart(1);
      setEnd(month);
    } else if (draftMode === "range") {
      if (!pickingEnd) {
        setStart(month);
        setEnd(month);
        setPickingEnd(true);
      } else {
        setStart(Math.min(start, month));
        setEnd(Math.max(start, month));
        setPickingEnd(false);
      }
    }
  }
  const label =
    draftMode === "compare"
      ? compared.length
        ? `เทียบ ${compared.map((month) => fiscalMonths[month - 1]).join(", ")} · ปีงบ ${draftYear}`
        : "กดเลือกเดือนที่ต้องการเทียบ เลือกเว้นเดือนได้ และกดซ้ำเพื่อยกเลิก"
      : `${fiscalMonths[start - 1]}${start === end ? "" : `–${fiscalMonths[end - 1]}`} · ปีงบ ${draftYear}`;
  return (
    <Dialog.Root open={open} onOpenChange={changeOpen}>
      <Dialog.Trigger asChild>
        <Button variant="outline">
          <CalendarDays size={16} data-icon="inline-start" />
          แสดงข้อมูล
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-foreground/40" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 flex-col gap-5 overflow-y-auto rounded-2xl border border-border bg-background p-5 text-foreground shadow-lg outline-none">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="text-lg font-semibold">
                เลือกช่วงข้อมูล
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                เลือกเดือนบนปฏิทิน · ปีงบเริ่มตุลาคมถึงกันยายน
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button variant="ghost" size="sm" aria-label="ปิดตัวเลือกข้อมูล">
                <X size={18} />
              </Button>
            </Dialog.Close>
          </div>
          <Field>
            <FieldLabel>ปีงบประมาณ</FieldLabel>
            <Select
              value={draftYear}
              onValueChange={(value) => {
                setYear(value);
                setPickingEnd(false);
              }}
            >
              <SelectTrigger aria-label="ปีงบประมาณ">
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
          <ToggleGroup
            type="single"
            value={draftMode}
            onValueChange={(value) => {
              if (
                value !== "month" &&
                value !== "range" &&
                value !== "year" &&
                value !== "all" &&
                value !== "compare"
              )
                return;
              setMode(value);
              setPickingEnd(false);
              if (value === "all") {
                setStart(1);
                setEnd(12);
              } else if (value === "year") setStart(1);
              else if (value === "month") setStart(end);
            }}
            variant="outline"
            spacing={2}
            aria-label="รูปแบบช่วงข้อมูล"
            className="flex-wrap"
          >
            <ToggleGroupItem value="month">เดือนเดียว</ToggleGroupItem>
            <ToggleGroupItem value="range">ช่วงเดือน</ToggleGroupItem>
            <ToggleGroupItem value="year">ปีงบถึงเดือน</ToggleGroupItem>
            <ToggleGroupItem value="all">ทั้งหมด</ToggleGroupItem>
            <ToggleGroupItem value="compare">เทียบเดือน</ToggleGroupItem>
          </ToggleGroup>
          <div
            className="grid grid-cols-3 gap-2"
            role="group"
            aria-label="ปฏิทินเลือกเดือน"
          >
            {fiscalMonths.map((month, index) => {
              const value = index + 1,
                selected =
                  draftMode === "compare"
                    ? compared.includes(value)
                    : value >= start && value <= end;
              const calendarYear = Number(draftYear) - (value <= 3 ? 1 : 0);
              return (
                <Button
                  key={month}
                  variant={selected ? "default" : "outline"}
                  className={cn(
                    "h-auto min-h-16 flex-col gap-1 px-2 py-3 disabled:opacity-100",
                    selected && "ring-1 ring-primary",
                  )}
                  aria-label={`${month} ${calendarYear}`}
                  aria-pressed={selected}
                  disabled={draftMode === "all"}
                  onClick={() => chooseMonth(value)}
                >
                  <span>{month}</span>
                  <span className="text-xs opacity-70">{calendarYear}</span>
                </Button>
              );
            })}
          </div>
          <p role="status" className="rounded-lg bg-muted p-3 text-sm">
            {pickingEnd ? "เลือกเดือนสิ้นสุดอีกครั้ง" : label}
          </p>
          <div className="flex justify-end gap-2">
            <Dialog.Close asChild>
              <Button variant="outline">ยกเลิก</Button>
            </Dialog.Close>
            <Button
              disabled={
                pickingEnd || (draftMode === "compare" && !compared.length)
              }
              onClick={() => {
                router.push(
                  draftMode === "compare"
                    ? `/dashboard?source=monthly&year=${draftYear}&mode=compare&months=${compared.join(",")}`
                    : `/dashboard?source=monthly&year=${draftYear}&mode=${draftMode === "year" || draftMode === "all" ? "year" : "range"}&from=${start}&to=${end}`,
                );
                setOpen(false);
              }}
            >
              แสดงข้อมูลตามช่วง
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
