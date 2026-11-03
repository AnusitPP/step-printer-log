import { ImportError, validatePeriod } from "../domain/monthly-import";
export function latestImportedPeriod(
  periods: { fiscalYear: number; fiscalMonth: number }[],
) {
  return periods.reduce<{ fiscalYear: number; fiscalMonth: number } | null>(
    (latest, period) =>
      !latest ||
      period.fiscalYear > latest.fiscalYear ||
      (period.fiscalYear === latest.fiscalYear &&
        period.fiscalMonth > latest.fiscalMonth)
        ? period
        : latest,
    null,
  );
}
export type DashboardSearchParams = Partial<
  Record<
    "year" | "source" | "mode" | "from" | "to" | "months",
    string | string[]
  >
>;
export function currentFiscalPeriod(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "numeric",
    calendar: "gregory",
    numberingSystem: "latn",
  }).formatToParts(now);
  const year = Number(parts.find((p) => p.type === "year")!.value),
    month = Number(parts.find((p) => p.type === "month")!.value);
  return {
    year: year + 543 + (month >= 10 ? 1 : 0),
    month: ((month + 2) % 12) + 1,
  };
}
export function getDashboardSelection(
  params: DashboardSearchParams,
  now = new Date(),
):
  | { source: "pdf"; year: number }
  | {
      source: "monthly";
      year: number;
      from: number;
      to: number;
      mode: "year" | "range" | "compare";
      months?: number[];
    } {
  const read = (key: keyof DashboardSearchParams) => {
    const value = params[key];
    if (Array.isArray(value))
      throw new ImportError("ตัวเลือกข้อมูลต้องมีค่าเดียว");
    return value;
  };
  const year = read("year"),
    source = read("source"),
    mode = read("mode"),
    from = read("from"),
    to = read("to"),
    months = read("months");
  if (
    source === "pdf" ||
    (source === undefined && (year === "2568" || year === "2569"))
  )
    return { source: "pdf", year: year === "2568" ? 2568 : 2569 };
  if (source !== undefined && source !== "monthly")
    throw new ImportError("ชุดข้อมูลไม่ถูกต้อง");
  const current = currentFiscalPeriod(now);
  const fiscalYear = Number(year ?? current.year);
  if (mode === "compare") {
    if (!months || !/^\d{1,2}(,\d{1,2})*$/.test(months))
      throw new ImportError("เลือกเดือนที่ต้องการเทียบอย่างน้อย 1 เดือน");
    const selected = [...new Set(months.split(",").map(Number))].sort(
      (a, b) => a - b,
    );
    selected.forEach((month) => validatePeriod(fiscalYear, month));
    return {
      source: "monthly",
      year: fiscalYear,
      from: selected[0],
      to: selected[selected.length - 1],
      mode: "compare",
      months: selected,
    };
  }
  if (months !== undefined)
    throw new ImportError("ใช้ตัวเลือกเดือนเฉพาะโหมดเทียบเดือน");
  const first = mode === "range" ? Number(from ?? "1") : 1;
  const last = Number(to ?? (fiscalYear === current.year ? current.month : 12));
  validatePeriod(fiscalYear, first);
  validatePeriod(fiscalYear, last);
  if (
    first > last ||
    (mode !== undefined && mode !== "year" && mode !== "range")
  )
    throw new ImportError("ช่วงข้อมูลไม่ถูกต้อง");
  return {
    source: "monthly",
    year: fiscalYear,
    from: first,
    to: last,
    mode: mode === "range" ? "range" : "year",
  };
}
