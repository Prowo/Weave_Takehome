import fs from 'fs';
import path from 'path';
import type {
  NormalizedPR,
  NormalizedReview,
  NormalizedComment,
  NormalizedFile,
  NormalizedIssue,
  EngineerData,
} from '../types/normalized';

const DATA_DIR = path.resolve(__dirname, '../../public/data');
const OUTPUT_FILE = path.join(DATA_DIR, 'normalized.json');

const CONVENTIONAL_COMMIT_RE = /^(feat|fix|chore|refactor|test|docs|ci|perf|build)(\([^)]+\))?:\s*(.+)$/i;

function parseConventionalCommit(title: string): { type: string | null; scope: string | null } {
  const match = title.match(CONVENTIONAL_COMMIT_RE);
  if (!match) return { type: null, scope: null };
  return { type: match[1].toLowerCase(), scope: match[2] ? match[2].slice(1, -1) : null };
}

function classifySize(linesChanged: number): 'tiny' | 'small' | 'medium' | 'large' | 'XL' {
  if (linesChanged <= 10) return 'tiny';
  if (linesChanged <= 100) return 'small';
  if (linesChanged <= 500) return 'medium';
  if (linesChanged <= 1500) return 'large';
  return 'XL';
}

function extractDirectory(filepath: string, depth: number = 2): string {
  const parts = filepath.split('/');
  if (parts.length <= 1) return parts[0] || '(root)';
  return parts.slice(0, Math.min(depth, parts.length - 1)).join('/');
}

