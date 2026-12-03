"use client";
import { InfoHint } from "@/shared/components/info-hint";
import Link from "next/link";

import { PeriodCalendarFilter } from "./period-calendar-filter";

import { Upload } from "lucide-react";
import { MonthlySummaryCards } from "./monthly-summary-cards";
import { SourceSyncBar } from "./source-sync-bar";
import type { getMonthlyDashboard } from "../application/get-monthly-dashboard";
import { buttonVariants } from "@/shared/components/ui/button";

import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@/shared/components/ui/empty";
import {
  MonthlyUsageOverview,
  MonthlyBreakdownCharts,
  MonthlyExpenseChart,
} from "./monthly-charts";

type Model = Awaited<ReturnType<typeof getMonthlyDashboard>>;
export function MonthlyDashboard({
  model,
  initialMode,
  sourceSync = false,
}: {
  model: Model;
  initialMode: "year" | "range" | "compare";
  /** Pull new workbooks from IQI_SOURCE_DIR on open and via a refresh button. */
  sourceSync?: boolean;
}) {
  return (
    <div className="dashboard-content">
      <div className="col-span-full min-w-0 px-6 pt-8 md:px-10">
        <header
          id="overview"
          className="dashboard-heading flex-wrap gap-4 xl:flex-nowrap"
        >
          <div>
            <div className="flex items-center gap-1">
              <h1>Printer usage</h1>
              <InfoHint label="ข้อมูล Dashboard">
                แสดงยอดเฉพาะข้อมูลที่นำเข้าและมีตัวเลข
                ไม่แทนเดือนหรือยี่ห้อที่ยังขาดด้วยศูนย์ จำนวนแผ่นรวม Print +
                Copy และค่าใช้จ่ายตามชีตงบแยกจากต้นทุนคำนวณตามจำนวนแผ่น
              </InfoHint>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PeriodCalendarFilter
              year={model.fiscalYear}
              from={model.from}
              to={model.to}
              mode={initialMode}
              years={model.years}
              months={model.selectedMonths}
            />
            <Link className={buttonVariants()} href="/printer/import">
              <Upload size={16} />
              อัปโหลด Excel
            </Link>
          </div>
        </header>

        {sourceSync && (
          <div className="pb-6">
            <SourceSyncBar />
          </div>
        )}

        <MonthlySummaryCards model={model} />
      </div>
      <div className="workspace-feed col-span-full flex flex-col gap-6">
        <MonthlyUsageOverview model={model} />

        {!model.importedMonths && (
          <Empty className="border border-border bg-card">
            <EmptyHeader>
              <EmptyTitle>ยังไม่มีข้อมูลในช่วงที่เลือก</EmptyTitle>
              <EmptyDescription>
                อัปโหลดไฟล์ของเดือนนี้
                หรือเลือกปีและช่วงเดือนที่มีข้อมูลอยู่แล้ว
              </EmptyDescription>
            </EmptyHeader>
            <Link className={buttonVariants()} href="/printer/import">
              นำเข้าไฟล์ Excel
            </Link>
          </Empty>
        )}
        <MonthlyBreakdownCharts model={model} />
        <MonthlyExpenseChart model={model} />
      </div>
    </div>
  );
}
