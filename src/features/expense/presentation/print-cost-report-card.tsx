import type { PrintCostReport } from "../domain/expense";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { formatMoney } from "@/shared/utils/format";

export function PrintCostValues({ report }: { report: PrintCostReport }) {
  return (
    <dl className="flex flex-col gap-4">
      {[
        { label: "ค่าพิมพ์ภายในองค์กร", value: report.internal },
        { label: "ค่าพิมพ์ภายนอกองค์กร", value: report.external },
      ].map((item) => (
        <div key={item.label} className="rounded-lg bg-muted p-3">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="mt-2 text-lg font-semibold tabular-nums">
            {item.value === null
              ? "ไม่ระบุในชุดข้อมูลนี้"
              : formatMoney(item.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PrintCostReportCard({
  report,
  fiscalYear,
}: {
  report: PrintCostReport;
  fiscalYear: number;
}) {
  return (
    <ChartCard
      id="print-costs"
      title={`ค่าพิมพ์ที่รายงาน · ${fiscalYear}`}
      description={`${report.sourceLabel} · บาท · แยกภายใน/ภายนอก`}
    >
      <PrintCostValues report={report} />
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        ค่าพิมพ์นี้ไม่ใช่ค่าใช้จ่ายรวมพร้อมค่าเช่า ไม่ใช้แทนยอดรวม
        และไม่รวมยอดภายนอกเข้ากับปริมาณพิมพ์ภายใน
      </p>
    </ChartCard>
  );
}
