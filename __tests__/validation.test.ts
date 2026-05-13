import { describe, it, expect } from '@jest/globals';
import fs from 'fs';
import path from 'path';
import type { EngineerScore } from '../src/types/scoring';
import type { EngineerData } from '../src/types/normalized';

const ENGINEERS_JSON_PATH = path.resolve(__dirname, '..', 'public', 'data', 'engineers.json');
const NORMALIZED_JSON_PATH = path.resolve(__dirname, '..', 'public', 'data', 'normalized.json');

// Known bot account patterns
const KNOWN_BOT_PATTERNS = [
  /posthog-bot/i,
  /dependabot/i,
  /renovate/i,
  /\[bot\]/i,
  /github-actions/i,
  /-bot$/i,
];

describe('End-to-end validation', () => {
  const engineersExist = fs.existsSync(ENGINEERS_JSON_PATH);

  // Skip all tests if engineers.json doesn't exist yet
  const describeOrSkip = engineersExist ? describe : describe.skip;

  describeOrSkip('engineers.json validation', () => {
    let engineers: EngineerData[];
    let parsed: any;

    beforeAll(() => {
      const raw = fs.readFileSync(ENGINEERS_JSON_PATH, 'utf-8');
      parsed = JSON.parse(raw);
      // engineers.json has structure { engineers: [...], bots: [...] }
      engineers = parsed.engineers ?? parsed;
    });

    it('has at least 5 scored engineers', () => {
      expect(engineers.length).toBeGreaterThanOrEqual(5);
    });

    it('no bot accounts in scored engineers', () => {
      const botAccounts = engineers.filter(e =>
        KNOWN_BOT_PATTERNS.some(pattern => pattern.test(e.login))
      );

      if (botAccounts.length > 0) {
        console.warn(
          'Bot accounts found in scored engineers:',
          botAccounts.map(b => b.login),
        );
      }
      expect(botAccounts).toHaveLength(0);
    });

    it('no engineers are marked as bots', () => {
      for (const engineer of engineers) {
        expect(engineer.isBot).not.toBe(true);
      }
    });

    it('all engineers have valid login strings', () => {
      for (const engineer of engineers) {
        expect(engineer.login).toBeTruthy();
        expect(typeof engineer.login).toBe('string');
      }
    });
  });
});

// Separate describe block for scoring validation (runs if data exists)
describe('Score validation', () => {
  const normalizedExists = fs.existsSync(NORMALIZED_JSON_PATH);
  const describeOrSkip = normalizedExists ? describe : describe.skip;

  // Re-score from normalized.json (raw EngineerData[]) rather than engineers.json (DashboardEngineer[])
  describeOrSkip('dimension score ranges', () => {
    let scores: EngineerScore[];

    beforeAll(async () => {
      const { rankEngineers } = await import('../src/scoring/aggregate');
      const raw = fs.readFileSync(NORMALIZED_JSON_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      const engineers: EngineerData[] = parsed.engineers ?? parsed;
      scores = rankEngineers(engineers);
    });

    it('all dimension scores are between 0 and 100', () => {
      const dimensions: Array<'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity'> =
        ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

      for (const score of scores) {
        for (const dim of dimensions) {
          const dimScore = score.dimensions[dim];
          expect(dimScore.finalScore).toBeGreaterThanOrEqual(0);
          expect(dimScore.finalScore).toBeLessThanOrEqual(100);
          expect(dimScore.rawScore).toBeGreaterThanOrEqual(0);
          expect(dimScore.rawScore).toBeLessThanOrEqual(100);
        }
      }
    });

    it('all confidence values are between 0 and 1', () => {
      for (const score of scores) {
        expect(score.overallConfidence).toBeGreaterThanOrEqual(0);
        expect(score.overallConfidence).toBeLessThanOrEqual(1);

        const dimensions: Array<'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity'> =
          ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];
        for (const dim of dimensions) {
          expect(score.dimensions[dim].confidence).toBeGreaterThanOrEqual(0);
          expect(score.dimensions[dim].confidence).toBeLessThanOrEqual(1);
        }
      }
    });

    it('composite scores produce a meaningful ranking (not all tied)', () => {
      const compositeScores = scores.map(s => s.compositeScore);
      const uniqueScores = new Set(compositeScores);

      // Should have at least 2 unique scores among the engineers
      expect(uniqueScores.size).toBeGreaterThan(1);
    });

    it('evidence items exist for each dimension', () => {
      const dimensions: Array<'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity'> =
        ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

      for (const score of scores) {
        for (const dim of dimensions) {
          expect(score.dimensions[dim].evidence).toBeDefined();
          expect(Array.isArray(score.dimensions[dim].evidence)).toBe(true);
        }
      }
    });

    it('rank is assigned to each engineer', () => {
      for (let i = 0; i < scores.length; i++) {
        expect(scores[i].rank).toBe(i + 1);
      }
    });

    it('composite scores are sorted in descending order', () => {
      for (let i = 1; i < scores.length; i++) {
        expect(scores[i - 1].compositeScore).toBeGreaterThanOrEqual(scores[i].compositeScore);
      }
    });
  });
});
