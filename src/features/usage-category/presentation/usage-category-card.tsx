import { Users, FolderOpen } from "lucide-react";
import type { UsageCategory } from "../domain/usage-category";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { UsageLegend } from "@/shared/components/usage-chart";
import { formatNumber } from "@/shared/utils/format";
export function UsageCategoryCard({
  data,
  sourceLabel,
  pagesGap,
}: {
  data: (UsageCategory & { totalPages: number })[];
  sourceLabel: string;
  pagesGap: number;
}) {
  return (
    <ChartCard
      id="categories"
      title="ประเภทการใช้งาน"
      description={`${sourceLabel} · พนักงาน/โครงการ · ไม่รวมภายนอก`}
      action={<UsageLegend />}
    >
      <div className="space-y-5">
        {data.map((item) => {
          const Icon = item.category === "employee" ? Users : FolderOpen;
          return (
            <div
              key={item.category}
              className="rounded-xl border border-border p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-muted p-2 text-stone-500">
                    <Icon size={18} />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold">{item.label}</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatNumber(item.count)} {item.unit}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <strong className="text-lg tabular-nums">
                    {formatNumber(item.totalPages)}
                  </strong>
                  <p className="text-[10px] text-muted-foreground">
                    แผ่นทั้งหมด
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-3 text-xs">
                <div>
                  <span className="text-muted-foreground">พิมพ์สี</span>
                  <p className="mt-1 font-semibold text-yellow-800">
                    {formatNumber(item.colorPages)} แผ่น
                  </p>
                </div>
                <div>
                  <span className="text-muted-foreground">ขาวดำ</span>
                  <p className="mt-1 font-semibold">
                    {formatNumber(item.bwPages)} แผ่น
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        {pagesGap === 0
          ? "ผลรวมพนักงานและโครงการตรงกับยอดสรุปภายในองค์กร"
          : `ผลรวมพนักงาน/โครงการ − ยอดสรุปภายใน = ${formatNumber(pagesGap)} แผ่น จึงไม่ใช้แทนยอดสรุป`}
      </p>
    </ChartCard>
  );
}