function extractExtension(filename: string): string {
  const dotIndex = filename.lastIndexOf('.');
  if (dotIndex === -1 || dotIndex === filename.length - 1) return '';
  return filename.slice(dotIndex + 1).toLowerCase();
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function normalize(dryRun: boolean): void {
  if (dryRun) {
    console.log('[normalize] Dry run mode.');
    if (!fs.existsSync(OUTPUT_FILE)) {
      fs.writeFileSync(OUTPUT_FILE, JSON.stringify({ engineers: [], prs: [], issues: [] }, null, 2));
    }
    return;
  }

  const rawPRsPath = path.join(DATA_DIR, 'raw-prs.json');
  const rawDetailsPath = path.join(DATA_DIR, 'raw-pr-details.json');
  const rawIssuesPath = path.join(DATA_DIR, 'raw-issues.json');

  if (!fs.existsSync(rawPRsPath)) {
    throw new Error('raw-prs.json not found. Run fetch-prs.ts first.');
  }

  // Load PR list (from gh pr list --json)
  const rawPRs: any[] = JSON.parse(fs.readFileSync(rawPRsPath, 'utf-8'));
  console.log(`[normalize] Loaded ${rawPRs.length} raw PRs`);

  // Load PR details (from gh pr view --json) - indexed by PR number
  const detailsByPR = new Map<number, any>();
  if (fs.existsSync(rawDetailsPath)) {
    const details: any[] = JSON.parse(fs.readFileSync(rawDetailsPath, 'utf-8'));
    console.log(`[normalize] Loaded ${details.length} PR details`);
    for (const d of details) {
      detailsByPR.set(d.prNumber, d);
    }
  }

  // Load issues
  let rawIssues: any[] = [];
  if (fs.existsSync(rawIssuesPath)) {
    rawIssues = JSON.parse(fs.readFileSync(rawIssuesPath, 'utf-8'));
    // Filter out PRs (GitHub issues endpoint returns PRs too)
    rawIssues = rawIssues.filter((item: any) => !item.pull_request);
    console.log(`[normalize] Loaded ${rawIssues.length} issues`);
  }

  // Normalize PRs
  const normalizedPRs: NormalizedPR[] = rawPRs.map((pr) => {
    const { type: conventionalType, scope } = parseConventionalCommit(pr.title);
    const additions = pr.additions ?? 0;
    const deletions = pr.deletions ?? 0;
    const linesChanged = additions + deletions;
    const detail = detailsByPR.get(pr.number);

    // Files from detail data
    const files: NormalizedFile[] = (detail?.files || []).map((f: any) => ({
      filename: f.path,
      extension: extractExtension(f.path),
      additions: f.additions ?? 0,
      deletions: f.deletions ?? 0,
      status: 'modified',
      directory: extractDirectory(f.path),
    }));

    // Reviews from detail data
    const reviews: NormalizedReview[] = (detail?.reviews || []).map((r: any) => ({
      id: 0,
      author: r.author?.login ?? r.author ?? 'unknown',
      state: r.state === 'PENDING' ? 'COMMENTED' : r.state,
      body: r.body ?? '',
      submittedAt: r.submittedAt ?? '',
      isBot: (r.author?.login ?? '').includes('[bot]'),
      wordCount: wordCount(r.body ?? ''),
      prNumber: pr.number,
    }));

    return {
      number: pr.number,
      title: pr.title,
      author: pr.author?.login ?? 'unknown',
      state: 'merged' as const,
      createdAt: pr.createdAt,
      mergedAt: pr.mergedAt,
      labels: (pr.labels || []).map((l: any) => l.name || l),
      additions,
      deletions,
      changedFiles: pr.changedFiles ?? files.length,
      commitCount: 0,
      reviewCount: reviews.length,
      commentCount: detail?.comments ?? pr.comments ?? 0,
      isDraft: false,
      url: pr.url,
      conventionalType,
      scope,
      reviews,
      comments: [],
      files,
      isBotAuthored: (pr.author?.login ?? '').includes('[bot]'),
      automationLabel: null,
      mergedBy: null,
      linesChanged,
      sizeCategory: classifySize(linesChanged),
    };
  });

  console.log(`[normalize] Normalized ${normalizedPRs.length} PRs`);

  // Normalize issues
  const normalizedIssues: NormalizedIssue[] = rawIssues.map((issue: any) => ({
    number: issue.number,
    title: issue.title,
    author: issue.user?.login ?? 'unknown',
    assignees: (issue.assignees || []).map((a: any) => a.login),
    labels: (issue.labels || []).map((l: any) => l.name || l),
    createdAt: issue.created_at,
    closedAt: issue.closed_at,
    commentCount: issue.comments ?? 0,
    url: issue.html_url,
  }));

  console.log(`[normalize] Normalized ${normalizedIssues.length} issues`);

  // Build engineer data grouped by login
  const engineerMap = new Map<string, EngineerData>();

  function getEngineer(login: string, avatarUrl: string): EngineerData {
    if (!engineerMap.has(login)) {
      engineerMap.set(login, {
        login,
        avatarUrl,
        pullRequests: [],
        reviewsGiven: [],
        reviewsReceived: [],
        commentsGiven: [],
        issues: [],
        isBot: false,
        botConfidence: 0,
      });
    }
    return engineerMap.get(login)!;
  }

  // Assign PRs to authors
  for (const pr of normalizedPRs) {
    const author = pr.author;
    const avatarUrl = rawPRs.find((r) => r.number === pr.number)?.author?.avatarUrl ?? '';
    const engineer = getEngineer(author, avatarUrl);
    engineer.pullRequests.push(pr);

    for (const review of pr.reviews) {
      const reviewer = getEngineer(review.author, '');
      reviewer.reviewsGiven.push(review);
      if (review.author !== pr.author) {
        engineer.reviewsReceived.push(review);
      }
    }
  }

  // Assign issues
  for (const issue of normalizedIssues) {
    const engineer = getEngineer(issue.author, '');
    engineer.issues.push(issue);
  }

  const engineers = Array.from(engineerMap.values());
  console.log(`[normalize] Built data for ${engineers.length} engineers`);

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify({ engineers, prs: normalizedPRs, issues: normalizedIssues }, null, 2));
  console.log(`[normalize] Saved to ${OUTPUT_FILE}`);
}

if (require.main === module || process.argv[1]?.endsWith('normalize.ts')) {
  const dryRun = process.argv.includes('--dry-run');
  normalize(dryRun);
}

export { normalize };
