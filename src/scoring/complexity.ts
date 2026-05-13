import type { EngineerData, NormalizedPR } from '../types/normalized';
import type { DimensionScore, EvidenceItem } from '../types/scoring';

export const COMPLEXITY_WEIGHTS = {
  avgFilesChanged: 0.20,
  avgLinesChanged: 0.20,
  coreLogic: 0.20,
  meaningfulChanges: 0.15,
  distinctScopes: 0.10,
  multiDomain: 0.15,
} as const;

/**
 * Core logic file extensions that represent meaningful code changes.
 */
const CORE_EXTENSIONS = new Set([
  '.py', '.ts', '.tsx', '.js', '.jsx', '.rs', '.go', '.java', '.rb', '.swift',
  '.kt', '.c', '.cpp', '.h', '.hpp',
]);

/**
 * Config/doc file extensions that are lower complexity.
 */
const CONFIG_DOC_EXTENSIONS = new Set([
  '.json', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.conf',
  '.md', '.txt', '.rst', '.adoc',
  '.lock', '.map',
]);

/**
 * Determine if a PR touches core logic files.
 */
function touchesCoreLogic(pr: NormalizedPR): boolean {
  return pr.files.some(f => CORE_EXTENSIONS.has(f.extension));
}

/**
 * Determine if a PR touches only config/docs.
 */
function onlyConfigDocs(pr: NormalizedPR): boolean {
  return pr.files.length > 0 && pr.files.every(f => CONFIG_DOC_EXTENSIONS.has(f.extension));
}

/**
 * Determine if a PR touches both frontend and backend files.
 */
function isMultiDomain(pr: NormalizedPR): boolean {
  const frontendExtensions = new Set(['.tsx', '.jsx', '.vue', '.svelte', '.css', '.scss', '.html']);
  const backendExtensions = new Set(['.py', '.rs', '.go', '.java', '.rb', '.kt']);
  const extensions = new Set(pr.files.map(f => f.extension));
  const hasFrontend = [...extensions].some(e => frontendExtensions.has(e));
  const hasBackend = [...extensions].some(e => backendExtensions.has(e));
  return hasFrontend && hasBackend;
}

/**
 * Compute a complexity score for a single PR (used for ranking).
 */
function prComplexityScore(pr: NormalizedPR): number {
  let score = 0;
  // Files changed (log scale)
  score += Math.log(pr.changedFiles + 1) * 3;
  // Lines changed (log scale)
  score += Math.log(pr.linesChanged + 1) * 2;
  // Core logic bonus
  if (touchesCoreLogic(pr)) score += 5;
  // Multi-domain bonus
  if (isMultiDomain(pr)) score += 3;
  return score;
}

/**
 * Score the complexity dimension for an engineer.
 */
export function scoreComplexity(engineer: EngineerData): DimensionScore {
  const prs = engineer.pullRequests.filter(p => p.state === 'merged');

  if (prs.length === 0) {
    return {
      name: 'complexity',
      rawScore: 0,
      penalty: 0,
      finalScore: 0,
      confidence: 0,
      evidence: [
        {
          type: 'negative',
          description: 'No merged PRs found for complexity analysis',
          metric: 'PR Count',
          value: 0,
        },
      ],
    };
  }

  // --- Component scores ---

  // 1. Average files changed per PR (log scale, 0-100)
  const avgFiles = prs.reduce((sum, p) => sum + p.changedFiles, 0) / prs.length;
  // log(1)=0, log(10)~2.3, log(30)~3.4, log(50)~3.9
  // Normalize: divide by log(50) and cap at 100
  const avgFilesScore = Math.min(100, (Math.log(avgFiles + 1) / Math.log(50)) * 100);

  // 2. Average lines changed per PR (log scale, 0-100)
  const avgLines = prs.reduce((sum, p) => sum + p.linesChanged, 0) / prs.length;
  const avgLinesScore = Math.min(100, (Math.log(avgLines + 1) / Math.log(1000)) * 100);

  // 3. Fraction of PRs touching core logic (0-100)
  const corePRs = prs.filter(touchesCoreLogic);
  const coreFraction = corePRs.length / prs.length;
  const coreScore = coreFraction * 100;

  // 4. Fraction of PRs with feat/fix prefixes (meaningful changes, 0-100)
  const meaningfulPRs = prs.filter(p =>
    p.conventionalType === 'feat' || p.conventionalType === 'fix',
  );
  const meaningfulFraction = meaningfulPRs.length / prs.length;
  const meaningfulScore = meaningfulFraction * 100;

  // 5. Distinct scopes (more = navigating more areas, 0-100)
  const scopes = new Set<string>();
  for (const pr of prs) {
    if (pr.scope) scopes.add(pr.scope);
  }
  const scopeScore = Math.min(100, scopes.size * 15);

  // 6. Multi-file-type PRs (touching both frontend and backend, 0-100)
  const multiDomainPRs = prs.filter(isMultiDomain);
  const multiDomainScore = Math.min(100, (multiDomainPRs.length / prs.length) * 100);

  // --- Weighted composite ---
  const rawScore =
    0.20 * avgFilesScore +
    0.20 * avgLinesScore +
    0.20 * coreScore +
    0.15 * meaningfulScore +
    0.10 * scopeScore +
    0.15 * multiDomainScore;

  // --- Evidence ---
  const evidence: EvidenceItem[] = [];

  // Top 3 most complex PRs
  const sortedByComplexity = [...prs]
    .map(pr => ({ pr, complexity: prComplexityScore(pr) }))
    .sort((a, b) => b.complexity - a.complexity)
    .slice(0, 3);

  for (const { pr, complexity } of sortedByComplexity) {
    const domains: string[] = [];
    if (touchesCoreLogic(pr)) domains.push('core logic');
    if (isMultiDomain(pr)) domains.push('multi-domain');
    const domainNote = domains.length > 0 ? ` [${domains.join(', ')}]` : '';
    evidence.push({
      type: 'positive',
      description: `Complex PR: ${pr.title} (${pr.changedFiles} files, ${pr.linesChanged} lines)${domainNote}`,
      link: pr.url,
      metric: 'Complexity Score',
      value: Math.round(complexity * 100) / 100,
    });
  }

  // Core logic fraction
  evidence.push({
    type: coreFraction >= 0.7 ? 'positive' : coreFraction >= 0.4 ? 'neutral' : 'negative',
    description: `${corePRs.length} of ${prs.length} PRs touch core logic files (Python, TypeScript, Rust, etc.)`,
    metric: 'Core Logic Fraction',
    value: `${Math.round(coreFraction * 100)}%`,
  });

  // Multi-domain
  evidence.push({
    type: multiDomainPRs.length > 0 ? 'positive' : 'neutral',
    description: `${multiDomainPRs.length} PRs span both frontend and backend domains`,
    metric: 'Multi-Domain PRs',
    value: multiDomainPRs.length,
  });

  return {
    name: 'complexity',
    rawScore: Math.round(rawScore * 100) / 100,
    penalty: 0,
    finalScore: Math.round(rawScore * 100) / 100,
    confidence: 0,
    evidence,
  };
}
