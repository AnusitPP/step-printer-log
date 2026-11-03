import type { BudgetAnalysisView } from "../domain/budget-analysis";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { Badge } from "@/shared/components/ui/badge";
import { Separator } from "@/shared/components/ui/separator";
import { formatMoney, formatPercent } from "@/shared/utils/format";

export function BudgetAnalysisCard({
  analysis,
}: {
  analysis: BudgetAnalysisView;
}) {
  const figures = [
    {
      label: `ใช้จ่ายแล้ว · ${analysis.monthsCovered} เดือน`,
      value: analysis.spent,
    },
    { label: "งบประมาณคงเหลือตามเอกสาร", value: analysis.remaining },
    {
      label: "กรอบงบรวม (คำนวณจากใช้แล้ว + คงเหลือ)",
      value: analysis.derivedBudget,
    },
    {
      label: "ใช้ได้ต่อเดือนโดยประมาณ (ตามข้อความเอกสาร)",
      value: analysis.reportedMonthlyAllowance,
    },
  ];
  return (
    <ChartCard
      id="budget-analysis"
      title="วิเคราะห์เพิ่มเติม · งบประมาณ 10 เดือน"
      description={analysis.sourceLabel}
      action={<Badge variant="outline">ข้อมูลประกอบปี 2569</Badge>}
    >
      <dl className="flex flex-col gap-3">
        {figures.map((item) => (
          <div key={item.label} className="rounded-lg bg-muted p-3">
            <dt className="text-xs leading-5 text-muted-foreground">
              {item.label}
            </dt>
            <dd className="mt-1 text-lg font-semibold tabular-nums">
              {formatMoney(item.value)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs leading-6 text-muted-foreground">
        เป็นภาพสถานะ {analysis.monthsCovered} เดือนตามเอกสาร
        ไม่ใช้แทนยอดค่าใช้จ่ายรวมจากตารางเปรียบเทียบที่มีค่าเช่า 12 เดือน
        ตัวเลขต่อเดือนเป็นค่าประมาณที่เอกสารระบุ
        ไม่ใช่ยอดคำนวณใหม่หรือยอดคงเหลือปัจจุบัน
      </p>
      <Separator className="my-5" />
      <h3 className="text-sm font-semibold">เหตุผลที่เอกสารอธิบาย</h3>
      <ul className="mt-3 flex list-disc flex-col gap-3 pl-4 text-xs leading-6">
        <li>
          ค่าพิมพ์โครงการ {formatMoney(analysis.projectPrintCostPrevious)} →{" "}
          {formatMoney(analysis.projectPrintCostCurrent)}
          {analysis.projectCostChange === null
            ? ""
            : ` (${formatPercent(analysis.projectCostChange)} คำนวณ)`}{" "}
          ขณะที่จำนวนโครงการลดจาก {analysis.projectsPrevious} เหลือ{" "}
          {analysis.projectsCurrent}
        </li>
        <li>{analysis.projectContext}</li>
        <li>
          EPSON เพิ่มจาก {analysis.epsonMachinesPrevious} เป็น{" "}
          {analysis.epsonMachinesCurrent} เครื่อง ค่าเช่า{" "}
          {analysis.monthsCovered} เดือน{" "}
          {formatMoney(analysis.epsonCurrentRental)} เทียบกับ{" "}
          {formatMoney(analysis.epsonPreviousRental)} ใน{" "}
          {analysis.epsonPreviousMonths} เดือนของปีก่อน
          จึงเป็นการเทียบคนละช่วงเวลา
        </li>
      </ul>
      <Separator className="my-5" />
      <h3 className="text-sm font-semibold">Action Plan ที่ระบุในเอกสาร</h3>
      <div className="mt-3 flex flex-col gap-4">
        {analysis.actions.map((action) => (
          <div key={action.title}>
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-medium">{action.title}</h4>
              <Badge variant="secondary">{action.status}</Badge>
            </div>
            <p className="mt-2 text-xs leading-6 text-muted-foreground">
              {action.description}
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              {action.sourceLabel}
            </p>
          </div>
        ))}
      </div>
    </ChartCard>
  );
}
