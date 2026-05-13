import fs from 'fs';
import path from 'path';
import type { DashboardData } from '@/types/dashboard';
import type { EngineerData, NormalizedPR, NormalizedIssue } from '@/types/normalized';

export interface NormalizedData {
  engineers: EngineerData[];
  prs: NormalizedPR[];
  issues: NormalizedIssue[];
}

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

const normalizedFilePath = path.join(process.cwd(), 'public', 'data', 'normalized.json');

let cachedNormalizedData: NormalizedData | null = null;

export function getNormalizedData(): NormalizedData {
  if (cachedNormalizedData) return cachedNormalizedData;

  try {
    const raw = fs.readFileSync(normalizedFilePath, 'utf-8');
    const parsed = JSON.parse(raw);
    cachedNormalizedData = {
      engineers: parsed.engineers ?? [],
      prs: parsed.prs ?? [],
      issues: parsed.issues ?? [],
    };
    return cachedNormalizedData;
  } catch {
    cachedNormalizedData = {
      engineers: [],
      prs: [],
      issues: [],
    };
    return cachedNormalizedData;
  }
}
