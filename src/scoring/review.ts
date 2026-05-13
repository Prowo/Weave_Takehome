import type { EngineerData, NormalizedReview } from '../types/normalized';
import type { DimensionScore, EvidenceItem } from '../types/scoring';

export const REVIEW_WEIGHTS = {
  volume: 0.25,
  substantiveness: 0.25,
  stateEngagement: 0.20,
  complexityEngagement: 0.15,
  crossAuthorDiversity: 0.15,
} as const;

/**
 * Count words in a string. Returns the wordCount from the review if available.
 */
function reviewWordCount(review: NormalizedReview): number {
  return review.wordCount;
}

/**
 * Determine if a review is a "rubber stamp": APPROVED with fewer than 5 words.
 */
function isRubberStamp(review: NormalizedReview): boolean {
  return review.state === 'APPROVED' && reviewWordCount(review) < 5;
}

/**
 * Determine if a review is substantive: more than 20 words.
 */
function isSubstantive(review: NormalizedReview): boolean {
  return reviewWordCount(review) > 20;
}

/**
 * Score the review dimension for an engineer.
 */
export function scoreReview(engineer: EngineerData): DimensionScore {
  const reviews = engineer.reviewsGiven.filter(r => !r.isBot);

  if (reviews.length === 0) {
    return {
      name: 'review',
      rawScore: 0,
      penalty: 0,
      finalScore: 0,
      confidence: 0,
      evidence: [
        {
          type: 'negative',
          description: 'No reviews found for this engineer',
          metric: 'Review Count',
          value: 0,
        },
      ],
    };
  }

  // --- Component scores ---

  // 1. Review volume (0-100, diminishing returns via sqrt)
  const volumeScore = Math.min(100, Math.sqrt(reviews.length) * 15);

  // 2. Average substantiveness (0-100)
  // >20 words = substantive, <5 = rubber stamp
  const avgWords = reviews.reduce((sum, r) => sum + reviewWordCount(r), 0) / reviews.length;
  // Map: 0 words -> 0, 5 words -> 25, 20 words -> 60, 50+ words -> 100
  const substantiveScore = Math.min(100, avgWords * 2);

  // 3. Review state distribution score (0-100)
  // Value CHANGES_REQUESTED and COMMENTED more than pure APPROVED
  const stateCounts = { APPROVED: 0, CHANGES_REQUESTED: 0, COMMENTED: 0, DISMISSED: 0 };
  for (const r of reviews) {
    stateCounts[r.state]++;
  }
  const totalReviews = reviews.length;
  const engagementRate =
    (stateCounts.CHANGES_REQUESTED + stateCounts.COMMENTED) / totalReviews;
  // High engagement (CR+COMMENTED) is valued: 0% -> 30, 50% -> 70, 100% -> 100
  const stateScore = 30 + 70 * engagementRate;

  // 4. Reviews on complex PRs (0-100)
  // Look up the PRs that were reviewed and measure their complexity
  const reviewedPRNumbers = new Set(reviews.map(r => r.prNumber));
  const reviewedPRs = engineer.pullRequests.filter(p => reviewedPRNumbers.has(p.number));
  // Also include reviews on others' PRs -- we approximate complexity from what we can see
  // Use the reviews themselves: we don't have the target PR data directly,
  // so we count how many distinct PRs they reviewed as a proxy
  const distinctPRsReviewed = reviewedPRNumbers.size;
  const complexityEngagementScore = Math.min(100, distinctPRsReviewed * 8);

  // 5. Cross-author diversity (0-100)
  // Unique PR authors reviewed (not their own PRs)
  // Since reviewsGiven don't directly store the PR author, we use the PRs we can see
  // For a more complete picture, we check reviews on PRs by other authors in the dataset
  const ownPRNumbers = new Set(engineer.pullRequests.map(p => p.number));
  const externalReviews = reviews.filter(r => !ownPRNumbers.has(r.prNumber));
  const crossAuthorScore = Math.min(100, externalReviews.length * 10);

  // --- Rubber stamp penalty ---
  const rubberStampCount = reviews.filter(isRubberStamp).length;
  const rubberStampFraction = rubberStampCount / totalReviews;
  // Penalty reduces the raw score proportionally (0% to 50% reduction)
  const rubberStampPenalty = rubberStampFraction * 0.5;

  // --- Weighted composite (before rubber stamp penalty) ---
  const baseScore =
    0.25 * volumeScore +
    0.25 * substantiveScore +
    0.20 * stateScore +
    0.15 * complexityEngagementScore +
    0.15 * crossAuthorScore;

  // Apply rubber stamp penalty
  const rawScore = baseScore * (1 - rubberStampPenalty);

  // --- Evidence ---
  const evidence: EvidenceItem[] = [];

  // Top 3 most substantive reviews
  const sortedBySubstance = [...reviews]
    .map(r => ({ review: r, words: reviewWordCount(r) }))
    .sort((a, b) => b.words - a.words)
    .slice(0, 3);

  for (const { review, words } of sortedBySubstance) {
    evidence.push({
      type: isSubstantive(review) ? 'positive' : 'neutral',
      description: `${review.state} review with ${words} words on PR #${review.prNumber}`,
      metric: 'Review Word Count',
      value: words,
    });
  }

  // Review count stat
  evidence.push({
    type: totalReviews >= 10 ? 'positive' : totalReviews >= 5 ? 'neutral' : 'negative',
    description: `Total reviews given: ${totalReviews} (${stateCounts.APPROVED} approved, ${stateCounts.CHANGES_REQUESTED} changes requested, ${stateCounts.COMMENTED} commented)`,
    metric: 'Review Count',
    value: totalReviews,
  });

  // Rubber stamp fraction
  evidence.push({
    type: rubberStampFraction > 0.5 ? 'negative' : rubberStampFraction > 0.2 ? 'neutral' : 'positive',
    description: `Rubber stamp fraction: ${rubberStampCount} of ${totalReviews} reviews are APPROVED with <5 words`,
    metric: 'Rubber Stamp Rate',
    value: `${Math.round(rubberStampFraction * 100)}%`,
  });

  return {
    name: 'review',
    rawScore: Math.round(rawScore * 100) / 100,
    penalty: 0,
    finalScore: Math.round(rawScore * 100) / 100,
    confidence: 0,
    evidence,
  };
}
