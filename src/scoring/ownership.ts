import type { EngineerData, NormalizedPR } from '../types/normalized';
import type { DimensionScore, EvidenceItem } from '../types/scoring';

export const OWNERSHIP_WEIGHTS = {
  ownershipProfile: 0.30,
  scope: 0.20,
  diversity: 0.20,
  depth: 0.15,
  issues: 0.15,
} as const;

/**
 * Extract top-level directory from a file path.
 * e.g. "src/components/Button.tsx" -> "src"
 * e.g. "frontend/src/App.tsx" -> "frontend"
 */
function topLevelDirectory(filePath: string): string {
  const parts = filePath.split('/');
  return parts.length > 1 ? parts[0] : 'root';
}

/**
 * Collect all distinct top-level directories touched by a set of PRs.
 */
function distinctTopLevelDirectories(prs: NormalizedPR[]): Set<string> {
  const dirs = new Set<string>();
  for (const pr of prs) {
    for (const file of pr.files) {
      dirs.add(topLevelDirectory(file.filename));
    }
  }
  return dirs;
}

/**
 * Collect all distinct file extensions touched by a set of PRs.
 */
function distinctFileTypes(prs: NormalizedPR[]): Set<string> {
  const types = new Set<string>();
  for (const pr of prs) {
    for (const file of pr.files) {
      if (file.extension) {
        types.add(file.extension);
      }
    }
  }
  return types;
}

/**
 * Collect all conventional commit scopes from PRs.
 */
function distinctScopes(prs: NormalizedPR[]): Map<string, number> {
  const scopes = new Map<string, number>();
  for (const pr of prs) {
    if (pr.scope) {
      scopes.set(pr.scope, (scopes.get(pr.scope) ?? 0) + 1);
    }
  }
  return scopes;
}

/**
 * Find the primary directory for an engineer (the one with the most file touches).
 */
function primaryDirectory(prs: NormalizedPR[]): { dir: string; count: number } | null {
  const dirCounts = new Map<string, number>();
  for (const pr of prs) {
    for (const file of pr.files) {
      const dir = topLevelDirectory(file.filename);
      dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1);
    }
  }
  if (dirCounts.size === 0) return null;
  let best = { dir: '', count: 0 };
  for (const [dir, count] of dirCounts) {
    if (count > best.count) {
      best = { dir, count };
    }
  }
  return best;
}

/**
 * Score the ownership dimension for an engineer.
 */
export function scoreOwnership(engineer: EngineerData): DimensionScore {
  const prs = engineer.pullRequests.filter(p => p.state === 'merged');

  if (prs.length === 0) {
    return {
      name: 'ownership',
      rawScore: 0,
      penalty: 0,
      finalScore: 0,
      confidence: 0,
      evidence: [
        {
          type: 'negative',
          description: 'No merged PRs found for ownership analysis',
          metric: 'PR Count',
          value: 0,
        },
      ],
    };
  }

  // --- Component scores ---

  // 1. Directory breadth (0-100): distinct top-level directories
  const topDirs = distinctTopLevelDirectories(prs);
  // 1 dir -> 20, 3 dirs -> 50, 5+ dirs -> 80+, capped at 100
  const breadthScore = Math.min(100, 20 + topDirs.size * 15);

  // 2. Directory depth / primary ownership (0-100)
  // Fraction of PRs in their primary directory
  const primary = primaryDirectory(prs);
  let depthScore = 0;
  if (primary) {
    const totalFiles = prs.reduce((sum, p) => sum + p.files.length, 0);
    const depthFraction = totalFiles > 0 ? primary.count / totalFiles : 0;
    // Deep ownership: >60% in one area -> high score
    // Moderate: 30-60% -> medium
    // Shallow: <30% -> lower depth score
    depthScore = depthFraction * 100;
  }

  // Both breadth AND depth matter: compute a combined score.
  // A specialist scores high on depth; a generalist scores high on breadth.
  // We take the better of the two profiles, with a bonus for having both.
  const ownershipProfileScore = Math.max(breadthScore, depthScore) +
    0.2 * Math.min(breadthScore, depthScore);

  // 3. Scope extraction from conventional commits (0-100)
  const scopes = distinctScopes(prs);
  const prsWithScopes = [...scopes.values()].reduce((a, b) => a + b, 0);
  const scopeCoverage = prs.length > 0 ? prsWithScopes / prs.length : 0;
  // Having scopes is good; having many distinct scopes shows breadth
  const scopeScore = Math.min(100,
    (scopeCoverage * 50) + // 0-50 for using conventional commits
    Math.min(50, scopes.size * 10), // 0-50 for distinct scopes
  );

  // 4. File type diversity (0-100)
  const fileTypes = distinctFileTypes(prs);
  // 1 type -> 20, 3 types -> 50, 6+ types -> 90+
  const diversityScore = Math.min(100, 20 + fileTypes.size * 12);

  // 5. Issues authored and assigned (0-100)
  const issuesAuthored = engineer.issues.filter(i => i.author === engineer.login).length;
  const issuesAssigned = engineer.issues.filter(i =>
    i.assignees.includes(engineer.login),
  ).length;
  const issueScore = Math.min(100, (issuesAuthored + issuesAssigned) * 10);

  // --- Weighted composite ---
  const rawScore =
    0.30 * ownershipProfileScore +
    0.20 * scopeScore +
    0.20 * diversityScore +
    0.15 * depthScore +
    0.15 * issueScore;

  // --- Evidence ---
  const evidence: EvidenceItem[] = [];

  // Top 3 owned areas/directories
  const dirCounts = new Map<string, number>();
  for (const pr of prs) {
    for (const file of pr.files) {
      const dir = topLevelDirectory(file.filename);
      dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1);
    }
  }
  const topDirsSorted = [...dirCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  for (const [dir, count] of topDirsSorted) {
    evidence.push({
      type: 'positive',
      description: `Primary directory: ${dir}/ (${count} file touches across ${prs.length} PRs)`,
      metric: 'Directory Ownership',
      value: count,
    });
  }

  // Scope distribution
  if (scopes.size > 0) {
    const scopeEntries = [...scopes.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([s, c]) => `${s}(${c})`)
      .join(', ');
    evidence.push({
      type: 'positive',
      description: `Conventional commit scopes: ${scopeEntries}`,
      metric: 'Scope Distribution',
      value: scopes.size,
    });
  } else {
    evidence.push({
      type: 'neutral',
      description: 'No conventional commit scopes found in PR titles',
      metric: 'Scope Distribution',
      value: 0,
    });
  }

  // File type diversity
  evidence.push({
    type: fileTypes.size >= 3 ? 'positive' : 'neutral',
    description: `Touched ${fileTypes.size} distinct file types: ${[...fileTypes].slice(0, 5).join(', ')}`,
    metric: 'File Type Diversity',
    value: fileTypes.size,
  });

  return {
    name: 'ownership',
    rawScore: Math.round(rawScore * 100) / 100,
    penalty: 0,
    finalScore: Math.round(rawScore * 100) / 100,
    confidence: 0,
    evidence,
  };
}
