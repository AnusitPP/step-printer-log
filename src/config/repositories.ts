import type { DashboardRepository } from "@/features/dashboard/domain/repositories/dashboard-repository";
import { StaticDashboardRepository } from "@/features/dashboard/infrastructure/repositories/static-dashboard-repository";

// Composition root: replace this implementation with an API/Sheets adapter later.
export const dashboardRepository: DashboardRepository =
  new StaticDashboardRepository();
