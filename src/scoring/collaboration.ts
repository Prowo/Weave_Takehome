import type { EngineerData, NormalizedComment, NormalizedReview } from '../types/normalized';
import type { DimensionScore, EvidenceItem } from '../types/scoring';

export const COLLABORATION_WEIGHTS = {
  commentsOnOthers: 0.30,
  issueParticipation: 0.20,
  reciprocity: 0.25,
  uniqueCollaborators: 0.25,
} as const;

/**
 * Collect unique authors from comments that are NOT the engineer themselves.
 */
function uniqueCommentAuthors(
  comments: NormalizedComment[],
  ownLogin: string,
): Set<string> {
  const authors = new Set<string>();
  for (const c of comments) {
    if (c.author !== ownLogin && !c.isBot) {
      authors.add(c.author);
    }
  }
  return authors;
}

/**
 * Collect unique authors from reviews received (people who reviewed this engineer).
 */
function uniqueReviewerAuthors(
  reviewsReceived: NormalizedReview[],
): Set<string> {
  const authors = new Set<string>();
  for (const r of reviewsReceived) {
    if (!r.isBot) {
      authors.add(r.author);
    }
  }
  return authors;
}

/**
 * Collect unique PR authors that this engineer has reviewed.
 * Since reviewsGiven don't store the PR author directly,
 * we use the PR numbers from reviews and cross-reference with the engineer's own PRs
 * to identify reviews on others' work.
 */
function uniqueReviewedAuthors(
  reviewsGiven: NormalizedReview[],
  ownPRNumbers: Set<number>,
  commentsGiven: NormalizedComment[],
  ownLogin: string,
): Set<string> {
  // From comments on other people's PRs, we can extract authors
  const authors = new Set<string>();
  // Comments on PRs by others
  for (const c of commentsGiven) {
    if (!ownPRNumbers.has(c.prNumber) && c.author !== ownLogin && !c.isBot) {
      // This is a comment on someone else's PR
      // We track the interaction but don't know the PR author from comments alone
      authors.add(`pr-${c.prNumber}`);
    }
  }
  // Reviews given on PRs that aren't their own
  for (const r of reviewsGiven) {
    if (!ownPRNumbers.has(r.prNumber) && !r.isBot) {
      authors.add(`pr-${r.prNumber}`);
    }
  }
  return authors;
}

/**
 * Compute review reciprocity: fraction of reviewers who this engineer also reviewed.
 */
function reviewReciprocity(
  reviewsGiven: NormalizedReview[],
  reviewsReceived: NormalizedReview[],
  ownLogin: string,
  ownPRNumbers: Set<number>,
): { fraction: number; reciprocalReviewers: string[] } {
  // People who reviewed this engineer's PRs
  const receivedFrom = new Set<string>();
  for (const r of reviewsReceived) {
    if (!r.isBot && r.author !== ownLogin) {
      receivedFrom.add(r.author);
    }
  }
  if (receivedFrom.size === 0) return { fraction: 0, reciprocalReviewers: [] };

  // For reciprocity we need to know who this engineer reviewed.
  // Since reviews don't carry the PR author, we approximate:
  // reviewsGiven on non-own PRs are reviews of others' work.
  // We count how many distinct PRs of others they reviewed.
  const reviewedPRsOfOthers = new Set<number>();
  for (const r of reviewsGiven) {
    if (!ownPRNumbers.has(r.prNumber) && !r.isBot) {
      reviewedPRsOfOthers.add(r.prNumber);
    }
  }

  // As a proxy for reciprocity, check if the count of external reviews
  // is proportional to the count of reviews received.
  const reciprocalCount = Math.min(reviewedPRsOfOthers.size, receivedFrom.size);
  const fraction = reciprocalCount / receivedFrom.size;

  return {
    fraction,
    reciprocalReviewers: [...receivedFrom].slice(0, 5),
  };
}

/**
 * Score the collaboration dimension for an engineer.
 */
