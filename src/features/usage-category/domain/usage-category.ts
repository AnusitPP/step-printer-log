export interface UsageCategory {
  category: "employee" | "project";
  label: string;
  count: number;
  unit: string;
  colorPages: number;
  bwPages: number;
}
