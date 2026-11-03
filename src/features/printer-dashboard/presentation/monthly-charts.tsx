"use client";
import { useState } from "react";
import type { getMonthlyDashboard } from "../application/get-monthly-dashboard";
import { ChartCard, EmptyState } from "@/shared/components/dashboard-parts";
import { UsageChart, UsageLegend } from "@/shared/components/usage-chart";
import { UsageTable } from "@/shared/components/usage-table";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/shared/components/ui/table";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { formatMoney, formatNumber } from "@/shared/utils/format";
type Model = Awaited<ReturnType<typeof getMonthlyDashboard>>;

export function MonthlyUsageOverview({ model }: { model: Model }) {
  const rows = model.months.map((row) => ({ ...row, name: row.label }));
  return (
    <div className="monthly-overview">
      <ChartCard
        descriptionAsHint
        id="monthly"
        title={
          model.selectedMonths
            ? "เทียบการพิมพ์รายเดือน · สี/ขาวดำ"
            : "พิมพ์ภายในรายเดือน · สี/ขาวดำ"
        }
        description={`Excel รายเดือน · แผ่น · ปีงบประมาณ ${model.fiscalYear} · ${model.selectedMonths ? "กราฟเทียบเฉพาะเดือนที่เลือก การ์ดด้านบนเป็นยอดรวมของเดือนเหล่านี้ · " : ""}แสดง Print + Copy ตามข้อมูลที่นำเข้า · เดือนหรือประเภทที่ไม่มีตัวเลขจะเว้นว่าง ไม่แทนด้วยศูนย์`}
        action={<UsageLegend />}
      >
        <UsageChart data={rows} height={125} compact />
        <UsageTable data={rows} label="รายเดือน" />
      </ChartCard>
    </div>
  );
}

