export interface MonthlyUsage {
  month: string;
  monthOrder: number;
  fiscalYear: number;
  colorPages: number | null;
  bwPages: number | null;
}

export interface ExternalMonthlyUsage {
  period: string;
  periodOrder: number;
  fiscalYear: number;
  value: number;
}
