import type { EngineerData, NormalizedPR } from '../types/normalized';
import type { DimensionScore, EvidenceItem } from '../types/scoring';

export const DELIVERY_WEIGHTS = {
  mergeCount: 0.30,
  sizeDistribution: 0.20,
  mergeRate: 0.20,
  linesChanged: 0.15,
  issueClosing: 0.15,
} as const;

/**
 * Recency weight: more recent PRs contribute more.
 * Uses a linear decay from 1.0 (most recent) to 0.5 (oldest).
 */
function recencyWeight(pr: NormalizedPR, allPRs: NormalizedPR[]): number {
  if (allPRs.length <= 1) return 1.0;
  const dates = allPRs.map(p => new Date(p.mergedAt ?? p.createdAt).getTime());
  const minDate = Math.min(...dates);
  const maxDate = Math.max(...dates);
  const range = maxDate - minDate;
  if (range === 0) return 1.0;
  const prDate = new Date(pr.mergedAt ?? pr.createdAt).getTime();
  return 0.5 + 0.5 * ((prDate - minDate) / range);
}

/**
 * Size distribution score: reward medium/large, slightly penalize only-tiny.
 */
function sizeDistributionScore(prs: NormalizedPR[]): number {
  if (prs.length === 0) return 0;
  const counts = { tiny: 0, small: 0, medium: 0, large: 0, XL: 0 };
  for (const pr of prs) {
    counts[pr.sizeCategory]++;
  }
  const total = prs.length;
  const valuedFraction =
    (counts.medium + counts.large + counts.XL) / total;
  const onlyTiny = counts.tiny === total;
  if (onlyTiny) return 30;
  return 40 + 60 * valuedFraction;
}

/**
 * Merge rate: fraction of closed PRs that were merged (not just closed).
 */
function mergeRate(prs: NormalizedPR[]): number {
  const closed = prs.filter(p => p.state === 'closed' || p.state === 'merged');
  if (closed.length === 0) return 0;
  const merged = closed.filter(p => p.state === 'merged');
  return merged.length / closed.length;
}

/**
 * Lines changed with diminishing returns (log scale), mapped to 0-100.
 */
function linesChangedScore(prs: NormalizedPR[]): number {
  const totalLines = prs.reduce((sum, p) => sum + p.linesChanged, 0);
  if (totalLines === 0) return 0;
  // log scale: log(1)=0, log(100)~4.6, log(1000)~6.9, log(10000)~9.2
  // Normalize to 0-100 by dividing by ~10 (log(22000)) and capping at 100
  return Math.min(100, (Math.log(totalLines + 1) / Math.log(22000)) * 100);
}

/**
 * Count PRs that close issues (title/description patterns).
 */
function countIssueClosingPRs(prs: NormalizedPR[]): number {
  const pattern = /(?:fixes|closes|resolves|fix|close|resolve)\s+#\d+/i;
  return prs.filter(
    p => pattern.test(p.title),
  ).length;
}

/**
 * Compute a weighted PR contribution score for ranking top PRs.
 */
function prContribution(pr: NormalizedPR, allPRs: NormalizedPR[]): number {
  const recency = recencyWeight(pr, allPRs);
  const sizeMultiplier =
    pr.sizeCategory === 'tiny' ? 0.5 :
    pr.sizeCategory === 'small' ? 0.8 :
    pr.sizeCategory === 'medium' ? 1.2 :
    pr.sizeCategory === 'large' ? 1.5 : 2.0;
  return recency * sizeMultiplier * Math.log(pr.linesChanged + 1);
}

/**
 * Score the delivery dimension for an engineer.
 */
export function scoreDelivery(engineer: EngineerData): DimensionScore {
  const prs = engineer.pullRequests;
  const mergedPRs = prs.filter(p => p.state === 'merged');

  if (prs.length === 0) {
    return {
      name: 'delivery',
      rawScore: 0,
      penalty: 0,
      finalScore: 0,
      confidence: 0,
      evidence: [
        {
          type: 'negative',
          description: 'No pull requests found for this engineer',
          metric: 'PR Count',
          value: 0,
        },
      ],
    };
  }

  // --- Component scores (each 0-100) ---

  // 1. Merged PR count with recency weighting (0-100)
  const recencyWeightedCount = mergedPRs.reduce(
    (sum, pr) => sum + recencyWeight(pr, mergedPRs),
    0,
  );
  // Cap at ~30 merged PRs for full score
  const mergeCountScore = Math.min(100, (recencyWeightedCount / 30) * 100);

  // 2. Size distribution (0-100)
  const sizeScore = sizeDistributionScore(mergedPRs);

  // 3. Merge rate (0-100)
  const mRate = mergeRate(prs);
  const mergeRateScore = mRate * 100;

  // 4. Lines changed (0-100, log scale)
  const linesScore = linesChangedScore(mergedPRs);

  // 5. Issue-closing PRs bonus (0-100)
  const issueClosingCount = countIssueClosingPRs(mergedPRs);
  const issueClosingScore = Math.min(100, (issueClosingCount / 5) * 100);

  // --- Weighted composite ---
  const rawScore =
    0.30 * mergeCountScore +
    0.20 * sizeScore +
    0.20 * mergeRateScore +
    0.15 * linesScore +
    0.15 * issueClosingScore;

  // --- Evidence ---
  const evidence: EvidenceItem[] = [];

  // Top 3 merged PRs by contribution
  const sortedPRs = [...mergedPRs]
    .map(pr => ({ pr, contribution: prContribution(pr, mergedPRs) }))
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3);

  for (const { pr, contribution } of sortedPRs) {
    evidence.push({
      type: 'positive',
      description: `Merged PR: ${pr.title} (${pr.linesChanged} lines, ${pr.changedFiles} files)`,
      link: pr.url,
      metric: 'PR Contribution',
      value: Math.round(contribution * 100) / 100,
    });
  }

  // Merge rate stat
  evidence.push({
    type: mRate >= 0.7 ? 'positive' : mRate >= 0.4 ? 'neutral' : 'negative',
    description: `Merge rate: ${mergedPRs.length} of ${prs.filter(p => p.state === 'closed' || p.state === 'merged').length} closed PRs were merged`,
    metric: 'Merge Rate',
    value: `${Math.round(mRate * 100)}%`,
  });

  // Size distribution
  const sizeCounts = { tiny: 0, small: 0, medium: 0, large: 0, XL: 0 };
  for (const pr of mergedPRs) sizeCounts[pr.sizeCategory]++;
  evidence.push({
    type: 'neutral',
    description: `PR size distribution: ${Object.entries(sizeCounts).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${k}`).join(', ')}`,
    metric: 'Size Distribution',
    value: mergedPRs.length,
  });

  return {
    name: 'delivery',
    rawScore: Math.round(rawScore * 100) / 100,
    penalty: 0, // will be set by anti-gaming
    finalScore: Math.round(rawScore * 100) / 100, // will be recalculated
    confidence: 0, // will be set by confidence module
    evidence,
  };
}
