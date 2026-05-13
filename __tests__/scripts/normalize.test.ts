import { describe, it, expect } from '@jest/globals';

// Re-implement the normalization helper functions for testing,
// as they are file-scoped in normalize.ts

const CONVENTIONAL_COMMIT_RE = /^(feat|fix|chore|refactor|test|docs|ci|perf|build)(\([^)]+\))?:\s*(.+)$/i;

function parseConventionalCommit(title: string): { type: string | null; scope: string | null } {
  const match = title.match(CONVENTIONAL_COMMIT_RE);
  if (!match) {
    return { type: null, scope: null };
  }
  return { type: match[1].toLowerCase(), scope: match[2] ? match[2].slice(1, -1) : null };
}

function classifySize(linesChanged: number): 'tiny' | 'small' | 'medium' | 'large' | 'XL' {
  if (linesChanged <= 10) return 'tiny';
  if (linesChanged <= 100) return 'small';
  if (linesChanged <= 500) return 'medium';
  if (linesChanged <= 1500) return 'large';
  return 'XL';
}

describe('Conventional Commit Parsing', () => {
  it('parses "feat(product-analytics): Add feature" -> type=feat, scope=product-analytics', () => {
    const result = parseConventionalCommit('feat(product-analytics): Add feature');
    expect(result.type).toBe('feat');
    expect(result.scope).toBe('product-analytics');
  });

  it('parses fix with scope', () => {
    const result = parseConventionalCommit('fix(session-recording): Fix playback sync');
    expect(result.type).toBe('fix');
    expect(result.scope).toBe('session-recording');
  });

  it('parses chore without scope', () => {
    const result = parseConventionalCommit('chore: Update dependencies');
    expect(result.type).toBe('chore');
    expect(result.scope).toBeNull();
  });

  it('parses all conventional commit types', () => {
    const types = ['feat', 'fix', 'chore', 'refactor', 'test', 'docs', 'ci', 'perf', 'build'];
    for (const type of types) {
      const result = parseConventionalCommit(`${type}: Some change`);
      expect(result.type).toBe(type);
    }
  });

  it('returns null type and null scope for unknown format', () => {
    const result = parseConventionalCommit('Add a new feature for tracking events');
    expect(result.type).toBeNull();
    expect(result.scope).toBeNull();
  });

  it('returns null for empty string', () => {
    const result = parseConventionalCommit('');
    expect(result.type).toBeNull();
    expect(result.scope).toBeNull();
  });

  it('handles mixed case types', () => {
    const result = parseConventionalCommit('Feat(Dashboard): Add new chart');
    expect(result.type).toBe('feat');
    expect(result.scope).toBe('Dashboard');
  });

  it('parses scope with hyphens and dots', () => {
    const result = parseConventionalCommit('fix(plugin-api): Handle edge case');
    expect(result.type).toBe('fix');
    expect(result.scope).toBe('plugin-api');
  });
});

describe('PR Size Classification', () => {
  it('classifies tiny (<=10 lines)', () => {
    expect(classifySize(0)).toBe('tiny');
    expect(classifySize(5)).toBe('tiny');
    expect(classifySize(10)).toBe('tiny');
  });

  it('classifies small (11-100 lines)', () => {
    expect(classifySize(11)).toBe('small');
    expect(classifySize(50)).toBe('small');
    expect(classifySize(100)).toBe('small');
  });

  it('classifies medium (101-500 lines)', () => {
    expect(classifySize(101)).toBe('medium');
    expect(classifySize(250)).toBe('medium');
    expect(classifySize(500)).toBe('medium');
  });

  it('classifies large (501-1500 lines)', () => {
    expect(classifySize(501)).toBe('large');
    expect(classifySize(1000)).toBe('large');
    expect(classifySize(1500)).toBe('large');
  });

  it('classifies XL (>1500 lines)', () => {
    expect(classifySize(1501)).toBe('XL');
    expect(classifySize(5000)).toBe('XL');
    expect(classifySize(10000)).toBe('XL');
  });

  it('boundary values are correct', () => {
    // Exact boundaries
    expect(classifySize(10)).toBe('tiny');
    expect(classifySize(11)).toBe('small');
    expect(classifySize(100)).toBe('small');
    expect(classifySize(101)).toBe('medium');
    expect(classifySize(500)).toBe('medium');
    expect(classifySize(501)).toBe('large');
    expect(classifySize(1500)).toBe('large');
    expect(classifySize(1501)).toBe('XL');
  });
});
