"use client";
import { useState } from "react";
import type { PrintType, TeamUsage } from "../domain/team-usage";
import { rankTeams } from "@/features/team-usage/domain/calculations";
import { ChartCard, EmptyState } from "@/shared/components/dashboard-parts";
import { UsageChart, UsageLegend } from "@/shared/components/usage-chart";
import { UsageTable } from "@/shared/components/usage-table";
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@/shared/components/ui/toggle-group";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
export function TeamUsageCard({
  teams,
  fiscalYear,
  sourceLabel,
}: {
  teams: TeamUsage[];
  fiscalYear: number;
  sourceLabel: string;
}) {
  const [printType, setPrintType] = useState<PrintType>("all");
  const [team, setTeam] = useState("all");
  const rows = rankTeams(
    teams.filter((item) => team === "all" || item.teamCode === team),
    printType,
  ).map((item) => ({ ...item, name: item.teamCode }));
  return (
    <ChartCard
      id="teams"
      title="อันดับการใช้งานรายทีม"
      description={`${sourceLabel} · ปี ${fiscalYear} · เรียงเฉพาะทีมที่มีตัวเลข ไม่ใช่ยอดรวมทุกทีม`}
      action={<UsageLegend />}
    >
      {teams.length ? (
        <>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <ToggleGroup
              type="single"
              value={printType}
              onValueChange={(value) => {
                if (value === "all" || value === "color" || value === "bw")
                  setPrintType(value);
              }}
              variant="outline"
              size="sm"
              aria-label="ประเภทการพิมพ์รายทีม"
            >
              <ToggleGroupItem value="all">ทั้งหมด</ToggleGroupItem>
              <ToggleGroupItem value="color">สี</ToggleGroupItem>
              <ToggleGroupItem value="bw">ขาวดำ</ToggleGroupItem>
            </ToggleGroup>
            <div className="flex items-center gap-2">
              <span
                className="text-xs text-muted-foreground"
                aria-hidden="true"
              >
                ทีม
              </span>
              <Select value={team} onValueChange={setTeam}>
                <SelectTrigger aria-label="ทีม" size="sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectGroup>
                    <SelectItem value="all">ทุกทีม</SelectItem>
                    {teams.map((item) => (
                      <SelectItem key={item.teamCode} value={item.teamCode}>
                        {item.teamCode}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
          <UsageChart
            data={rows}
            horizontal
            printType={printType}
            height={Math.max(250, rows.length * 47)}
          />
          <UsageTable data={rows} label="รายทีม" />
        </>
      ) : (
        <EmptyState
          title="รอตัวเลขการใช้งานรายทีม"
          description="กราฟหน้า 4 ของ PDF ไม่มีตัวเลขกำกับแท่ง จึงยังไม่สามารถจัดอันดับปี 2569 ได้ เลือกปี 2568 เพื่อดู 9 ทีมที่มีข้อมูลตัวเลข"
        />
      )}
    </ChartCard>
  );
}
