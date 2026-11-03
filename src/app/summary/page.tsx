import { mapSummaryYear } from "@/features/dashboard/presentation/mappers/summary-view-model";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { dashboardRepository } from "@/config/repositories";
import { getSummary } from "@/features/dashboard/application/use-cases/get-summary";
import { SummarySlide } from "@/features/dashboard/presentation/components/summary-slide";
import { SummaryYearPicker } from "@/features/dashboard/presentation/components/summary-year-picker";
import "./summary.css";

export default async function SummaryPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string | string[] }>;
}) {
  const { year } = await searchParams;
  if (year === undefined) {
    return <SummaryYearPicker />;
  }
  if (year !== "2568" && year !== "2569") notFound();
  const model = await getSummary(dashboardRepository);
  const selected = model?.years.find(
    (item) => item.summary.fiscalYear === Number(year),
  );
  if (!selected) notFound();
  return (
    <main className="summary-page">
      <header className="summary-page-heading">
        <Link className="summary-back" href="/summary">
          <ArrowLeft size={15} /> เลือกปีงบประมาณอื่น
        </Link>
        <h1>สรุปปีงบประมาณ {year}</h1>
        <p>เลือกหัวข้อที่ต้องการแสดงในสรุปของปีนี้</p>
      </header>
      <SummarySlide key={year} model={mapSummaryYear(selected)} />
    </main>
  );
}
