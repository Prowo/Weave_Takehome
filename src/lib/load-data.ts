import fs from 'fs';
import path from 'path';
import type { DashboardData } from '@/types/dashboard';

const dataFilePath = path.join(process.cwd(), 'public', 'data', 'engineers.json');

function loadData(): DashboardData {
  try {
    const raw = fs.readFileSync(dataFilePath, 'utf-8');
    return JSON.parse(raw) as DashboardData;
  } catch {
    return {
      engineers: [],
      metadata: {
        repoName: '',
        repoOwner: '',
        fetchedAt: '',
        dateRange: { from: '', to: '' },
        totalPRs: 0,
        totalReviewers: 0,
        excludedBots: [],
      },
    };
  }
}

export const dashboardData: DashboardData = loadData();

export function getEngineers() {
  return dashboardData.engineers;
}

export function getEngineerByLogin(login: string) {
  return dashboardData.engineers.find((e) => e.login === login);
}

export function getEngineerLogins(): string[] {
  return dashboardData.engineers.map((e) => e.login);
}
