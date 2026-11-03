import { DashboardShell } from "@/features/dashboard/presentation/components/dashboard-shell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
