import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const REPO = 'PostHog/posthog';
const DATA_DIR = path.resolve(__dirname, '../../public/data');
const OUTPUT_FILE = path.join(DATA_DIR, 'raw-prs.json');

function getCutoffDate(): string {
  const d = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
  return d.toISOString().split('T')[0];
}

function fetchPRs(dryRun: boolean): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  if (dryRun) {
    console.log('[fetch-prs] Dry run mode — skipping API calls.');
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify([], null, 2));
    return;
  }

  const cutoff = getCutoffDate();
  console.log(`[fetch-prs] Fetching merged PRs from ${REPO} since ${cutoff}`);

  const fields = 'number,title,author,createdAt,mergedAt,url,additions,deletions,changedFiles,labels,comments';

  // Try the big fetch first, fall back to paginated
  let allPRs: any[] = [];

  // Strategy: fetch with decreasing limits until one works
  const limits = [1000, 500, 256, 100];
  let fetched = false;

  for (const limit of limits) {
    const cmd = `gh pr list --repo ${REPO} --state merged --search "merged:>=${cutoff}" --limit ${limit} --json ${fields}`;
    console.log(`[fetch-prs] Trying limit=${limit}...`);

    try {
      const result = execSync(cmd, {
        encoding: 'utf-8',
        timeout: 300_000,
        maxBuffer: 100 * 1024 * 1024,
      });

      const prs = JSON.parse(result);
      if (Array.isArray(prs) && prs.length > 0) {
        allPRs = prs;
        fetched = true;
        console.log(`[fetch-prs] Got ${prs.length} PRs with limit=${limit}`);
        break;
      }
    } catch (error: any) {
      console.log(`[fetch-prs] Limit ${limit} failed: ${error.message?.substring(0, 60)}`);
    }
  }

  if (!fetched) {
    // Final fallback: use REST API directly
    console.log('[fetch-prs] Using REST API fallback...');
    const cmd = `gh api "repos/${REPO}/pulls?state=closed&sort=updated&direction=desc&per_page=100" --paginate`;
    try {
      const result = execSync(cmd, {
        encoding: 'utf-8',
        timeout: 300_000,
        maxBuffer: 100 * 1024 * 1024,
      });
      // Parse concatenated JSON arrays
      const prs = JSON.parse('[' + result.replace(/\]\s*\[/g, ',') + ']');
      allPRs = prs.filter((pr: any) => pr.merged_at && pr.merged_at >= cutoff);
      console.log(`[fetch-prs] REST API got ${allPRs.length} merged PRs`);
    } catch (error: any) {
      console.error(`[fetch-prs] All methods failed: ${error.message}`);
    }
  }

  if (allPRs.length > 0) {
    // Sort by mergedAt descending
    allPRs.sort((a: any, b: any) => {
      const aDate = new Date(a.mergedAt || a.merged_at).getTime();
      const bDate = new Date(b.mergedAt || b.merged_at).getTime();
      return bDate - aDate;
    });

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(allPRs, null, 2));
    const withAdditions = allPRs.filter((pr: any) => pr.additions != null);
    console.log(`[fetch-prs] Saved ${allPRs.length} PRs (${withAdditions.length} with additions data)`);
  } else {
    console.error('[fetch-prs] No PRs fetched!');
    fs.writeFileSync(OUTPUT_FILE, JSON.stringify([], null, 2));
  }
}

if (require.main === module || process.argv[1]?.endsWith('fetch-prs.ts')) {
  const dryRun = process.argv.includes('--dry-run');
  fetchPRs(dryRun);
}

export { fetchPRs };
