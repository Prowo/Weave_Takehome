import { describe, it, expect } from '@jest/globals';
import { calculateAntiGamingPenalties } from '../../src/scoring/anti-gaming';
import { createMockEngineer, createMockPR, createMockReview, createMergedPRs, createReviews } from '../helpers';

describe('calculateAntiGamingPenalties', () => {
  it('engineer with all automated PRs gets maximum automation penalty', () => {
    const automatedEngineer = createMockEngineer({
      login: 'auto-engineer',
      pullRequests: [
        createMockPR({ isBotAuthored: true, title: 'chore(deps): Bump express from 4.18 to 4.19', linesChanged: 10, changedFiles: 1 }),
        createMockPR({ isBotAuthored: true, title: 'bump eslint from 8.0 to 8.1', linesChanged: 5, changedFiles: 1 }),
        createMockPR({ isBotAuthored: true, title: 'update dependency posthog-js to 1.50', linesChanged: 8, changedFiles: 2 }),
        createMockPR({ isBotAuthored: true, title: 'automated format fix', linesChanged: 3, changedFiles: 1 }),
        createMockPR({ isBotAuthored: true, title: 'auto-format code style', linesChanged: 15, changedFiles: 3 }),
      ],
    });

    const penalties = calculateAntiGamingPenalties(automatedEngineer);

    // All PRs are automated -> automationFraction = 1.0
    expect(penalties.automationPenalty).toBe(1);
    // Total penalty should be significant (0.5 * 1.0 = 0.5 from automation alone, plus any tiny change penalty)
    expect(penalties.totalPenalty).toBeGreaterThanOrEqual(0.5);
    // Should have details explaining the penalty
    expect(penalties.details.length).toBeGreaterThan(0);
    expect(penalties.details.some(d => d.includes('automated'))).toBe(true);
  });

  it('engineer with all tiny PRs gets tiny change penalty', () => {
    const tinyPREngineer = createMockEngineer({
      login: 'tiny-pr-engineer',
      pullRequests: createMergedPRs(10, {
        linesChanged: 8,
        additions: 5,
        deletions: 3,
        changedFiles: 1,
        sizeCategory: 'tiny',
      }),
    });

    const penalties = calculateAntiGamingPenalties(tinyPREngineer);

    // All PRs are tiny -> tinyChangeFraction = 1.0
    expect(penalties.tinyChangePenalty).toBe(1);
    // Total penalty should include the tiny change weight (0.3 * 1.0 = 0.3)
    expect(penalties.totalPenalty).toBeGreaterThanOrEqual(0.3);
    expect(penalties.details.some(d => d.includes('tiny'))).toBe(true);
  });

  it('engineer with all generic reviews gets generic review penalty', () => {
    const genericReviewEngineer = createMockEngineer({
      login: 'generic-reviewer',
      reviewsGiven: createReviews(10, {
        author: 'generic-reviewer',
        state: 'APPROVED',
        body: 'LGTM',
        wordCount: 1,
      }),
    });

    const penalties = calculateAntiGamingPenalties(genericReviewEngineer);

    // All reviews are generic (APPROVED with <5 words) -> genericReviewFraction = 1.0
    expect(penalties.genericReviewPenalty).toBe(1);
    // Total penalty should include the generic review weight (0.2 * 1.0 = 0.2)
    expect(penalties.totalPenalty).toBeGreaterThanOrEqual(0.2);
    expect(penalties.details.some(d => d.includes('generic') || d.includes('APPROVED'))).toBe(true);
  });

  it('normal engineer gets minimal penalties', () => {
    const normalEngineer = createMockEngineer({
      login: 'normal-engineer',
      pullRequests: [
        ...createMergedPRs(8, {
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
          sizeCategory: 'medium',
        }),
        // A couple small PRs are fine
        createMockPR({ state: 'merged', linesChanged: 50, additions: 30, deletions: 20, changedFiles: 2, sizeCategory: 'small' }),
      ],
      reviewsGiven: [
        ...createReviews(6, {
          author: 'normal-engineer',
          state: 'COMMENTED',
          body: 'I have a few suggestions for improving the error handling here. Consider using a custom error class.',
          wordCount: 16,
        }),
        ...createReviews(3, {
          author: 'normal-engineer',
          state: 'APPROVED',
          body: 'Looks good to me. The implementation is clean and well-tested.',
          wordCount: 10,
        }),
      ],
    });

    const penalties = calculateAntiGamingPenalties(normalEngineer);

    // Normal engineer should have minimal penalties
    expect(penalties.totalPenalty).toBeLessThan(0.15);
    expect(penalties.automationPenalty).toBe(0);
  });

  it('total penalty is capped at 0.8', () => {
    // Worst case: all automated, all tiny, all generic reviews
    const worstCaseEngineer = createMockEngineer({
      login: 'worst-case',
      pullRequests: [
        createMockPR({ isBotAuthored: true, title: 'chore(deps): Bump deps', linesChanged: 5, changedFiles: 1 }),
        createMockPR({ isBotAuthored: true, title: 'bump something', linesChanged: 3, changedFiles: 1 }),
        createMockPR({ isBotAuthored: true, title: 'automated fix', linesChanged: 8, changedFiles: 2 }),
      ],
      reviewsGiven: createReviews(5, {
        author: 'worst-case',
        state: 'APPROVED',
        body: 'ok',
        wordCount: 1,
      }),
    });

    const penalties = calculateAntiGamingPenalties(worstCaseEngineer);

    // Should be capped at 0.8
    expect(penalties.totalPenalty).toBeLessThanOrEqual(0.8);
  });

  it('engineer with no PRs and no reviews gets zero penalty', () => {
    const emptyEngineer = createMockEngineer({
      pullRequests: [],
      reviewsGiven: [],
    });

    const penalties = calculateAntiGamingPenalties(emptyEngineer);

    expect(penalties.totalPenalty).toBe(0);
    expect(penalties.automationPenalty).toBe(0);
    expect(penalties.tinyChangePenalty).toBe(0);
    expect(penalties.genericReviewPenalty).toBe(0);
    expect(penalties.details).toHaveLength(0);
  });
});
