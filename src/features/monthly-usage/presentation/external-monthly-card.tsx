"use client";
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ExternalMonthlyUsage } from "../domain/monthly-usage";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { Badge } from "@/shared/components/ui/badge";
import {
  Table,
  TableCaption,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
} from "@/shared/components/ui/table";
import { formatNumber } from "@/shared/utils/format";

export function ExternalMonthlyCard({
  data,
  sourceLabel,
  unit,
}: {
  data: ExternalMonthlyUsage[];
  sourceLabel: string;
  unit: string | null;
}) {
  return (
    <ChartCard
      id="monthly"
      title="ยอดพิมพ์ภายนอกรายเดือน"
      description={`${sourceLabel} · เดือน 1–8 ตามต้นฉบับ`}
      action={<Badge variant="outline">ภายนอกองค์กร</Badge>}
    >
      <div
        className="h-40 w-full"
        role="img"
        aria-label="กราฟยอดพิมพ์ภายนอก เดือน 1 ถึง 8 ดูค่าครบในตารางข้อมูล"
      >
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            data={data}
            margin={{ top: 8, right: 0, bottom: 4, left: 0 }}
          >
            <XAxis
              dataKey="period"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: "var(--muted-foreground)" }}
            />
            <YAxis hide />
            <Tooltip
              formatter={(value) => formatNumber(Number(value))}
              contentStyle={{ borderRadius: 10, fontSize: 12 }}
            />
            <Bar
              dataKey="value"
              name="ยอดตามกราฟ"
              fill="var(--chart-1)"
              maxBarSize={35}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="monthly-note">
        {unit
          ? `หน่วย: ${unit}`
          : "กราฟต้นฉบับไม่ระบุหน่วย จึงไม่ตีความเป็นแผ่นหรือบาท"}{" "}
        · ไม่แยกสี/ขาวดำ และไม่รวมกับยอดพิมพ์ภายใน
      </p>
      <details className="mt-3 text-xs">
        <summary className="cursor-pointer text-muted-foreground">
          ดูตารางข้อมูล · ภายนอกรายเดือน
        </summary>
        <Table>
          <TableCaption className="sr-only">
            ยอดพิมพ์ภายนอกตามกราฟ ไม่ระบุหน่วย
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>ช่วงตามต้นฉบับ</TableHead>
              <TableHead>ยอดตามกราฟ</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item) => (
              <TableRow key={item.periodOrder}>
                <TableHead scope="row">{item.period}</TableHead>
                <TableCell>{formatNumber(item.value)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </details>
    </ChartCard>
  );
}
