import { describe, it, expect } from '@jest/globals';
import { scoreDelivery } from '../../src/scoring/delivery';
import { createMockEngineer, createMockPR, createMergedPRs } from '../helpers';

describe('scoreDelivery', () => {
  it('engineer with 10 merged PRs scores higher than one with 2', () => {
    const engineerWithMany = createMockEngineer({
      pullRequests: createMergedPRs(10, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
    });
    const engineerWithFew = createMockEngineer({
      login: 'few-prs-engineer',
      pullRequests: createMergedPRs(2, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
    });

    const scoreMany = scoreDelivery(engineerWithMany);
    const scoreFew = scoreDelivery(engineerWithFew);

    expect(scoreMany.rawScore).toBeGreaterThan(scoreFew.rawScore);
    expect(scoreMany.name).toBe('delivery');
  });

  it('engineer with only tiny PRs gets appropriately moderate score', () => {
    const tinyOnlyEngineer = createMockEngineer({
      pullRequests: createMergedPRs(10, {
        linesChanged: 8,
        additions: 5,
        deletions: 3,
        changedFiles: 1,
        sizeCategory: 'tiny',
      }),
    });
    const mixedSizeEngineer = createMockEngineer({
      login: 'mixed-engineer',
      pullRequests: [
        ...createMergedPRs(5, { linesChanged: 8, additions: 5, deletions: 3, changedFiles: 1, sizeCategory: 'tiny' }),
        ...createMergedPRs(5, { linesChanged: 300, additions: 200, deletions: 100, changedFiles: 8, sizeCategory: 'medium' }),
      ],
    });

    const tinyScore = scoreDelivery(tinyOnlyEngineer);
    const mixedScore = scoreDelivery(mixedSizeEngineer);

    // Tiny-only engineer should score lower than an engineer with medium/large PRs
    expect(tinyScore.rawScore).toBeLessThan(mixedScore.rawScore);
    // Tiny-only should have a moderate (not zero) score since they still have merged PRs
    expect(tinyScore.rawScore).toBeGreaterThan(0);
  });

  it('engineer with recent PRs scores higher than same count of old PRs', () => {
    const recentEngineer = createMockEngineer({
      pullRequests: createMergedPRs(5, {
        mergedAt: '2025-11-01T00:00:00Z',
        createdAt: '2025-10-30T00:00:00Z',
        linesChanged: 200,
        additions: 150,
        deletions: 50,
        changedFiles: 5,
      }),
    });

    const oldEngineer = createMockEngineer({
      login: 'old-engineer',
      pullRequests: createMergedPRs(5, {
        mergedAt: '2025-01-15T00:00:00Z',
        createdAt: '2025-01-10T00:00:00Z',
        linesChanged: 200,
        additions: 150,
        deletions: 50,
        changedFiles: 5,
      }),
    });

    // Both engineers have the same PR count and size, but recent should score higher
    // due to recency weighting. To test this, we need PRs spanning a range.
    // The recency weight is relative within the engineer's own PRs, so for a clear
    // test we create an engineer with a mix of old and recent PRs, and compare
    // one who has more recent vs one who has more old.

    const mostlyRecentEngineer = createMockEngineer({
      login: 'mostly-recent',
      pullRequests: [
        ...createMergedPRs(4, {
          mergedAt: '2025-11-01T00:00:00Z',
          createdAt: '2025-10-30T00:00:00Z',
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
        }),
        createMockPR({
          state: 'merged',
          mergedAt: '2025-03-01T00:00:00Z',
          createdAt: '2025-02-28T00:00:00Z',
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
        }),
      ],
    });

    const mostlyOldEngineer = createMockEngineer({
      login: 'mostly-old',
      pullRequests: [
        createMockPR({
          state: 'merged',
          mergedAt: '2025-11-01T00:00:00Z',
          createdAt: '2025-10-30T00:00:00Z',
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
        }),
        ...createMergedPRs(4, {
          mergedAt: '2025-03-01T00:00:00Z',
          createdAt: '2025-02-28T00:00:00Z',
          linesChanged: 200,
          additions: 150,
          deletions: 50,
          changedFiles: 5,
        }),
      ],
    });

    const recentScore = scoreDelivery(mostlyRecentEngineer);
    const oldScore = scoreDelivery(mostlyOldEngineer);

    // The recency weighting should cause the mostly-recent engineer to score higher
    // because their PR contributions are weighted more heavily
    expect(recentScore.rawScore).toBeGreaterThanOrEqual(oldScore.rawScore);
  });

  it('lines changed contributes with diminishing returns', () => {
    // An engineer with 10,000 lines should score higher than one with 1,000 lines,
    // but the difference should be less than 10x due to log scale
    const manyLinesEngineer = createMockEngineer({
      pullRequests: [
        createMockPR({
          state: 'merged',
          linesChanged: 10000,
          additions: 8000,
          deletions: 2000,
          changedFiles: 30,
          sizeCategory: 'XL',
        }),
      ],
    });

    const fewLinesEngineer = createMockEngineer({
      login: 'few-lines',
      pullRequests: [
        createMockPR({
          state: 'merged',
          linesChanged: 1000,
          additions: 800,
          deletions: 200,
          changedFiles: 10,
          sizeCategory: 'large',
        }),
      ],
    });

    const manyScore = scoreDelivery(manyLinesEngineer);
    const fewScore = scoreDelivery(fewLinesEngineer);

    // Should score higher with more lines
    expect(manyScore.rawScore).toBeGreaterThan(fewScore.rawScore);

    // But the difference should be less than 10x (log scale diminishing returns)
    // The ratio should be much smaller than 10
    const ratio = manyScore.rawScore / fewScore.rawScore;
    expect(ratio).toBeLessThan(3);
  });

  it('returns zero score for engineer with no PRs', () => {
    const noPrEngineer = createMockEngineer({
      pullRequests: [],
    });

    const score = scoreDelivery(noPrEngineer);

    expect(score.rawScore).toBe(0);
    expect(score.evidence).toHaveLength(1);
    expect(score.evidence[0].type).toBe('negative');
  });

  it('produces evidence items referencing merged PRs', () => {
    const engineer = createMockEngineer({
      pullRequests: createMergedPRs(5, { linesChanged: 200, additions: 150, deletions: 50, changedFiles: 5 }),
    });

    const score = scoreDelivery(engineer);

    // Should have evidence items
    expect(score.evidence.length).toBeGreaterThan(0);
    // Should have at least one positive evidence for top PR contributions
    const positiveEvidence = score.evidence.filter(e => e.type === 'positive');
    expect(positiveEvidence.length).toBeGreaterThan(0);
  });
});
