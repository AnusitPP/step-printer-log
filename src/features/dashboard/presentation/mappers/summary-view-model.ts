import type { SummaryYearData } from "../../application/dto/summary-year-data";
import { rankTeams } from "@/features/team-usage/domain/calculations";

export function mapSummaryYear(m: SummaryYearData) {
  const { expenseContext } = m;
  const printerMax = Math.max(1, ...m.printers.map((p) => p.totalPages));
  const categoryMax = Math.max(1, ...m.categories.map((c) => c.totalPages));
  const monthlyMax = Math.max(
    1,
    ...m.monthly.flatMap((p) => [p.colorPages ?? 0, p.bwPages ?? 0]),
  );
  const externalMax = Math.max(1, ...m.externalMonthly.map((p) => p.value));
  const teams = rankTeams(m.teams, "all");
  const teamMax = Math.max(1, ...teams.map((t) => t.colorPages + t.bwPages));
  const expenseRows = expenseContext
    ? [
        ...expenseContext.rental.map((r) => ({
          label: `เช่า ${r.printerName}`,
          value: r.amount,
          machines: r.machines,
        })),
        {
          label: "พนักงาน",
          value: expenseContext.employeePrintCost,
          machines: null,
        },
        {
          label: "โครงการ",
          value: expenseContext.projectPrintCost,
          machines: null,
        },
        {
          label: "รวมคำนวณ",
          value: expenseContext.calculatedCost,
          machines: null,
        },
      ].map((r) => ({
        ...r,
        width: (r.value / Math.max(1, expenseContext.calculatedCost)) * 100,
      }))
    : [];
  return {
    ...m,
    monthly: m.monthly.map((p) => ({
      ...p,
      colorWidth: ((p.colorPages ?? 0) / monthlyMax) * 100,
      bwWidth: ((p.bwPages ?? 0) / monthlyMax) * 100,
    })),
    externalMonthly: m.externalMonthly.map((p) => ({
      ...p,
      width: (p.value / externalMax) * 100,
    })),
    printers: m.printers.map((p) => ({
      ...p,
      width: (p.totalPages / printerMax) * 100,
      colorShare: p.totalPages ? (p.colorPages / p.totalPages) * 100 : 0,
    })),
    categories: m.categories.map((c) => ({
      ...c,
      width: (c.totalPages / categoryMax) * 100,
      colorShare: c.totalPages ? (c.colorPages / c.totalPages) * 100 : 0,
    })),
    teams: teams.map((t) => ({
      ...t,
      width: ((t.colorPages + t.bwPages) / teamMax) * 100,
      colorShare:
        t.colorPages + t.bwPages
          ? (t.colorPages / (t.colorPages + t.bwPages)) * 100
          : 0,
    })),
    expenseContext,
    expenseSource: m.expenseSource,
    expenseRows,
    budget: m.supplementaryAnalysis,
  };
}
