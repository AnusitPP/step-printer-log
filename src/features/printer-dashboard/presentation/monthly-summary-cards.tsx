import type { getMonthlyDashboard } from "../application/get-monthly-dashboard";
import { fiscalMonths, printRatesSatang } from "../domain/monthly-import";
import { InfoHint } from "@/shared/components/info-hint";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Wallet, Printer } from "lucide-react";
import { formatMoney, formatNumber } from "@/shared/utils/format";
type Model = Awaited<ReturnType<typeof getMonthlyDashboard>>;
const money = (n: number | null) => (n === null ? "—" : formatMoney(n / 100));
const count = (n: number | null) => (n === null ? "—" : formatNumber(n));
function UsageSplit({
  color,
  bw,
}: {
  color: number | null;
  bw: number | null;
}) {
  const total = color !== null && bw !== null ? color + bw : null;
  return (
    <div className="flex flex-col gap-2">
      <div
        className="flex h-3 overflow-hidden rounded-sm bg-muted"
        role="img"
        aria-label={`สี ${count(color)} แผ่น ขาวดำ ${count(bw)} แผ่น`}
      >
        {total !== null && total > 0 && (
          <>
            <span
              className="h-full bg-chart-1"
              style={{ width: `${(color! / total) * 100}%` }}
            />
            <span
              className="h-full bg-chart-2"
              style={{ width: `${(bw! / total) * 100}%` }}
            />
          </>
        )}
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-xs tabular-nums">
        <span className="flex items-center gap-1">
          <i className="size-1.5 rounded-full bg-chart-1" />
          สี {count(color)}
        </span>
        <span className="flex items-center gap-1">
          <i className="size-1.5 rounded-full bg-chart-2" />
          ขาวดำ {count(bw)}
        </span>
      </div>
    </div>
  );
}
export function MonthlySummaryCards({ model }: { model: Model }) {
  const period = model.selectedMonths
    ? model.months.map((month) => month.label).join(", ")
    : model.from === model.to
      ? fiscalMonths[model.to - 1]
      : `${fiscalMonths[model.from - 1]}–${fiscalMonths[model.to - 1]}`;
  const colorShare =
    model.colorPages !== null &&
    model.bwPages !== null &&
    model.colorPages + model.bwPages > 0
      ? (model.colorPages / (model.colorPages + model.bwPages)) * 100
      : null;
  return (
    <section
      aria-label="ตัวชี้วัดหลัก"
      className="grid min-w-0 gap-4 lg:grid-cols-3"
    >
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Wallet size={18} className="text-primary" />
              งบประมาณ
            </CardTitle>
            <Badge variant="secondary">{model.fiscalYear}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-1">
            <span className="text-xs text-muted-foreground">
              ค่าพิมพ์รวมตามจำนวนแผ่น
            </span>
            <InfoHint label="การคำนวณงบประมาณ">
              {model.brands.map((brand) => (
                <p key={brand.brand}>
                  {brand.brand}: ขาวดำ{" "}
                  {(printRatesSatang[brand.brand].bw / 100).toFixed(2)} · สี{" "}
                  {(printRatesSatang[brand.brand].color / 100).toFixed(2)}{" "}
                  บาท/แผ่น
                </p>
              ))}
              <p>
                รวมเฉพาะแถวที่มียอดสีและขาวดำครบในเดือนที่เลือก ไม่รวมค่าเช่า
                และไม่ใช่ยอดค่าใช้จ่ายตามชีตงบ
              </p>
            </InfoHint>
          </div>
          <strong className="break-all text-4xl tabular-nums">
            {money(model.usageCostSatang)}
          </strong>
          <div className="flex flex-col gap-2 border-t border-border pt-3">
            {model.brands.map((brand) => (
              <div
                key={brand.brand}
                className="flex justify-between gap-3 text-sm"
              >
                <span>{brand.brand}</span>
                <strong className="tabular-nums">
                  {money(brand.usageCostSatang)}
                </strong>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Printer size={18} className="text-primary" />
              พิมพ์ภายใน
            </CardTitle>
            <Badge variant="secondary">{model.fiscalYear}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium">
              ปีงบประมาณ {model.fiscalYear}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                แผ่น
              </span>
            </p>
            <p className="mt-1 break-all text-4xl font-semibold tabular-nums">
              {count(model.pages)}
            </p>
          </div>
          <UsageSplit color={model.colorPages} bw={model.bwPages} />
          <div className="flex flex-wrap justify-between gap-2 text-xs">
            <span>
              อัตราส่วน สี:ขาวดำ{" "}
              <strong>
                {colorShare === null
                  ? "— : —"
                  : `${colorShare.toFixed(1)}% : ${(100 - Number(colorShare.toFixed(1))).toFixed(1)}%`}
              </strong>
            </span>
            <span className="text-muted-foreground">{period}</span>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Printer size={18} className="text-primary" />
              เครื่องพิมพ์
            </CardTitle>
            <Badge variant="secondary">{model.fiscalYear}</Badge>
          </div>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {model.brands.map((brand) => (
            <div key={brand.brand} className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{brand.brand}</h3>
              <UsageSplit color={brand.colorPages} bw={brand.bwPages} />
            </div>
          ))}
        </CardContent>
      </Card>
    </section>
  );
}
