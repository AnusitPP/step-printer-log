import type {
  MonthlyUsage,
  ExternalMonthlyUsage,
} from "../domain/monthly-usage";
import { ChartCard, EmptyState } from "@/shared/components/dashboard-parts";
import { UsageChart, UsageLegend } from "@/shared/components/usage-chart";
import { UsageTable } from "@/shared/components/usage-table";
import { ExternalMonthlyCard } from "./external-monthly-card";

export function MonthlyUsageCard({
  data,
  fiscalYear,
  external,
  externalUnit,
  sourceLabel,
}: {
  data: MonthlyUsage[];
  fiscalYear: number;
  external: ExternalMonthlyUsage[];
  externalUnit: string | null;
  sourceLabel: string;
}) {
  const rows = data.map((item) => ({ ...item, name: item.month }));
  if (external.length && !rows.length)
    return (
      <ExternalMonthlyCard
        data={external}
        unit={externalUnit}
        sourceLabel={sourceLabel}
      />
    );
  return (
    <ChartCard
      id="monthly"
      title="พิมพ์ภายในรายเดือน · สี/ขาวดำ"
      description={`${sourceLabel} · แผ่น · ปีงบประมาณ ${fiscalYear}`}
      action={<UsageLegend />}
    >
      {rows.length ? (
        <>
          <UsageChart data={rows} height={125} compact showUnknownBars />
          <div className="monthly-note">
            แท่งลายโปร่ง = มีกราฟแต่ไม่ระบุตัวเลขใน PDF ความสูงเป็นสัญลักษณ์ ไม่ใช่ยอดจริงหรือศูนย์ · ยังไม่มีข้อมูล
            ก.ย.
          </div>
          <UsageTable data={rows} label="รายเดือน" />
        </>
      ) : (
        <EmptyState description="ยังไม่มีชุดตัวเลขรายเดือนที่ยืนยันได้สำหรับปีที่เลือก" />
      )}
    </ChartCard>
  );
}
