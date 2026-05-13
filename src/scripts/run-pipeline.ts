import fs from 'fs';
import path from 'path';
import { fetchPRs } from './fetch-prs';
import { fetchPRDetails } from './fetch-pr-details';
import { normalize } from './normalize';
import { detectBots } from './detect-bots';
import { rankEngineers } from '../scoring/aggregate';
import { generateExplanations } from '../explanation/generate';
import type { EngineerData } from '../types/normalized';
import type { DashboardEngineer, DashboardData } from '../types/dashboard';

const DATA_DIR = path.resolve(__dirname, '../../public/data');
const METADATA_FILE = path.join(DATA_DIR, 'metadata.json');

function getCutoffDate(): string {
  return new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
}

function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

async function runPipeline(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const skipFetch = process.argv.includes('--skip-fetch');
  const skipScoring = process.argv.includes('--skip-scoring');

  if (dryRun) {
    console.log('=== Pipeline Dry Run ===\n');
  } else {
    console.log('=== GitHub Data Collection Pipeline ===');
    console.log(`Started at: ${new Date().toISOString()}\n`);
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  // Step 1: Fetch merged PRs with gh pr list --json
  console.log('--- Step 1: Fetch Merged PRs ---');
  const rawPRsPath = path.join(DATA_DIR, 'raw-prs.json');
  if (skipFetch && fileExists(rawPRsPath)) {
    console.log('[pipeline] Skipping (--skip-fetch)');
  } else {
    fetchPRs(dryRun);
  }
  console.log('');

  // Step 2: Enrich PRs with files, reviews, closing issues
  console.log('--- Step 2: Fetch PR Details (files, reviews) ---');
  const rawDetailsPath = path.join(DATA_DIR, 'raw-pr-details.json');
  if (skipFetch && fileExists(rawDetailsPath)) {
    console.log('[pipeline] Skipping (--skip-fetch)');
  } else {
    fetchPRDetails(dryRun);
  }
  console.log('');

  // Step 3: Normalize
  console.log('--- Step 3: Normalize ---');
  normalize(dryRun);
  console.log('');

  // Step 4: Detect bots
  console.log('--- Step 4: Detect Bots ---');
  detectBots(dryRun);
  console.log('');

  // Step 5: Score engineers
  console.log('--- Step 5: Score Engineers ---');
  if (skipScoring || dryRun) {
    console.log('[pipeline] Skipping scoring');
  } else {
    const engineersPath = path.join(DATA_DIR, 'engineers.json');
    if (fileExists(engineersPath)) {
      const raw = JSON.parse(fs.readFileSync(engineersPath, 'utf-8'));
      const engineers: EngineerData[] = raw.engineers ?? raw;

      console.log(`[pipeline] Scoring ${engineers.length} engineers...`);
      const scored = rankEngineers(engineers);

      const explained = scored.map((score) => {
        const eng = engineers.find((e) => e.login === score.login);
        return eng ? generateExplanations(eng, score) : score;
      });

      const dashboardEngineers: DashboardEngineer[] = explained.map((score) => {
        const eng = engineers.find((e) => e.login === score.login)!;
        const prCount = eng.pullRequests.filter((pr) => pr.state === 'merged').length;
        const reviewCount = eng.reviewsGiven.length;
        const linesChanged = eng.pullRequests.reduce((sum, pr) => sum + pr.linesChanged, 0);

        const areaCounts: Record<string, number> = {};
        eng.pullRequests.forEach((pr) => {
          if (pr.scope) areaCounts[pr.scope] = (areaCounts[pr.scope] || 0) + 1;
          pr.files.forEach((f) => {
            if (f.directory && f.directory !== '.') {
              areaCounts[f.directory] = (areaCounts[f.directory] || 0) + 1;
            }
          });
        });
        const topAreas = Object.entries(areaCounts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([area]) => area);

        return { ...score, avatarUrl: eng.avatarUrl, prCount, reviewCount, linesChanged, topAreas };
      });

      const dashboardData: DashboardData = {
        engineers: dashboardEngineers,
        metadata: {
          repoName: 'posthog',
          repoOwner: 'PostHog',
          fetchedAt: new Date().toISOString(),
          dateRange: { from: getCutoffDate(), to: new Date().toISOString() },
          totalPRs: engineers.reduce((sum, e) => sum + e.pullRequests.length, 0),
          totalReviewers: engineers.filter((e) => e.reviewsGiven.length > 0).length,
          excludedBots: raw.bots?.map((b: EngineerData) => b.login) ?? [],
        },
      };

      fs.writeFileSync(engineersPath, JSON.stringify(dashboardData, null, 2));
      console.log(`[pipeline] Scored and saved ${dashboardEngineers.length} engineers`);

      // Print top 5
      dashboardEngineers.slice(0, 5).forEach((e) => {
        console.log(`  #${e.rank} ${e.login} - Score: ${e.compositeScore?.toFixed(1)} (${e.confidenceLabel}) PRs: ${e.prCount} Reviews: ${e.reviewCount}`);
      });
    }
  }
  console.log('');

  // Step 6: Write metadata
  console.log('--- Step 6: Write Metadata ---');
  const engineersPath = path.join(DATA_DIR, 'engineers.json');
  const normalizedPath = path.join(DATA_DIR, 'normalized.json');

  let totalPRs = 0, totalEngineers = 0;
  let excludedBots: string[] = [];

  if (!dryRun && fileExists(normalizedPath)) {
    const normalized = JSON.parse(fs.readFileSync(normalizedPath, 'utf-8'));
    totalPRs = normalized.prs?.length ?? 0;
  }
  if (!dryRun && fileExists(engineersPath)) {
    const engData = JSON.parse(fs.readFileSync(engineersPath, 'utf-8'));
    totalEngineers = engData.engineers?.length ?? 0;
    excludedBots = engData.metadata?.excludedBots ?? [];
  }

  const metadata = {
    repoOwner: 'PostHog', repoName: 'posthog',
    fetchedAt: new Date().toISOString(),
    dateRange: { from: getCutoffDate(), to: new Date().toISOString() },
    totalPRs, totalEngineers, excludedBots, dryRun,
  };

  fs.writeFileSync(METADATA_FILE, JSON.stringify(metadata, null, 2));
  console.log(`[pipeline] Metadata: ${totalPRs} PRs, ${totalEngineers} engineers, ${excludedBots.length} bots excluded`);
  console.log(`\n=== Pipeline Complete ===`);
}

runPipeline().catch((err) => {
  console.error('[pipeline] Fatal error:', err);
  process.exit(1);
});
