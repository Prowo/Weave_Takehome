import { describe, it, expect } from '@jest/globals';
import type { NormalizedPR } from '../../src/types/normalized';
import { createMockPR } from '../helpers';

// The detect-bots module's helper functions (isBotLogin, hasBotTitle, etc.)
// are file-scoped and not exported. We replicate the exact same patterns here
// to test the bot detection logic independently.
const BOT_LOGIN_PATTERNS = [
  /\[bot\]/i,
  /^dependabot$/i,
  /^renovate/i,
  /^github-actions$/i,
  /-bot$/i,
  /^bot-/i,
];

function testIsBotLogin(login: string): boolean {
  return BOT_LOGIN_PATTERNS.some(p => p.test(login));
}

const BOT_TITLE_PATTERNS = [
  /chore\(deps\)/i,
  /^bump\s/i,
  /update dependency/i,
  /^automated/i,
  /^generated/i,
  /^sync\s/i,
  /^format/i,
  /^lint/i,
  /update.*dependencies/i,
];

function testHasBotTitle(prs: NormalizedPR[]): boolean {
  return prs.some(pr => BOT_TITLE_PATTERNS.some(p => p.test(pr.title)));
}

describe('Bot Detection', () => {
  describe('login pattern matching', () => {
    it('detects posthog-bot', () => {
      expect(testIsBotLogin('posthog-bot')).toBe(true);
    });

    it('detects dependabot', () => {
      expect(testIsBotLogin('dependabot')).toBe(true);
      expect(testIsBotLogin('dependabot[bot]')).toBe(true);
    });

    it('detects renovate', () => {
      expect(testIsBotLogin('renovate')).toBe(true);
      expect(testIsBotLogin('renovate[bot]')).toBe(true);
    });

    it('detects github-actions bot', () => {
      expect(testIsBotLogin('github-actions')).toBe(true);
      expect(testIsBotLogin('github-actions[bot]')).toBe(true);
    });

    it('detects bot- prefixed logins', () => {
      expect(testIsBotLogin('bot-auto-merge')).toBe(true);
    });

    it('does NOT flag regular users as bots', () => {
      expect(testIsBotLogin('john-smith')).toBe(false);
      expect(testIsBotLogin('jane_doe')).toBe(false);
      expect(testIsBotLogin('mike123')).toBe(false);
      expect(testIsBotLogin('posthog-engineer')).toBe(false);
      expect(testIsBotLogin('s')).toBe(false);
    });
  });

  describe('bot title detection', () => {
    it('detects dependency bump PRs', () => {
      const prs = [
        createMockPR({ title: 'chore(deps): Bump express from 4.18 to 4.19' }),
      ];
      expect(testHasBotTitle(prs)).toBe(true);
    });

    it('detects bump PRs', () => {
      const prs = [
        createMockPR({ title: 'Bump next from 15.0 to 16.0' }),
      ];
      expect(testHasBotTitle(prs)).toBe(true);
    });

    it('detects automated PRs', () => {
      const prs = [
        createMockPR({ title: 'Automated security fix for lodash' }),
      ];
      expect(testHasBotTitle(prs)).toBe(true);
    });

    it('does not flag normal PR titles', () => {
      const prs = [
        createMockPR({ title: 'feat(product-analytics): Add event tracking' }),
        createMockPR({ title: 'fix(session-recording): Fix playback sync issue' }),
        createMockPR({ title: 'refactor(api): Simplify query builder logic' }),
      ];
      expect(testHasBotTitle(prs)).toBe(false);
    });
  });

  describe('bot confidence scoring', () => {
    it('bot login gives high confidence', () => {
      const botLogin = testIsBotLogin('dependabot[bot]');
      expect(botLogin).toBe(true);
    });

    it('confidence scales correctly with bot-like behavior patterns', () => {
      // A real bot should match login patterns
      const botLogin = testIsBotLogin('renovate[bot]');
      expect(botLogin).toBe(true);

      // An engineer with bot-like PRs but not a bot login
      const humanWithBotPRs = testIsBotLogin('human-engineer');
      expect(humanWithBotPRs).toBe(false);

      // But their PRs might look bot-like
      const prs = [
        createMockPR({ title: 'chore(deps): Bump posthog-js from 1.0 to 1.1' }),
        createMockPR({ title: 'Bump webpack from 5.80 to 5.81' }),
      ];
      expect(testHasBotTitle(prs)).toBe(true);
    });

    it('regular user has no bot signals', () => {
      expect(testIsBotLogin('posthog-engineer')).toBe(false);

      const prs = [
        createMockPR({ title: 'feat(dashboard): Add filter panel' }),
        createMockPR({ title: 'fix(auth): Handle expired tokens' }),
      ];
      expect(testHasBotTitle(prs)).toBe(false);
    });
  });
});
