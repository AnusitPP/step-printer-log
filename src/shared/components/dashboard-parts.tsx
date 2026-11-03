import type { ReactNode } from "react";
import { InfoHint } from "./info-hint";
import { FileQuestion, MoreHorizontal } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "./ui/card";
import { cn } from "../lib/utils";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "./ui/empty";
export function ChartCard({
  id,
  title,
  description,
  action,
  children,
  className = "",
  descriptionAsHint = false,
}: {
  id?: string;
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  descriptionAsHint?: boolean;
}) {
  return (
    <Card
      id={id}
      className={cn("chart-section scroll-mt-6 min-w-0", className)}
    >
      <CardHeader>
        <div className="section-heading">
          {descriptionAsHint ? (
            <div className="flex min-w-0 items-center gap-1">
              <CardTitle>{title}</CardTitle>
              <InfoHint label={title}>{description}</InfoHint>
            </div>
          ) : (
            <CardTitle>{title}</CardTitle>
          )}
          {action ?? (
            <MoreHorizontal
              size={22}
              aria-hidden="true"
              className="text-slate-300"
            />
          )}
        </div>
        {!descriptionAsHint && <CardDescription>{description}</CardDescription>}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
export function EmptyState({
  title = "ยังไม่มีข้อมูลที่ยืนยันได้",
  description,
}: {
  title?: string;
  description: string;
}) {
  return (
    <Empty className="empty-state">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FileQuestion />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
}
