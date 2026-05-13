import type { EngineerData } from '../types/normalized';
import type { DimensionName } from '../types/scoring';

/**
 * Map a count to a confidence value using threshold bands.
 * <3 -> 0.3, 3-10 -> 0.6, 10-30 -> 0.8, >30 -> 0.95
 */
function sampleSizeConfidence(count: number): number {
  if (count < 3) return 0.3;
  if (count < 10) return 0.6;
  if (count < 30) return 0.8;
  return 0.95;
}

/**
 * Check data completeness: do PRs have review data attached?
 * Returns a multiplier between 0.7 and 1.0.
 */
function dataCompleteness(engineer: EngineerData): number {
  const prs = engineer.pullRequests;
  if (prs.length === 0) return 0.7;

  // Check if PRs have review data
  const prsWithReviews = prs.filter(p => p.reviewCount > 0 || p.reviews.length > 0);
  const reviewCoverage = prsWithReviews.length / prs.length;

  // If review coverage is low, reduce confidence slightly
  // Full coverage -> 1.0, zero coverage -> 0.85
  return 0.85 + 0.15 * reviewCoverage;
}

/**
 * Calculate confidence (0-1) for a given dimension based on sample size
 * and data completeness.
 *
 * Confidence levels:
 *   high: > 0.7
 *   medium: 0.4 - 0.7
 *   low: < 0.4
 */
export function calculateConfidence(
  engineer: EngineerData,
  dimension: DimensionName,
): number {
  let sampleCount = 0;

  switch (dimension) {
    case 'delivery': {
      // Based on PR count
      sampleCount = engineer.pullRequests.length;
      break;
    }
    case 'review': {
      // Based on reviews given count
      sampleCount = engineer.reviewsGiven.filter(r => !r.isBot).length;
      break;
    }
    case 'ownership': {
      // Based on distinct directories touched
      const dirs = new Set<string>();
      for (const pr of engineer.pullRequests) {
        for (const file of pr.files) {
          const parts = file.filename.split('/');
          if (parts.length > 1) dirs.add(parts[0]);
        }
      }
      sampleCount = dirs.size;
      break;
    }
    case 'collaboration': {
      // Based on unique collaborators
      const collaborators = new Set<string>();
      for (const r of engineer.reviewsReceived) {
        if (!r.isBot && r.author !== engineer.login) {
          collaborators.add(r.author);
        }
      }
      for (const c of engineer.commentsGiven) {
        if (!c.isBot && c.author !== engineer.login) {
          collaborators.add(c.author);
        }
      }
      sampleCount = collaborators.size;
      break;
    }
    case 'complexity': {
      // Based on PRs with meaningful size (at least small)
      sampleCount = engineer.pullRequests.filter(
        p => p.sizeCategory !== 'tiny',
      ).length;
      break;
    }
  }

  const sampleConfidence = sampleSizeConfidence(sampleCount);
  const completeness = dataCompleteness(engineer);

  return Math.round(sampleConfidence * completeness * 1000) / 1000;
}
