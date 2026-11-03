export type PrintType = "all" | "color" | "bw";
export interface TeamUsage {
  teamCode: string;
  fiscalYear: number;
  colorPages: number;
  bwPages: number;
}
