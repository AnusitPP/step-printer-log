"use client";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
} from "@/shared/components/ui/table";
import {
  BarChart,
  Bar,
  CartesianGrid,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import type { ExpenseSummary } from "../domain/expense";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { formatMoney, formatNumber } from "@/shared/utils/format";

export function ExpenseCard({
  comparison,
  selected,
}: {
  comparison: ExpenseSummary[];
  selected: ExpenseSummary;
}) {
  return (
    <ChartCard
      id="expense-comparison"
      title="เปรียบเทียบค่าใช้จ่าย"
      description="ตารางเปรียบเทียบใน PDF หน้า 5 · ชุดข้อมูลปี 2569 · หน่วยเป็นบาท"
      action={
        <span className="rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
          ตามยอดที่รายงานใน PDF
        </span>
      }
    >
      <div className="grid gap-6">
        <div>
          <div className="mb-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
            <span>
              <i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-chart-1" />
              ค่าเช่า
            </span>
            <span>
              <i className="mr-2 inline-block h-2.5 w-2.5 rounded-sm bg-chart-2" />
              ค่าพิมพ์
            </span>
          </div>
          <div
            className="h-64 w-full"
            role="img"
            aria-label="กราฟเปรียบเทียบค่าเช่าและค่าพิมพ์ ดูตัวเลขในตารางข้างเคียง"
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart data={comparison} margin={{ left: -10, right: 10 }}>
                <CartesianGrid
                  vertical={false}
                  strokeDasharray="3 5"
                  stroke="#ecece8"
                />
                <XAxis
                  dataKey="fiscalYear"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => formatNumber(Number(v))}
                />
                <Tooltip
                  formatter={(v) => formatMoney(Number(v))}
                  contentStyle={{ borderRadius: 12, fontSize: 12 }}
                />
                <Bar
                  dataKey="rentalCost"
                  name="ค่าเช่า"
                  fill="var(--chart-1)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={35}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="printCost"
                  name="ค่าพิมพ์"
                  fill="var(--chart-2)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={35}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="overflow-x-auto">
          <Table className="expense-table">
            <TableCaption className="sr-only">
              ค่าใช้จ่ายเปรียบเทียบสองปี
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead scope="col">รายการค่าใช้จ่าย</TableHead>
                {comparison.map((item) => (
                  <TableHead key={item.fiscalYear} scope="col">
                    {item.fiscalYear}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(
                [
                  ["ค่าเช่าเครื่องพิมพ์", "rentalCost"],
                  ["ค่าพิมพ์พนักงาน", "employeePrintCost"],
                  ["ค่าพิมพ์โครงการ", "projectPrintCost"],
                  ["ค่าพิมพ์รวม (คำนวณ)", "printCost"],
                  ["ผลรวมรายการ (คำนวณ)", "calculatedCost"],
                  ["ยอดรวมที่รายงานใน PDF", "totalCost"],
                  ["ส่วนต่างรายการ − ยอดรายงาน", "difference"],
                ] as const
              ).map(([label, key]) => (
                <TableRow
                  key={key}
                  className={key === "totalCost" ? "reported-total" : ""}
                >
                  <TableHead scope="row">{label}</TableHead>
                  {comparison.map((item) => (
                    <TableCell key={item.fiscalYear}>
                      {formatMoney(item[key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
      <div className="mt-5 border-t border-border pt-5">
        <h3 className="mb-3 text-xs font-semibold">
          รายละเอียดค่าเช่า · {selected.fiscalYear} · 12 เดือน
        </h3>
        <div className="grid gap-3">
          {selected.rental.map((item) => (
            <div
              className="flex items-center justify-between rounded-xl bg-muted/70 px-4 py-3"
              key={item.printerName}
            >
              <div>
                <p className="text-xs font-semibold">{item.printerName}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  {item.machines} เครื่อง
                </p>
              </div>
              <span className="text-sm font-semibold tabular-nums">
                {item.amount === 0
                  ? "ยังไม่มีค่าใช้จ่าย"
                  : formatMoney(item.amount)}
              </span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
          หน้า 5 ระบุพนักงานสำหรับค่าใช้จ่าย {selected.employeeCount} คน ·
          ยอดรวมที่รายงานไม่เท่ากับผลรวมรายการ จึงแสดงแยกกันโดยไม่ปรับต้นฉบับ
        </p>
      </div>
    </ChartCard>
  );
}
