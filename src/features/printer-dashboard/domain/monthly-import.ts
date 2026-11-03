export const brands = ["EPSON", "RICOH"] as const;
export type Brand = (typeof brands)[number];
export const printRatesSatang: Record<Brand, { bw: number; color: number }> = {
  RICOH: { bw: 80, color: 280 },
  EPSON: { bw: 25, color: 250 },
};
export function usageCostSatang(
  row: Pick<UsageRow, "brand" | "bwPages" | "colorPages">,
) {
  if (row.bwPages === null || row.colorPages === null) return null;
  const rate = printRatesSatang[row.brand];
  return row.bwPages * rate.bw + row.colorPages * rate.color;
}
export const fiscalMonths = [
  "ตุลาคม",
  "พฤศจิกายน",
  "ธันวาคม",
  "มกราคม",
  "กุมภาพันธ์",
  "มีนาคม",
  "เมษายน",
  "พฤษภาคม",
  "มิถุนายน",
  "กรกฎาคม",
  "สิงหาคม",
  "กันยายน",
];
export interface UsageRow {
  brand: Brand;
  team: string | null;
  bwPages: number | null;
  colorPages: number | null;
  printBw: number | null;
  printColor: number | null;
  copyBw: number | null;
  copyColor: number | null;
  calculatedCostSatang?: number | null;
  invoiceAllocation?: number | null;
  projectCode: string;
  sourceSheet: string;
  sourceRow: number;
}
export interface ExpenseRow {
  brand: Brand;
  team: string;
  projectCode: string;
  projectName: string;
  type: "RENTAL" | "EXCESS";
  amountSatang: number | null;
  sourceSheet: string;
  sourceRow: number;
}
export interface ImportDraft {
  fiscalYear: number;
  fiscalMonth: number;
  sourceFile: string;
  sourceHash: string;
  usage: UsageRow[];
  expenses: ExpenseRow[];
  warnings: string[];
  ricohNoUsageConfirmed?: boolean;
  reportedTotals: { brand: Brand; amountSatang: number | null }[];
}
export interface MonthlyImport extends ImportDraft {
  id: string;
  importedAt: string;
}
export interface MonthlyImportRepository {
  list(): Promise<MonthlyImport[]>;
  save(draft: ImportDraft, replaceId?: string): Promise<MonthlyImport>;
  delete(id: string, year: number, month: number): Promise<void>;
}
export class ImportError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}
export function validatePeriod(year: number, month: number) {
  if (
    !Number.isInteger(year) ||
    year < 2500 ||
    year > 2700 ||
    !Number.isInteger(month) ||
    month < 1 ||
    month > 12
  ) {
    throw new ImportError("ระบุปีงบประมาณ พ.ศ. 2500–2700 และเดือนให้ถูกต้อง");
  }
}
export function calendarPeriod(year: number, month: number) {
  validatePeriod(year, month);
  return {
    year: year - 543 - (month <= 3 ? 1 : 0),
    month: ((month + 8) % 12) + 1,
  };
}
export function knownSum(values: (number | null)[]): number | null {
  const known = values.filter((n): n is number => n !== null);
  return known.length ? known.reduce((sum, n) => sum + n, 0) : null;
}
function facts(imports: MonthlyImport[], brand?: Brand, team?: string) {
  const usage = imports
    .flatMap((i) => i.usage)
    .filter((r) => (!brand || r.brand === brand) && (!team || r.team === team));
  const expenses = imports
    .flatMap((i) => i.expenses)
    .filter((r) => (!brand || r.brand === brand) && (!team || r.team === team));
  return {
    pages: knownSum(usage.flatMap((r) => [r.bwPages, r.colorPages])),
    usageCostSatang: knownSum(usage.map(usageCostSatang)),
    colorPages: knownSum(usage.map((r) => r.colorPages)),
    bwPages: knownSum(usage.map((r) => r.bwPages)),
    expenseSatang: knownSum(expenses.map((r) => r.amountSatang)),
    rentalSatang: knownSum(
      expenses.filter((r) => r.type === "RENTAL").map((r) => r.amountSatang),
    ),
    excessSatang: knownSum(
      expenses.filter((r) => r.type === "EXCESS").map((r) => r.amountSatang),
    ),
    missingAmounts: expenses.filter((r) => r.amountSatang === null).length,
  };
}
export function summarizeImports(
  all: MonthlyImport[],
  year: number,
  from: number,
  to: number,
  selectedMonths?: number[],
) {
  validatePeriod(year, from);
  validatePeriod(year, to);
  if (from > to)
    throw new ImportError("เดือนเริ่มต้นต้องไม่อยู่หลังเดือนสิ้นสุด");
  const months = selectedMonths
    ? [...new Set(selectedMonths)].sort((a, b) => a - b)
    : Array.from({ length: to - from + 1 }, (_, i) => from + i);
  if (!months.length) throw new ImportError("เลือกเดือนอย่างน้อย 1 เดือน");
  months.forEach((month) => {
    validatePeriod(year, month);
    if (month < from || month > to)
      throw new ImportError("เดือนอยู่นอกช่วงที่เลือก");
  });
  const selected = all.filter(
    (i) => i.fiscalYear === year && months.includes(i.fiscalMonth),
  );
  const teams = [
    ...new Set(
      selected.flatMap((i) => [
        ...i.usage.flatMap((r) => (r.team ? [r.team] : [])),
        ...i.expenses.map((r) => r.team),
      ]),
    ),
  ];
  return {
    ...facts(selected),
    fiscalYear: year,
    from,
    to,
    importedMonths: selected.length,
    selectedMonths,
    selected,
    months: months.map((month) => {
      const imports = selected.filter((i) => i.fiscalMonth === month);
      return {
        month,
        label: fiscalMonths[month - 1],
        imported: imports.length > 0,
        ...facts(imports),
      };
    }),
    brands: brands.map((brand) => ({
      brand,
      ...facts(selected, brand),
      usageMonths: selected.filter((item) =>
        item.usage.some(
          (row) =>
            row.brand === brand &&
            (row.bwPages !== null || row.colorPages !== null),
        ),
      ).length,
      expenseMonths: selected.filter((item) =>
        item.expenses.some(
          (row) => row.brand === brand && row.amountSatang !== null,
        ),
      ).length,
    })),
    teams: teams
      .map((team) => ({ team, ...facts(selected, undefined, team) }))
      .sort((a, b) => (b.expenseSatang ?? -1) - (a.expenseSatang ?? -1)),
  };
}
