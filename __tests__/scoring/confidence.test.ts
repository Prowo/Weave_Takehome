import { describe, it, expect } from '@jest/globals';
import { calculateConfidence } from '../../src/scoring/confidence';
import { createMockEngineer, createMockPR, createMergedPRs, createReviews } from '../helpers';

describe('calculateConfidence', () => {
  it('engineer with 1 PR has low confidence (<0.5)', () => {
    const engineer = createMockEngineer({
      pullRequests: [
        createMockPR({ state: 'merged', linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
      ],
    });

    const confidence = calculateConfidence(engineer, 'delivery');

    expect(confidence).toBeLessThan(0.5);
  });

  it('engineer with 50 PRs has high confidence (>0.7)', () => {
    const engineer = createMockEngineer({
      pullRequests: createMergedPRs(50, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
    });

    const confidence = calculateConfidence(engineer, 'delivery');

    expect(confidence).toBeGreaterThan(0.7);
  });

  it('confidence increases with more data', () => {
    const engineers = [
      createMockEngineer({
        login: 'few-prs',
        pullRequests: createMergedPRs(2, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
      }),
      createMockEngineer({
        login: 'moderate-prs',
        pullRequests: createMergedPRs(10, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
      }),
      createMockEngineer({
        login: 'many-prs',
        pullRequests: createMergedPRs(40, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
      }),
    ];

    const confidences = engineers.map(e => calculateConfidence(e, 'delivery'));

    // Confidence should increase with more PRs
    expect(confidences[0]).toBeLessThan(confidences[1]);
    expect(confidences[1]).toBeLessThan(confidences[2]);
  });

  it('confidence for review dimension is based on reviews given', () => {
    const fewReviews = createMockEngineer({
      login: 'few-reviews',
      reviewsGiven: createReviews(2, { wordCount: 20 }),
    });
    const manyReviews = createMockEngineer({
      login: 'many-reviews',
      reviewsGiven: createReviews(40, { wordCount: 20 }),
    });

    const fewConfidence = calculateConfidence(fewReviews, 'review');
    const manyConfidence = calculateConfidence(manyReviews, 'review');

    expect(fewConfidence).toBeLessThan(manyConfidence);
    expect(manyConfidence).toBeGreaterThan(0.7);
  });

  it('confidence for complexity dimension excludes tiny PRs', () => {
    // Only tiny PRs -> sampleCount = 0 -> very low confidence
    const tinyOnlyEngineer = createMockEngineer({
      login: 'tiny-only',
      pullRequests: createMergedPRs(20, {
        linesChanged: 5,
        additions: 3,
        deletions: 2,
        changedFiles: 1,
        sizeCategory: 'tiny',
      }),
    });

    // Mix of sizes -> sampleCount = number of non-tiny PRs
    const mixedEngineer = createMockEngineer({
      login: 'mixed-sizes',
      pullRequests: [
        ...createMergedPRs(10, {
          linesChanged: 5,
          additions: 3,
          deletions: 2,
          changedFiles: 1,
          sizeCategory: 'tiny',
        }),
        ...createMergedPRs(10, {
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
          sizeCategory: 'medium',
        }),
      ],
    });

    const tinyConfidence = calculateConfidence(tinyOnlyEngineer, 'complexity');
    const mixedConfidence = calculateConfidence(mixedEngineer, 'complexity');

    // Tiny-only should have lower confidence for complexity since those PRs
    // don't demonstrate complexity
    expect(tinyConfidence).toBeLessThan(mixedConfidence);
  });

  it('confidence value is between 0 and 1', () => {
    const dimensions: Array<'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity'> =
      ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

    const engineer = createMockEngineer({
      pullRequests: createMergedPRs(15, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
      reviewsGiven: createReviews(10, { wordCount: 20 }),
    });

    for (const dim of dimensions) {
      const confidence = calculateConfidence(engineer, dim);
      expect(confidence).toBeGreaterThanOrEqual(0);
      expect(confidence).toBeLessThanOrEqual(1);
    }
  });
});
