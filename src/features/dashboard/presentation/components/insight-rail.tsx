import Image from "next/image";
import type { ExpenseSummary } from "@/features/expense/domain/expense";
import { formatMoney } from "@/shared/utils/format";
import { Progress } from "@/shared/components/ui/progress";

export function InsightRail({ expense }: { expense: ExpenseSummary }) {
  const rows = [
    ...expense.rental.map((item) => ({
      label: `ค่าเช่า ${item.printerName}`,
      value: item.amount,
    })),
    { label: "ค่าพิมพ์พนักงาน", value: expense.employeePrintCost },
    { label: "ค่าพิมพ์โครงการ", value: expense.projectPrintCost },
  ];
  return (
    <aside className="insight-rail" aria-label="สรุปค่าใช้จ่าย">
      <div className="rail-inner">
        <h2>สัดส่วนค่าใช้จ่าย</h2>
        <p className="rail-subtitle">
          ผลรวมรายการที่คำนวณ · {expense.fiscalYear} · หน้า 5
        </p>
        <div className="expense-progress-list">
          {rows.map((row) => (
            <div key={row.label} className="expense-progress-item">
              <div>
                <span>{row.label}</span>
                <span>{formatMoney(row.value)}</span>
              </div>
              <Progress
                className="expense-progress"
                value={row.value}
                max={expense.calculatedCost}
                aria-label={`${row.label} เทียบผลรวมรายการ`}
              />
            </div>
          ))}
        </div>
        <div className="savings-card">
          <div className="savings-art" aria-hidden="true">
            <Image
              src="/figma/plant-back.svg"
              alt=""
              width={25.2256}
              height={72.1613}
              className="plant-back"
              unoptimized
            />
            <Image
              src="/figma/plant-left.svg"
              alt=""
              width={26.3745}
              height={49.7596}
              className="plant-left"
              unoptimized
            />
            <Image
              src="/figma/plant-right.svg"
              alt=""
              width={20.9933}
              height={35.0393}
              className="plant-right"
              unoptimized
            />
            <Image
              src="/figma/plant-pot.svg"
              alt=""
              width={29.368}
              height={21.1895}
              className="plant-pot"
              unoptimized
            />
            <Image
              src="/figma/cards.svg"
              alt=""
              width={60.9396}
              height={30.4698}
              className="savings-cards"
              unoptimized
            />
            <Image
              src="/figma/wallet.svg"
              alt=""
              width={84.15}
              height={42.075}
              className="savings-wallet"
              unoptimized
            />
          </div>
          <h3>Know your printing</h3>
          <p>
            ติดตามการใช้เครื่องพิมพ์และค่าใช้จ่าย
            เพื่อวางแผนทรัพยากรขององค์กรจากข้อมูลที่ตรวจสอบได้
          </p>
          <a href="#expenses">VIEW EXPENSES</a>
        </div>
        <div className="rail-source">
          <span className="source-dot" />
          ข้อมูลจาก ICT Committee
          <p>
            ตัวเลขตามเอกสารต้นฉบับ
            <br />
            ดูความคลาดเคลื่อนในหมายเหตุข้อมูล
          </p>
        </div>
      </div>
    </aside>
  );
}
