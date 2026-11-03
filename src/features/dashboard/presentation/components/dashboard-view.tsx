import { DashboardSourceSelect } from "./dashboard-source-select";
import { StatCard } from "./stat-card";
import {
  Files,
  Palette,
  Printer,
  Wallet,
  Info,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import type { DashboardViewModel } from "../../application/use-cases/get-dashboard";
import { ChartCard, EmptyState } from "@/shared/components/dashboard-parts";
import { formatNumber, formatMoney } from "@/shared/utils/format";
import { FiscalYearSelect } from "./fiscal-year-select";
import { MonthlyUsageCard } from "@/features/monthly-usage/presentation/monthly-usage-card";
import { PrinterUsageCard } from "@/features/printer-usage/presentation/printer-usage-card";
import { UsageCategoryCard } from "@/features/usage-category/presentation/usage-category-card";
import { TeamUsageCard } from "@/features/team-usage/presentation/team-usage-card";
import { ExpenseCard } from "@/features/expense/presentation/expense-card";
import { InsightRail } from "./insight-rail";
import { Badge } from "@/shared/components/ui/badge";
import { buttonVariants } from "@/shared/components/ui/button";
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@/shared/components/ui/alert";
import { Separator } from "@/shared/components/ui/separator";
import { BudgetAnalysisCard } from "@/features/budget-analysis/presentation/budget-analysis-card";
import {
  PrintCostReportCard,
  PrintCostValues,
} from "@/features/expense/presentation/print-cost-report-card";

export function DashboardView({ model }: { model: DashboardViewModel }) {
  const labels = [
    "พิมพ์ภายในองค์กรทั้งหมด",
    "ปริมาณการพิมพ์สี",
    "ปริมาณการพิมพ์ขาวดำ",
    "ค่าใช้จ่ายรวม (รวมค่าเช่า)",
  ];
  const icons = [Files, Palette, Printer, Wallet];
  return (
    <div className="dashboard-content">
      <div className="workspace-feed">
        <header id="overview" className="dashboard-heading">
          <div>
            <h1>Printer usage</h1>
            <p>
              ข้อมูล ณ {model.asOf}
              <br />
              ปีงบประมาณ {model.summary.fiscalYear} · {model.sourceLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <DashboardSourceSelect source="pdf" />
            <Link
              href="/printer/import"
              className={buttonVariants({ variant: "outline" })}
            >
              อัปโหลด Excel
            </Link>
            <Link href="/summary" className={buttonVariants()}>
              สรุปข้อมูล <ArrowUpRight data-icon="inline-end" size={16} />
            </Link>
            <FiscalYearSelect fiscalYear={model.summary.fiscalYear} />
          </div>
        </header>
        <div className="monthly-overview">
          <MonthlyUsageCard
            data={model.monthly}
            fiscalYear={model.summary.fiscalYear}
            external={model.externalMonthly}
            externalUnit={model.externalMonthlyUnit}
            sourceLabel={model.sectionSources.monthly}
          />
        </div>
        <div className="summary-title">
          <h2>ภาพรวมการพิมพ์ภายในองค์กร</h2>
          <span>ปี {model.summary.fiscalYear}</span>
        </div>
        <section aria-label="ตัวชี้วัดหลัก" className="kpi-list">
          {model.kpis.map((item, index) => {
            const Icon = icons[index];
            return (
              <StatCard
                key={labels[index]}
                label={labels[index]}
                value={
                  item.value === null
                    ? "—"
                    : index === 3
                      ? formatMoney(item.value)
                      : formatNumber(item.value)
                }
                unit={index === 3 ? "บาท" : "แผ่น"}
                change={item.change}
                icon={<Icon size={19} />}
                accent={index === 0}
              />
            );
          })}
        </section>
        <div className="my-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">สถิติการใช้งาน</h2>
            <Badge variant="outline">
              ปีงบประมาณ {model.summary.fiscalYear}
            </Badge>
          </div>
          <a
            href="#data-notes"
            className="flex items-center gap-1 text-[11px] text-muted-foreground"
          >
            ดูหมายเหตุจากต้นฉบับ <ArrowUpRight size={13} />
          </a>
        </div>
        <div className="feed-section">
          <PrinterUsageCard
            data={model.printers}
            costs={model.printerCosts}
            sourceLabel={model.sectionSources.printers}
            pagesGap={model.reconciliation.printerPagesGap}
            costTotal={model.reconciliation.printerCostTotal}
            costGap={model.reconciliation.printerCostGap}
          />
        </div>
        <div className="feed-section">
          <UsageCategoryCard
            data={model.categories}
            sourceLabel={model.sectionSources.categories}
            pagesGap={model.reconciliation.categoryPagesGap}
          />
          <TeamUsageCard
            key={model.summary.fiscalYear}
            teams={model.teams}
            fiscalYear={model.summary.fiscalYear}
            sourceLabel={model.sectionSources.teams}
          />
        </div>
        <div id="expenses" className="feed-section expense-details scroll-mt-6">
          <PrintCostReportCard
            report={model.printCosts}
            fiscalYear={model.summary.fiscalYear}
          />
          {model.expense ? (
            <ExpenseCard
              comparison={model.expenseComparison}
              selected={model.expense}
            />
          ) : (
            <ChartCard
              id="expense-total"
              title={`ค่าใช้จ่ายรวม · ${model.summary.fiscalYear}`}
              description={model.sourceLabel}
            >
              <EmptyState
                title="ไม่มีข้อมูลค่าใช้จ่ายรวมพร้อมค่าเช่า"
                description={`${model.sourceLabel} รายงานค่าพิมพ์ไว้ด้านบน แต่ไม่มีค่าเช่าหรือยอดรวมพร้อมค่าเช่า จึงไม่คำนวณแทนและไม่ดึงตารางหน้า 5 มารวม`}
              />
            </ChartCard>
          )}
        </div>
        {model.supplementaryAnalysis && (
          <div className="feed-section">
            <BudgetAnalysisCard analysis={model.supplementaryAnalysis} />
          </div>
        )}
        <Alert role="note" id="data-notes" className="mt-6 scroll-mt-6">
          <Info />
          <AlertTitle>หมายเหตุและคุณภาพข้อมูล</AlertTitle>
          <AlertDescription>
            <p>
              ข้อมูลจากเอกสารประชุม ICT Committee ครั้งที่ 1/2570 ·
              แสดงตัวเลขที่อ่านได้จากต้นฉบับเท่านั้น · ค่าร้อยละใน KPI
              คำนวณจากยอดสรุปที่รายงาน โดยช่วงข้อมูลของแต่ละปีอาจไม่เท่ากัน
            </p>
            <p>
              ยอดสรุปหลักเป็นปริมาณพิมพ์ภายในองค์กรเท่านั้น
              ข้อมูลภายนอกและตารางเปรียบเทียบจะแสดงแยกพร้อมแหล่งอ้างอิง
            </p>
            <ul className="mt-3 flex list-disc flex-col gap-2 pl-4">
              {model.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
              {model.expense && (
                <li>
                  หน้า 5: ยอดค่าใช้จ่ายปี {model.expense.fiscalYear} รายงาน{" "}
                  {formatMoney(model.expense.totalCost)} แต่ผลรวมรายการเท่ากับ{" "}
                  {formatMoney(model.expense.calculatedCost)} ต่างกัน{" "}
                  {formatMoney(model.expense.difference)}
                </li>
              )}
            </ul>
          </AlertDescription>
        </Alert>
        <Separator className="mt-7" />
        <footer className="flex flex-wrap justify-between gap-2 py-5 text-[10px] text-muted-foreground">
          <span>IQI Print · Organization dashboard</span>
          <span>แหล่งข้อมูล: ICT Committee · แยกข้อมูลภายใน/ภายนอก</span>
        </footer>
      </div>
      {model.expense ? (
        <InsightRail expense={model.expense} />
      ) : (
        <aside className="insight-rail">
          <h2>ค่าพิมพ์ปี {model.summary.fiscalYear}</h2>
          <p className="rail-subtitle">{model.sourceLabel}</p>
          <div className="mt-6">
            <PrintCostValues report={model.printCosts} />
          </div>
          <p className="monthly-note">
            {model.printCosts.sourceLabel} · แยกจากค่าเช่า
            ซึ่งไม่ระบุในชุดข้อมูลนี้
          </p>
        </aside>
      )}
    </div>
  );
}