export function MonthlyBreakdownCharts({ model }: { model: Model }) {
  const [type, setType] = useState<"all" | "color" | "bw">("all");
  const [team, setTeam] = useState("all");
  const printers = model.brands.map((row) => ({ ...row, name: row.brand }));
  const teams = model.teams
    .filter((row) => team === "all" || row.team === team)
    .map((row) => ({ ...row, name: row.team }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <div className="feed-section">
        <ChartCard
          descriptionAsHint
          id="printers"
          title="การใช้งานแยกเครื่องพิมพ์"
          description="Excel รายเดือน · แผ่น · รวมตามยี่ห้อ EPSON/RICOH ในช่วงที่เลือก · ข้อมูลที่ยังไม่มีจะแจ้งไว้ในตาราง โดยไม่แทนด้วยศูนย์"
          action={<UsageLegend />}
        >
          <UsageChart data={printers} height={230} />
          <UsageTable data={printers} label="เครื่องพิมพ์" />
        </ChartCard>
      </div>
      <div className="feed-section">
        <ChartCard
          descriptionAsHint
          id="teams"
          title={`ยอดการใช้งานรายทีม · ปีงบ ${model.fiscalYear}`}
          description={`Excel รายเดือน · ปี ${model.fiscalYear} · เฉพาะทีมที่ระบุในไฟล์ ไม่จับคู่ผู้ใช้ RICOH เป็นทีมอัตโนมัติ`}
          action={
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <i className="size-2.5 rounded-sm bg-chart-2" />
                ขาวดำ
              </span>
              <span className="flex items-center gap-1.5">
                <i className="size-2.5 rounded-sm bg-chart-1" />
                สี
              </span>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup
              type="single"
              value={type}
              onValueChange={(v) => {
                if (v === "all" || v === "color" || v === "bw") setType(v);
              }}
              variant="outline"
              size="sm"
              aria-label="ประเภทการพิมพ์รายทีม"
            >
              <ToggleGroupItem value="all">ทั้งหมด</ToggleGroupItem>
              <ToggleGroupItem value="color">สี</ToggleGroupItem>
              <ToggleGroupItem value="bw">ขาวดำ</ToggleGroupItem>
            </ToggleGroup>
            <Select value={team} onValueChange={setTeam}>
              <SelectTrigger aria-label="ทีม" size="sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">ทุกทีม</SelectItem>
                  {model.teams.map((row) => (
                    <SelectItem key={row.team} value={row.team}>
                      {row.team}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>
          {teams.some(
            (row) => row.bwPages !== null || row.colorPages !== null,
          ) ? (
            <>
              <div
                className="overflow-x-auto"
                role="region"
                aria-label="กราฟยอดใช้งานรายทีม เลื่อนแนวนอนเพื่อดูทุกทีม"
                tabIndex={0}
              >
                <div
                  style={{
                    minWidth: Math.max(440, teams.length * 44),
                    height: 340,
                  }}
                  role="img"
                  aria-label="กราฟแท่งรายทีม ขาวดำสีเทาและสีเหลือง หน่วยแผ่น"
                >
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart
                      data={teams}
                      margin={{ top: 20, right: 10, left: 0, bottom: 65 }}
                      barGap={2}
                    >
                      <CartesianGrid vertical={false} stroke="var(--border)" />
                      <XAxis
                        dataKey="name"
                        interval={0}
                        angle={-45}
                        textAnchor="end"
                        height={65}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        width={65}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                        tickFormatter={(value) => formatNumber(Number(value))}
                        tick={{ fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(value) =>
                          `${formatNumber(Number(value))} แผ่น`
                        }
                        cursor={{ fill: "var(--muted)" }}
                      />
                      {type !== "color" && (
                        <Bar
                          dataKey="bwPages"
                          name="ขาวดำ"
                          fill="var(--chart-2)"
                          maxBarSize={20}
                          isAnimationActive={false}
                        />
                      )}
                      {type !== "bw" && (
                        <Bar
                          dataKey="colorPages"
                          name="สี"
                          fill="var(--chart-1)"
                          maxBarSize={20}
                          isAnimationActive={false}
                        />
                      )}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
              <UsageTable data={teams} label="รายทีม" />
            </>
          ) : (
            <EmptyState description="ยังไม่มีตัวเลขการพิมพ์รายทีมในช่วงที่เลือก" />
          )}
        </ChartCard>
      </div>
    </>
  );
}

export function MonthlyExpenseChart({ model }: { model: Model }) {
  const rows = model.months.map((row) => ({
    ...row,
    rental: row.rentalSatang === null ? null : row.rentalSatang / 100,
    excess: row.excessSatang === null ? null : row.excessSatang / 100,
  }));
  const money = (n: number | null) => (n === null ? "—" : formatMoney(n / 100));
  return (
    <div className="feed-section expense-details">
      <ChartCard
        descriptionAsHint
        id="expenses"
        title="ค่าใช้จ่ายรายเดือน"
        description="บาทตามชีตงบ · แยกค่าเช่าและค่าส่วนเกินในช่วงที่เลือก ไม่ใช่ค่าพิมพ์คำนวณตามอัตรา"
        action={
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span>
              <i className="mr-2 inline-block size-2.5 rounded-sm bg-chart-1" />
              ค่าเช่า
            </span>
            <span>
              <i className="mr-2 inline-block size-2.5 rounded-sm bg-chart-2" />
              ค่าส่วนเกิน
            </span>
          </div>
        }
      >
        <div
          className="h-64 min-w-0"
          role="img"
          aria-label="กราฟค่าเช่าและค่าส่วนเกินรายเดือน ดูตัวเลขในตารางข้อมูล"
        >
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={rows}>
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 5"
                stroke="var(--border)"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11 }}
              />
              <YAxis
                width={70}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11 }}
              />
              <Tooltip formatter={(v) => `${formatMoney(Number(v))} บาท`} />
              <Bar
                dataKey="rental"
                name="ค่าเช่า"
                fill="var(--chart-1)"
                maxBarSize={30}
                isAnimationActive={false}
              />
              <Bar
                dataKey="excess"
                name="ค่าส่วนเกิน"
                fill="var(--chart-2)"
                maxBarSize={30}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <details className="mt-4 border-t border-border pt-3 text-xs">
          <summary className="cursor-pointer text-muted-foreground">
            ดูตารางข้อมูล · ค่าใช้จ่ายรายเดือน
          </summary>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>เดือน</TableHead>
                  <TableHead>สถานะ</TableHead>
                  <TableHead>ค่าเช่า</TableHead>
                  <TableHead>ค่าส่วนเกิน</TableHead>
                  <TableHead>รวมค่าใช้จ่าย</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {model.months.map((row) => (
                  <TableRow key={row.month}>
                    <TableCell>{row.label}</TableCell>
                    <TableCell>
                      {row.imported ? "นำเข้าแล้ว" : "ยังไม่มีข้อมูล"}
                    </TableCell>
                    <TableCell>{money(row.rentalSatang)}</TableCell>
                    <TableCell>{money(row.excessSatang)}</TableCell>
                    <TableCell>{money(row.expenseSatang)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </details>
      </ChartCard>
    </div>
  );
}
