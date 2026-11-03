import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/shared/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/shared/components/ui/card";

export function SummaryYearPicker() {
  return (
    <main className="summary-page">
      <header className="summary-page-heading">
        <Link className="summary-back" href="/dashboard">
          <ArrowLeft size={15} /> แดชบอร์ด
        </Link>
        <h1>เลือกปีงบประมาณ</h1>
        <p>เลือกปีที่ต้องการดูก่อนเข้าสู่หน้าสรุป</p>
      </header>
      <Card className="max-w-xl">
        <CardHeader>
          <CardTitle>สรุปข้อมูลเครื่องพิมพ์</CardTitle>
          <CardDescription>
            หน้าสรุปจะแสดงเฉพาะปีที่เลือก และเลือกหัวข้อที่ต้องการได้
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {[2568, 2569].map((fiscalYear) => (
            <Link
              key={fiscalYear}
              href={`/summary?year=${fiscalYear}`}
              className={buttonVariants()}
            >
              ปีงบประมาณ {fiscalYear}
            </Link>
          ))}
        </CardContent>
      </Card>
    </main>
  );
}
