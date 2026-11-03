import type { TeamUsage, PrintType } from "./team-usage";
import { totalPages } from "@/shared/domain/print-usage";

export function rankTeams(teams: TeamUsage[], printType: PrintType) {
  return teams
    .map((team) => ({
      ...team,
      value:
        printType === "color"
          ? team.colorPages
          : printType === "bw"
            ? team.bwPages
            : totalPages(team),
    }))
    .sort((a, b) => b.value - a.value || a.teamCode.localeCompare(b.teamCode));
}
