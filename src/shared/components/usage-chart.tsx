"use client";
import { useId } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceDot,
} from "recharts";
import { formatNumber } from "../utils/format";

export interface UsageChartRow {
  name: string;
  colorPages: number | null;
  bwPages: number | null;
}
function UnknownValueBar({cx, cy, offset, pattern, color, label}: {cx?: number; cy?: number; offset: number; pattern: string; color: string; label: string}) {
  if (cx === undefined || cy === undefined) return null;
  return <g data-missing-value={label} role="img" aria-label={`${label}: มีกราฟใน PDF แต่ไม่ระบุตัวเลข`}><title>{label}: ไม่ระบุตัวเลขใน PDF</title><rect x={cx + offset} y={cy - 36} width={8} height={36} fill={`url(#${pattern})`} stroke={color} strokeDasharray="2 2" /></g>;
}
export function UsageLegend() {
  return (
    <div className="flex gap-4 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-sm bg-chart-1" />
        สี
      </span>
      <span className="flex items-center gap-1.5">
        <i className="h-2.5 w-2.5 rounded-sm bg-chart-2" />
        ขาวดำ
      </span>
    </div>
  );
}
export function UsageChart({
  data,
  horizontal = false,
  printType = "all",
  height = 270,
  compact = false,
  showUnknownBars = false,
}: {
  data: UsageChartRow[];
  horizontal?: boolean;
  printType?: "all" | "color" | "bw";
  height?: number;
  compact?: boolean;
  showUnknownBars?: boolean;
}) {
  const patternId = useId().replaceAll(":", "");
  return (
    <div
      role="img"
      aria-label="กราฟเปรียบเทียบจำนวนแผ่นพิมพ์สีและขาวดำ ดูค่าทั้งหมดได้ในตารางข้อมูล"
      style={{ height, width: "100%", minWidth: 0 }}
    >
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          margin={{
            top: 5,
            right: 0,
            left: compact ? 0 : horizontal ? 4 : -15,
            bottom: 4,
          }}
          barGap={4}
        >
          <defs>{["color", "bw"].map((type,index) => <pattern key={type} id={`${patternId}-${type}`} width={6} height={6} patternUnits="userSpaceOnUse"><rect width={6} height={6} fill="var(--background)" /><path d="M-1 1 L1 -1 M0 6 L6 0 M5 7 L7 5" stroke={`var(--chart-${index + 1})`} strokeOpacity={0.65} strokeWidth={1.5} /></pattern>)}</defs>
          {!compact && (
            <CartesianGrid
              strokeDasharray="3 5"
              vertical={horizontal}
              horizontal={!horizontal}
              stroke="#ecece8"
            />
          )}
          <XAxis
            type={horizontal ? "number" : "category"}
            dataKey={horizontal ? undefined : "name"}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#626b75" }}
            tickFormatter={
              horizontal ? (v: number) => formatNumber(v) : undefined
            }
            minTickGap={5}
          />
          <YAxis
            hide={compact}
            type={horizontal ? "category" : "number"}
            dataKey={horizontal ? "name" : undefined}
            width={horizontal ? 70 : 65}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: "#626b75" }}
            tickFormatter={
              horizontal ? undefined : (v: number) => formatNumber(v)
            }
          />
          <Tooltip
            cursor={{ fill: "#f6f5f0" }}
            contentStyle={{
              borderRadius: 12,
              border: "1px solid #ecece8",
              fontSize: 12,
            }}
            formatter={(value) => `${formatNumber(Number(value))} แผ่น`}
          />
          {printType !== "bw" && (
            <Bar
              dataKey="colorPages"
              name="สี"
              fill="var(--chart-1)"
              radius={horizontal ? [0, 3, 3, 0] : [0, 0, 0, 0]}
              maxBarSize={horizontal ? 12 : 30}
              isAnimationActive={false}
            />
          )}
          {printType !== "color" && (
            <Bar
              dataKey="bwPages"
              name="ขาวดำ"
              fill="var(--chart-2)"
              radius={horizontal ? [0, 3, 3, 0] : [0, 0, 0, 0]}
              maxBarSize={horizontal ? 12 : 30}
              isAnimationActive={false}
            />
          )}
          {showUnknownBars && !horizontal && data.flatMap(row => ([
            {key: "color", value: row.colorPages, offset: -10, label: "สี", color: "var(--chart-1)", visible: printType !== "bw"},
            {key: "bw", value: row.bwPages, offset: 2, label: "ขาวดำ", color: "var(--chart-2)", visible: printType !== "color"},
          ]).filter(item => item.value === null && item.visible).map(item => <ReferenceDot key={`${row.name}-${item.key}`} x={row.name} y={0} shape={<UnknownValueBar offset={item.offset} pattern={`${patternId}-${item.key}`} color={item.color} label={`${row.name} ${item.label}`} />} />))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
