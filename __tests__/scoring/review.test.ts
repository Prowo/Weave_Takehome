import { describe, it, expect } from '@jest/globals';
import { scoreReview } from '../../src/scoring/review';
import { createMockEngineer, createMockReview, createReviews } from '../helpers';

describe('scoreReview', () => {
  it('substantive reviews (20+ words) score higher than "LGTM" reviews', () => {
    const substantiveEngineer = createMockEngineer({
      login: 'substantive-reviewer',
      reviewsGiven: createReviews(10, {
        author: 'substantive-reviewer',
        state: 'APPROVED',
        body: 'This implementation looks solid. I would suggest refactoring the database query to use a prepared statement for better performance. Also consider adding error handling for the edge case where the user is not found.',
        wordCount: 35,
      }),
    });

    const lgtmEngineer = createMockEngineer({
      login: 'lgtm-reviewer',
      reviewsGiven: createReviews(10, {
        author: 'lgtm-reviewer',
        state: 'APPROVED',
        body: 'LGTM',
        wordCount: 1,
      }),
    });

    const substantiveScore = scoreReview(substantiveEngineer);
    const lgtmScore = scoreReview(lgtmEngineer);

    expect(substantiveScore.rawScore).toBeGreaterThan(lgtmScore.rawScore);
  });

  it('mix of CHANGES_REQUESTED and COMMENTED is valued', () => {
    const mixedStateEngineer = createMockEngineer({
      login: 'mixed-reviewer',
      reviewsGiven: [
        ...createReviews(3, {
          author: 'mixed-reviewer',
          state: 'CHANGES_REQUESTED',
          body: 'Please refactor this to use a more idiomatic pattern. The current approach has potential race conditions.',
          wordCount: 15,
        }),
        ...createReviews(3, {
          author: 'mixed-reviewer',
          state: 'COMMENTED',
          body: 'Have you considered using a different algorithm here? The current one has O(n^2) complexity.',
          wordCount: 15,
        }),
        ...createReviews(2, {
          author: 'mixed-reviewer',
          state: 'APPROVED',
          body: 'Looks good after the changes. The implementation is clean.',
          wordCount: 9,
        }),
      ],
    });

    const approvedOnlyEngineer = createMockEngineer({
      login: 'approved-only',
      reviewsGiven: createReviews(8, {
        author: 'approved-only',
        state: 'APPROVED',
        body: 'Looks good after the changes. The implementation is clean.',
        wordCount: 9,
      }),
    });

    const mixedScore = scoreReview(mixedStateEngineer);
    const approvedOnlyScore = scoreReview(approvedOnlyEngineer);

    // Mixed states (CR + COMMENTED) should score higher than APPROVED-only
    expect(mixedScore.rawScore).toBeGreaterThan(approvedOnlyScore.rawScore);
  });

  it('rubber stamp penalty reduces score appropriately', () => {
    // All reviews are APPROVED with <5 words (rubber stamps)
    const rubberStampEngineer = createMockEngineer({
      login: 'rubber-stamper',
      reviewsGiven: createReviews(10, {
        author: 'rubber-stamper',
        state: 'APPROVED',
        body: 'ok',
        wordCount: 1,
      }),
    });

    const normalEngineer = createMockEngineer({
      login: 'normal-reviewer',
      reviewsGiven: createReviews(10, {
        author: 'normal-reviewer',
        state: 'COMMENTED',
        body: 'I noticed a potential issue with the error handling in this section. Could you add a try-catch block around the database call? Also, the variable naming could be more descriptive.',
        wordCount: 30,
      }),
    });

    const rubberStampScore = scoreReview(rubberStampEngineer);
    const normalScore = scoreReview(normalEngineer);

    // Rubber stamper should score significantly lower
    expect(rubberStampScore.rawScore).toBeLessThan(normalScore.rawScore);

    // Verify rubber stamp evidence is present
    const rubberStampEvidence = rubberStampScore.evidence.find(
      e => e.metric === 'Rubber Stamp Rate'
    );
    expect(rubberStampEvidence).toBeDefined();
    expect(rubberStampEvidence!.type).toBe('negative');
  });

  it('returns zero score for engineer with no reviews', () => {
    const noReviewsEngineer = createMockEngineer({
      reviewsGiven: [],
    });

    const score = scoreReview(noReviewsEngineer);

    expect(score.rawScore).toBe(0);
    expect(score.name).toBe('review');
    expect(score.evidence).toHaveLength(1);
    expect(score.evidence[0].type).toBe('negative');
  });

  it('excludes bot reviews from scoring', () => {
    const botReviewsEngineer = createMockEngineer({
      login: 'only-bot-reviews',
      reviewsGiven: [
        createMockReview({ author: 'only-bot-reviews', isBot: true, body: 'Automated review', wordCount: 2 }),
        createMockReview({ author: 'only-bot-reviews', isBot: true, state: 'APPROVED', body: 'ok', wordCount: 1 }),
      ],
    });

    const score = scoreReview(botReviewsEngineer);

    // Only bot reviews -> filtered out -> zero score
    expect(score.rawScore).toBe(0);
  });

  it('produces evidence items for reviews', () => {
    const engineer = createMockEngineer({
      login: 'evidence-engineer',
      reviewsGiven: createReviews(5, {
        author: 'evidence-engineer',
        body: 'This is a thorough review with detailed feedback on the implementation approach.',
        wordCount: 14,
      }),
    });

    const score = scoreReview(engineer);

    expect(score.evidence.length).toBeGreaterThan(0);
    expect(score.evidence.some(e => e.metric === 'Review Count')).toBe(true);
  });
});
