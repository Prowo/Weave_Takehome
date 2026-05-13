import type {
  NormalizedPR,
  NormalizedReview,
  NormalizedComment,
  NormalizedFile,
  NormalizedIssue,
  EngineerData,
} from '../src/types/normalized';

let idCounter = 1;

/**
 * Create a mock NormalizedPR with sensible defaults.
 * Override any fields via the `overrides` parameter.
 */
export function createMockPR(overrides: Partial<NormalizedPR> = {}): NormalizedPR {
  const linesChanged = overrides.linesChanged ?? (overrides.additions ?? 50) + (overrides.deletions ?? 20);
  const additions = overrides.additions ?? 50;
  const deletions = overrides.deletions ?? 20;
  const changedFiles = overrides.changedFiles ?? 3;

  const defaults: NormalizedPR = {
    number: idCounter++,
    title: 'feat(product-analytics): Add event tracking dashboard',
    author: 'test-engineer',
    state: 'merged',
    createdAt: '2025-06-01T00:00:00Z',
    mergedAt: '2025-06-02T00:00:00Z',
    labels: [],
    additions,
    deletions,
    changedFiles,
    commitCount: 1,
    reviewCount: 1,
    commentCount: 0,
    isDraft: false,
    url: 'https://github.com/PostHog/posthog/pull/1',
    conventionalType: 'feat',
    scope: 'product-analytics',
    reviews: [],
    comments: [],
    files: [
      {
        filename: 'src/components/Dashboard.tsx',
        extension: 'tsx',
        additions,
        deletions,
        status: 'modified',
        directory: 'src',
      },
    ],
    isBotAuthored: false,
    automationLabel: null,
    mergedBy: null,
    linesChanged,
    sizeCategory: linesChanged <= 10 ? 'tiny' : linesChanged <= 100 ? 'small' : linesChanged <= 500 ? 'medium' : linesChanged <= 1500 ? 'large' : 'XL',
  };

  return { ...defaults, ...overrides };
}

/**
 * Create a mock NormalizedReview with sensible defaults.
 */
export function createMockReview(overrides: Partial<NormalizedReview> = {}): NormalizedReview {
  const body = overrides.body ?? 'This looks good, but I have a few suggestions for the implementation. Consider extracting the logic into a separate helper function.';
  const defaults: NormalizedReview = {
    id: idCounter++,
    author: 'reviewer-1',
    state: 'APPROVED',
    body,
    submittedAt: '2025-06-01T12:00:00Z',
    isBot: false,
    wordCount: body.trim().split(/\s+/).filter(Boolean).length,
    prNumber: 1,
  };

  return { ...defaults, ...overrides };
}

/**
 * Create a mock NormalizedComment with sensible defaults.
 */
export function createMockComment(overrides: Partial<NormalizedComment> = {}): NormalizedComment {
  const body = overrides.body ?? 'Good point, I will update the logic accordingly.';
  const defaults: NormalizedComment = {
    id: idCounter++,
    author: 'test-engineer',
    body,
    createdAt: '2025-06-01T12:00:00Z',
    isBot: false,
    wordCount: body.trim().split(/\s+/).filter(Boolean).length,
    prNumber: 1,
  };

  return { ...defaults, ...overrides };
}

/**
 * Create a mock EngineerData with sensible defaults.
 * Override any fields via the `overrides` parameter.
 */
export function createMockEngineer(overrides: Partial<EngineerData> = {}): EngineerData {
  const prs = overrides.pullRequests ?? [
    createMockPR({ author: overrides.login ?? 'test-engineer' }),
  ];

  const defaults: EngineerData = {
    login: 'test-engineer',
    avatarUrl: 'https://avatars.githubusercontent.com/u/12345',
    pullRequests: prs,
    reviewsGiven: [],
    reviewsReceived: [],
    commentsGiven: [],
    issues: [],
    isBot: false,
    botConfidence: 0,
  };

  return { ...defaults, ...overrides };
}

/**
 * Helper to create many merged PRs for an engineer.
 */
export function createMergedPRs(count: number, overrides: Partial<NormalizedPR> = {}): NormalizedPR[] {
  return Array.from({ length: count }, (_, i) =>
    createMockPR({
      number: 1000 + i,
      state: 'merged',
      mergedAt: `2025-06-${String(Math.min(i + 1, 28)).padStart(2, '0')}T00:00:00Z`,
      ...overrides,
    })
  );
}

/**
 * Helper to create many reviews for an engineer.
 */
export function createReviews(count: number, overrides: Partial<NormalizedReview> = {}): NormalizedReview[] {
  return Array.from({ length: count }, (_, i) =>
    createMockReview({
      id: 2000 + i,
      prNumber: 100 + i,
      ...overrides,
    })
  );
}
