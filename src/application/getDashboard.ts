import type { DashboardSnapshot } from "@/domain/dashboard/model";
import { summariseDashboard, type DashboardSummary } from "@/domain/dashboard/summariseDashboard";

/** Where an organisation's dashboard data comes from (mock today, Supabase later). */
export interface DashboardSource {
  snapshot(organisationId: string): Promise<DashboardSnapshot>;
}

export class GetDashboard {
  constructor(
    private readonly source: DashboardSource,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async execute(organisationId: string): Promise<DashboardSummary> {
    return summariseDashboard(await this.source.snapshot(organisationId), this.clock());
  }
}
