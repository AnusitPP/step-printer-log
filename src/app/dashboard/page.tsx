import { getDashboard } from "@/features/dashboard/application/use-cases/get-dashboard";
import { dashboardRepository } from "@/config/repositories";
import { DashboardView } from "@/features/dashboard/presentation/components/dashboard-view";
import { EmptyState } from "@/shared/components/dashboard-parts";
import { notFound } from "next/navigation";
import { monthlyImportRepository } from "@/config/monthly-repository";
import { sourceFolder } from "@/config/source-folder";
import { getMonthlyDashboard } from "@/features/printer-dashboard/application/get-monthly-dashboard";
import {
  getDashboardSelection,
  latestImportedPeriod,
  type DashboardSearchParams,
} from "@/features/printer-dashboard/application/get-dashboard-selection";
import { MonthlyDashboard } from "@/features/printer-dashboard/presentation/monthly-dashboard";
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<DashboardSearchParams>;
}) {
  let selection;
  try {
    const params = await searchParams;
    if (
      (params.source === undefined || params.source === "monthly") &&
      !params.year &&
      !params.mode &&
      !params.from &&
      !params.to &&
      !params.months
    ) {
      const latest = latestImportedPeriod(await monthlyImportRepository.list());
      if (latest) {
        selection = getDashboardSelection({
          source: "monthly",
          year: String(latest.fiscalYear),
          mode: "range",
          from: String(latest.fiscalMonth),
          to: String(latest.fiscalMonth),
        });
      }
    }
    selection ??= getDashboardSelection(params);
  } catch {
    notFound();
  }
  if (selection.source === "monthly") {
    const { year, from, to, mode, months } = selection;
    const model = await getMonthlyDashboard(
      monthlyImportRepository,
      year,
      from,
      to,
      months,
    );
    return (
      <MonthlyDashboard
        key={`${year}-${from}-${to}-${mode}-${months?.join(",")}`}
        model={model}
        initialMode={mode}
        sourceSync={sourceFolder.configured}
      />
    );
  }
  const model = await getDashboard(dashboardRepository, selection.year);
  return model ? (
    <DashboardView model={model} />
  ) : (
    <EmptyState description="ยังไม่มีข้อมูลสำหรับปีงบประมาณที่เลือก" />
  );
}