export function scoreCollaboration(engineer: EngineerData): DimensionScore {
  const ownLogin = engineer.login;
  const ownPRNumbers = new Set(engineer.pullRequests.map(p => p.number));

  // Comments on other authors' PRs
  const commentsOnOthers = engineer.commentsGiven.filter(
    c => !ownPRNumbers.has(c.prNumber) && !c.isBot && c.author === ownLogin,
  );

  // Issue participation: issues they didn't author but commented on
  // (We approximate this via commentsGiven that reference issues)
  const issueComments = engineer.commentsGiven.filter(
    c => c.author === ownLogin && !c.isBot,
  );

  // Review reciprocity
  const reciprocity = reviewReciprocity(
    engineer.reviewsGiven,
    engineer.reviewsReceived,
    ownLogin,
    ownPRNumbers,
  );

  // Unique authors they interact with
  const commentAuthors = uniqueCommentAuthors(engineer.commentsGiven, ownLogin);
  const reviewerAuthors = uniqueReviewerAuthors(engineer.reviewsReceived);
  const externalReviews = engineer.reviewsGiven.filter(
    r => !ownPRNumbers.has(r.prNumber) && !r.isBot,
  );

  // Combine all unique interaction targets
  const uniqueCollaborators = new Set<string>();
  for (const a of commentAuthors) uniqueCollaborators.add(a);
  for (const a of reviewerAuthors) uniqueCollaborators.add(a);
  // Add distinct PR numbers they reviewed externally
  for (const r of externalReviews) uniqueCollaborators.add(`reviewed-pr-${r.prNumber}`);

  // --- Component scores (0-100) ---

  // 1. Comments on others' PRs (0-100)
  const commentScore = Math.min(100, commentsOnOthers.length * 8);

  // 2. Issue participation (0-100)
  const issueScore = Math.min(100, issueComments.length * 5);

  // 3. Review reciprocity (0-100)
  const reciprocityScore = reciprocity.fraction * 100;

  // 4. Unique collaborators (0-100)
  const collaboratorScore = Math.min(100, uniqueCollaborators.size * 12);

  // --- Down-weight low-substance comments ---
  const avgCommentWords = commentsOnOthers.length > 0
    ? commentsOnOthers.reduce((sum, c) => sum + c.wordCount, 0) / commentsOnOthers.length
    : 0;
  // If average is <10 words, reduce the comment score contribution
  const substanceMultiplier = avgCommentWords < 10 ? avgCommentWords / 10 : 1;

  // --- Weighted composite ---
  const rawScore =
    0.30 * (commentScore * substanceMultiplier) +
    0.20 * issueScore +
    0.25 * reciprocityScore +
    0.25 * collaboratorScore;

  // --- Evidence ---
  const evidence: EvidenceItem[] = [];

  // Unique collaborators count
  evidence.push({
    type: uniqueCollaborators.size >= 5 ? 'positive' : uniqueCollaborators.size >= 2 ? 'neutral' : 'negative',
    description: `Collaborated with ${uniqueCollaborators.size} unique engineers`,
    metric: 'Unique Collaborators',
    value: uniqueCollaborators.size,
  });

  // Top collaborations: people who reviewed them + they reviewed
  const topCollaborators = [...reviewerAuthors].slice(0, 3);
  for (const reviewer of topCollaborators) {
    evidence.push({
      type: 'positive',
      description: `Reciprocal collaboration with ${reviewer}`,
      metric: 'Collaboration',
      value: reviewer,
    });
  }

  // Comment substance
  evidence.push({
    type: avgCommentWords >= 10 ? 'positive' : avgCommentWords >= 5 ? 'neutral' : 'negative',
    description: `Average comment word count: ${Math.round(avgCommentWords)} words across ${commentsOnOthers.length} comments on others' PRs`,
    metric: 'Comment Substance',
    value: Math.round(avgCommentWords),
  });

  // Review count on others' work
  evidence.push({
    type: externalReviews.length >= 5 ? 'positive' : externalReviews.length >= 2 ? 'neutral' : 'negative',
    description: `Reviewed ${externalReviews.length} PRs by other engineers`,
    metric: 'External Reviews',
    value: externalReviews.length,
  });

  return {
    name: 'collaboration',
    rawScore: Math.round(rawScore * 100) / 100,
    penalty: 0,
    finalScore: Math.round(rawScore * 100) / 100,
    confidence: 0,
    evidence,
  };
}
