import type { ReactNode } from "react";
import { DashboardShell } from "@/features/dashboard/presentation/components/dashboard-shell";
export default function PrinterLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
