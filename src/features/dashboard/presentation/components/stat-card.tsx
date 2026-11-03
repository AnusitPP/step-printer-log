import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardContent } from "@/shared/components/ui/card";
import { formatPercent } from "@/shared/utils/format";
import { cn } from "@/shared/lib/utils";

export function StatCard({
  label,
  value,
  unit,
  change,
  icon,
  accent = false,
  description,
}: {
  label: string;
  value: string;
  unit: string;
  change: number | null;
  icon: ReactNode;
  accent?: boolean;
  description?: string;
}) {
  const Icon =
    change === null ? Minus : change < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <Card className={cn("stat-row", accent && "stat-primary")}>
      <CardContent>
        <span className="stat-icon">{icon}</span>
        <div className="stat-label">
          <h3>{label}</h3>
          <p>
            <Icon size={12} />
            {description ??
              (value === "—"
                ? "ไม่มีข้อมูลในชุดปีที่เลือก"
                : change === null
                  ? "ไม่มีข้อมูลปีก่อนหน้า"
                  : `${formatPercent(change)} · เทียบปี 2568`)}
          </p>
        </div>
        <div className="stat-value">
          <strong>{value}</strong>
          <span>{unit}</span>
        </div>
      </CardContent>
    </Card>
  );
}
