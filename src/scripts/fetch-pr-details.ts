import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const REPO = 'PostHog/posthog';
const DATA_DIR = path.resolve(__dirname, '../../public/data');
const PRS_FILE = path.join(DATA_DIR, 'raw-prs.json');
const DETAILS_FILE = path.join(DATA_DIR, 'raw-pr-details.json');

const DELAY_MS = 100;

function sleep(ms: number): void {
  const end = Date.now() + ms;
  while (Date.now() < end) { /* busy wait */ }
}

interface PRDetail {
  prNumber: number;
  files: Array<{ path: string; additions: number; deletions: number }>;
  reviews: Array<{ author: { login: string }; state: string; submittedAt: string; body: string }>;
  comments: number;
  closingIssuesReferences: Array<{ number: number; title: string; url: string }>;
}

function fetchPRDetails(dryRun: boolean): void {
  if (dryRun) {
    console.log('[fetch-pr-details] Dry run — skipping.');
    if (!fs.existsSync(DETAILS_FILE)) {
      fs.writeFileSync(DETAILS_FILE, JSON.stringify([], null, 2));
    }
    return;
  }

  if (!fs.existsSync(PRS_FILE)) {
    throw new Error('raw-prs.json not found. Run fetch-prs.ts first.');
  }

  const prs: any[] = JSON.parse(fs.readFileSync(PRS_FILE, 'utf-8'));
  console.log(`[fetch-pr-details] ${prs.length} PRs to potentially enrich`);

  // Priority: enrich PRs from top contributors first
  const authorCounts: Record<string, number> = {};
  for (const pr of prs) {
    const author = pr.author?.login ?? 'unknown';
    authorCounts[author] = (authorCounts[author] || 0) + 1;
  }
  const topAuthors = new Set(
    Object.entries(authorCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 50)
      .map(([login]) => login)
  );

  // Filter to top contributors' PRs first, then add remaining
  const priorityPRs = prs.filter((pr) => topAuthors.has(pr.author?.login));
  const otherPRs = prs.filter((pr) => !topAuthors.has(pr.author?.login));
  const orderedPRs = [...priorityPRs, ...otherPRs];

  // Resume support
  let existingDetails: PRDetail[] = [];
  if (fs.existsSync(DETAILS_FILE)) {
    try {
      existingDetails = JSON.parse(fs.readFileSync(DETAILS_FILE, 'utf-8'));
      if (!Array.isArray(existingDetails)) existingDetails = [];
    } catch { existingDetails = []; }
  }

  const processedNumbers = new Set(existingDetails.map((d) => d.prNumber));
  const prsToProcess = orderedPRs.filter((pr) => !processedNumbers.has(pr.number));

  console.log(`[fetch-pr-details] ${existingDetails.length} already processed, ${prsToProcess.length} remaining`);
  console.log(`[fetch-pr-details] Priority: ${priorityPRs.length} PRs from top 50 contributors`);

  if (prsToProcess.length === 0) {
    console.log('[fetch-pr-details] All PRs already processed.');
    return;
  }

  const allDetails: PRDetail[] = [...existingDetails];
  const MAX_PRS = 2000; // Limit total detail fetches
  const toFetch = prsToProcess.slice(0, MAX_PRS);

  for (let i = 0; i < toFetch.length; i++) {
    const pr = toFetch[i];
    const priority = topAuthors.has(pr.author?.login) ? 'P' : ' ';

    console.log(`[${priority}${i + 1}/${toFetch.length}] PR #${pr.number}...`);

    try {
      const result = execSync(
        `gh pr view ${pr.number} --repo ${REPO} --json number,files,reviews,comments,closingIssuesReferences`,
        { encoding: 'utf-8', timeout: 30_000, maxBuffer: 10 * 1024 * 1024 }
      );

      const data = JSON.parse(result);
      allDetails.push({
        prNumber: pr.number,
        files: (data.files || []).map((f: any) => ({
          path: f.path,
          additions: f.additions ?? 0,
          deletions: f.deletions ?? 0,
        })),
        reviews: (data.reviews || []).map((r: any) => ({
          author: r.author?.login ?? 'unknown',
          state: r.state,
          submittedAt: r.submittedAt,
          body: r.body ?? '',
        })),
        comments: data.comments ?? 0,
        closingIssuesReferences: data.closingIssuesReferences ?? [],
      });

      sleep(DELAY_MS);

      // Save progress every 50 PRs
      if ((i + 1) % 50 === 0) {
        fs.writeFileSync(DETAILS_FILE, JSON.stringify(allDetails, null, 2));
        console.log(`[fetch-pr-details] Progress saved (${allDetails.length} PRs)`);
      }
    } catch (error: any) {
      console.warn(`  [fetch-pr-details] Error on PR #${pr.number}: ${error.message?.substring(0, 80)}`);
    }
  }

  fs.writeFileSync(DETAILS_FILE, JSON.stringify(allDetails, null, 2));
  console.log(`[fetch-pr-details] Done. ${allDetails.length} PRs with details.`);
}

if (require.main === module || process.argv[1]?.endsWith('fetch-pr-details.ts')) {
  const dryRun = process.argv.includes('--dry-run');
  fetchPRDetails(dryRun);
}

export { fetchPRDetails };
