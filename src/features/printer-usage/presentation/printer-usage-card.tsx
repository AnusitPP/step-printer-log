import type { PrinterUsage, PrinterPrintCost } from "../domain/printer-usage";
import { ChartCard } from "@/shared/components/dashboard-parts";
import { UsageChart, UsageLegend } from "@/shared/components/usage-chart";
import { UsageTable } from "@/shared/components/usage-table";
import { formatNumber, formatMoney } from "@/shared/utils/format";
import {
  Table,
  TableHeader,
  TableHead,
  TableRow,
  TableBody,
  TableCell,
  TableCaption,
} from "@/shared/components/ui/table";
export function PrinterUsageCard({
  data,
  costs,
  sourceLabel,
  pagesGap,
  costTotal,
  costGap,
}: {
  data: (PrinterUsage & { totalPages: number })[];
  costs: PrinterPrintCost[];
  sourceLabel: string;
  pagesGap: number;
  costTotal: number;
  costGap: number | null;
}) {
  const rows = data.map((item) => ({ ...item, name: item.printerName }));
  return (
    <ChartCard
      id="printers"
      title="การใช้งานแยกเครื่องพิมพ์"
      description={`${sourceLabel} · แผ่น · เครื่อง / กลุ่มเครื่องตามต้นฉบับ`}
      action={<UsageLegend />}
    >
      <UsageChart data={rows} height={230} />
      <div className="mt-2 grid grid-cols-2 gap-2">
        {data.map((item) => (
          <div key={item.printerName} className="rounded-lg bg-muted/70 p-3">
            <div className="text-[11px] text-muted-foreground">
              {item.printerName}
            </div>
            <div className="mt-1 text-sm font-semibold tabular-nums">
              {formatNumber(item.totalPages)}{" "}
              <span className="text-[10px] font-normal text-muted-foreground">
                แผ่น
              </span>
            </div>
          </div>
        ))}
      </div>
      <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
        ผลรวมแยกเครื่อง − ยอดสรุปภายใน = {formatNumber(pagesGap)} แผ่น
        เก็บตัวเลขแต่ละกราฟตามต้นฉบับ
      </p>
      <UsageTable data={rows} label="เครื่องพิมพ์" />
      {costs.length > 0 && (
        <details className="mt-4 text-xs">
          <summary className="cursor-pointer text-muted-foreground">
            ดูค่าพิมพ์แยกเครื่อง · บาท · {sourceLabel}
          </summary>
          <Table>
            <TableCaption className="sr-only">
              ค่าพิมพ์แยกเครื่อง หน่วยบาท
            </TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>เครื่อง</TableHead>
                <TableHead>สี</TableHead>
                <TableHead>ขาวดำ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {costs.map((item) => (
                <TableRow key={item.printerName}>
                  <TableHead scope="row">{item.printerName}</TableHead>
                  <TableCell>{formatMoney(item.colorCost)}</TableCell>
                  <TableCell>{formatMoney(item.bwCost)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <p className="mt-2 text-muted-foreground">
            ผลรวมรายการ {formatMoney(costTotal)} ต่างจากค่าพิมพ์รวมที่รายงาน{" "}
            {costGap === null ? "—" : formatMoney(costGap)}{" "}
            จึงไม่ใช้แทนยอดรายงาน
          </p>
        </details>
      )}
    </ChartCard>
  );
}
