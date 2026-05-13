import type { EngineerData, NormalizedPR } from '../types/normalized';
import type { AntiGamingPenalty } from '../types/scoring';

/**
 * Detect if a PR looks automated: bot-authored, dependency bumps, auto-formatting.
 */
function looksAutomated(pr: NormalizedPR): boolean {
  // Bot-authored
  if (pr.isBotAuthored) return true;
  // Automation label
  if (pr.automationLabel) return true;
  // Dependency bump patterns in title
  const autoPatterns = /^(?:chore\(deps\)|bump|update.*dependencies|automated|auto-format)/i;
  if (autoPatterns.test(pr.title)) return true;
  return false;
}

/**
 * Detect if a PR is a tiny change: <=10 lines changed AND <=2 files.
 */
function isTinyChange(pr: NormalizedPR): boolean {
  return pr.linesChanged <= 10 && pr.changedFiles <= 2;
}

/**
 * Calculate anti-gaming penalties for an engineer.
 *
 * These penalties detect and down-weight patterns that inflate metrics
 * without genuine engineering impact: automation, trivial changes, generic reviews.
 */
export function calculateAntiGamingPenalties(engineer: EngineerData): AntiGamingPenalty {
  const prs = engineer.pullRequests;
  const reviews = engineer.reviewsGiven.filter(r => !r.isBot);
  const details: string[] = [];

  // --- Automation penalty ---
  let automationFraction = 0;
  if (prs.length > 0) {
    const automatedPRs = prs.filter(looksAutomated);
    automationFraction = automatedPRs.length / prs.length;
    if (automationFraction > 0) {
      details.push(
        `${automatedPRs.length} of ${prs.length} PRs appear automated (bot-authored, dependency bumps, auto-formatting): ${Math.round(automationFraction * 100)}% penalty weight`,
      );
    }
  }

  // --- Tiny change penalty ---
  let tinyChangeFraction = 0;
  if (prs.length > 0) {
    const tinyPRs = prs.filter(isTinyChange);
    tinyChangeFraction = tinyPRs.length / prs.length;
    if (tinyChangeFraction > 0) {
      details.push(
        `${tinyPRs.length} of ${prs.length} PRs are tiny changes (<=10 lines, <=2 files): ${Math.round(tinyChangeFraction * 100)}% penalty weight`,
      );
    }
  }

  // --- Generic review penalty ---
  let genericReviewFraction = 0;
  if (reviews.length > 0) {
    const genericReviews = reviews.filter(
      r => r.state === 'APPROVED' && r.wordCount < 5,
    );
    genericReviewFraction = genericReviews.length / reviews.length;
    if (genericReviewFraction > 0) {
      details.push(
        `${genericReviews.length} of ${reviews.length} reviews are generic (APPROVED with <5 words): ${Math.round(genericReviewFraction * 100)}% penalty weight`,
      );
    }
  }

  // --- Total penalty: weighted combination ---
  // Automation is the strongest signal of gaming: 50% weight
  // Tiny changes suggest inflating PR count: 30% weight
  // Generic reviews suggest inflating review count: 20% weight
  // The total penalty is the weighted fraction, capped at 0.8 (never fully zero out a score)
  const totalPenalty = Math.min(
    0.8,
    automationFraction * 0.50 +
    tinyChangeFraction * 0.30 +
    genericReviewFraction * 0.20,
  );

  if (totalPenalty > 0) {
    details.push(
      `Total anti-gaming penalty: ${Math.round(totalPenalty * 100)}% reduction applied to dimension scores`,
    );
  }

  return {
    automationPenalty: Math.round(automationFraction * 1000) / 1000,
    tinyChangePenalty: Math.round(tinyChangeFraction * 1000) / 1000,
    genericReviewPenalty: Math.round(genericReviewFraction * 1000) / 1000,
    totalPenalty: Math.round(totalPenalty * 1000) / 1000,
    details,
  };
}
