import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import type { GitHubIssue } from '../types/github';

const REPO = 'PostHog/posthog';
const DATA_DIR = path.resolve(__dirname, '../../public/data');
const OUTPUT_FILE = path.join(DATA_DIR, 'raw-issues.json');

function getCutoffDate(): string {
  return new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
}

function fetchIssues(dryRun: boolean): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (dryRun) {
    console.log('[fetch-issues] Dry run mode — skipping API calls.');
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify([], null, 2));
    console.log('[fetch-issues] Wrote empty placeholder to raw-issues.json');
    return;
  }

  const cutoff = getCutoffDate();
  console.log(`[fetch-issues] Fetching issues from ${REPO} updated since ${cutoff}`);

  // The `since` parameter filters by updated_at, so we'll also filter
  // client-side by created_at to only include issues created in the last 90 days
  let allIssues: GitHubIssue[] = [];
  let page = 1;
  let fetchedThisPage = 0;

  do {
    const url = `repos/${REPO}/issues?state=all&sort=created&direction=desc&per_page=100&since=${cutoff}&page=${page}`;
    console.log(`[fetch-issues] Fetching page ${page}...`);

    try {
      const result = execSync(`gh api "${url}"`, {
        encoding: 'utf-8',
        timeout: 60_000,
        maxBuffer: 50 * 1024 * 1024,
      });

      const items: GitHubIssue[] = JSON.parse(result);

      // The issues endpoint also returns PRs — filter those out (PRs have a pull_request property)
      // Since our GitHubIssue type doesn't have pull_request, we filter by checking
      // if the item looks like a pure issue (no html_url containing /pull/)
      const issues = items.filter(
        (item: any) => !item.pull_request
      );

      fetchedThisPage = items.length;

      // Client-side filter: only keep issues created within the 90-day window
      const recentIssues = issues.filter((issue) => issue.created_at >= cutoff);

      allIssues = allIssues.concat(recentIssues);
      console.log(`[fetch-issues] Page ${page}: ${items.length} items fetched, ${recentIssues.length} issues within cutoff (total: ${allIssues.length})`);

      // Save progress every 20 pages
      if (page % 20 === 0) {
        const sorted = [...allIssues].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(sorted, null, 2));
        console.log(`[fetch-issues] Progress saved (${allIssues.length} issues)`);
      }

      if (fetchedThisPage < 100) {
        break;
      }

      // Small delay between pages
      if (page % 5 === 0) {
        console.log('[fetch-issues] Pausing briefly to avoid rate limits...');
        execSync('timeout /t 1 /nobreak >nul 2>&1 || sleep 1', { stdio: 'ignore' });
      }

      page++;
    } catch (error: any) {
      const stderr = error.stderr || '';
      if (stderr.includes('rate limit')) {
        console.error('[fetch-issues] Rate limited. Waiting 60 seconds before retrying...');
        execSync('timeout /t 60 /nobreak >nul 2>&1 || sleep 60', { stdio: 'ignore' });
        continue;
      }
      // GitHub returns 422 for cursor-based pagination requirement on large datasets
      // Just stop fetching and save what we have
      if (stderr.includes('422') || stderr.includes('cursor based pagination')) {
        console.log(`[fetch-issues] GitHub requires cursor-based pagination at page ${page}. Saving ${allIssues.length} issues fetched so far.`);
        break;
      }
      console.error(`[fetch-issues] Error fetching page ${page}:`, error.message);
      // Save progress instead of failing entirely
      break;
    }
  } while (fetchedThisPage === 100);

  console.log(`[fetch-issues] Total issues fetched: ${allIssues.length}`);

  // Sort by creation date descending
  allIssues.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(allIssues, null, 2));
  console.log(`[fetch-issues] Saved to ${OUTPUT_FILE}`);
}

// Allow running directly
if (require.main === module || process.argv[1]?.endsWith('fetch-issues.ts')) {
  const dryRun = process.argv.includes('--dry-run');
  fetchIssues(dryRun);
}

export { fetchIssues };
