import type { EngineerScore } from './scoring';

export interface DashboardEngineer extends EngineerScore {
  avatarUrl: string;
  prCount: number;
  reviewCount: number;
  linesChanged: number;
  topAreas: string[];
}

export interface DashboardData {
  engineers: DashboardEngineer[];
  metadata: {
    repoName: string;
    repoOwner: string;
    fetchedAt: string;
    dateRange: { from: string; to: string };
    totalPRs: number;
    totalReviewers: number;
    excludedBots: string[];
  };
}
