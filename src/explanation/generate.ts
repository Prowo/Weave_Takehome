import type { EngineerData } from '../types/normalized';
import type { DimensionName, DimensionScore, EngineerScore } from '../types/scoring';

/** All dimension names in a fixed order. */
const DIMENSIONS: DimensionName[] = [
  'delivery', 'review', 'ownership', 'collaboration', 'complexity',
];

/** Human-readable labels for dimensions. */
const DIMENSION_LABELS: Record<DimensionName, string> = {
  delivery: 'Code Delivery',
  review: 'Code Review Quality',
  ownership: 'Code Ownership',
  collaboration: 'Collaboration',
  complexity: 'Technical Complexity',
};

/**
 * Generate a 2-3 sentence narrative summary about an engineer's impact profile.
 */
function generateSummary(
  engineer: EngineerData,
  score: EngineerScore,
): string {
  const parts: string[] = [];
  const login = engineer.login;

  // Overall standing
  const rank = score.rank;
  if (rank !== undefined && rank <= 3) {
    parts.push(`${login} ranks #${rank} in overall engineering impact.`);
  } else {
    parts.push(`${login} demonstrates consistent engineering contributions across multiple dimensions.`);
  }

  // Top dimension
  const sortedDims = DIMENSIONS
    .map(d => ({ dim: d, score: score.dimensions[d].finalScore }))
    .sort((a, b) => b.score - a.score);

  const topDim = sortedDims[0];
  const topLabel = DIMENSION_LABELS[topDim.dim];
  if (topDim.score >= 60) {
    parts.push(`Their strongest area is ${topLabel} (${Math.round(topDim.score)}/100), reflecting focused and impactful work.`);
  } else if (topDim.score >= 30) {
    parts.push(`Their strongest area is ${topLabel} (${Math.round(topDim.score)}/100), with room for growth across other dimensions.`);
  } else {
    parts.push(`Activity is spread across areas with ${topLabel} as the leading dimension (${Math.round(topDim.score)}/100).`);
  }

  // Delivery context
  const mergedPRs = engineer.pullRequests.filter(p => p.state === 'merged').length;
  if (mergedPRs > 0) {
    const reviewsGiven = engineer.reviewsGiven.filter(r => !r.isBot).length;
    if (reviewsGiven > mergedPRs) {
      parts.push(`Notably, they contribute more through reviews (${reviewsGiven} given) than direct commits (${mergedPRs} merged PRs), indicating a mentoring-oriented impact profile.`);
    } else {
      parts.push(`They have ${mergedPRs} merged pull requests and ${reviewsGiven} reviews given, showing a balanced contribution pattern.`);
    }
  }

  return parts.join(' ');
}

/**
 * Generate the top 3 highlights (dimensions where they score highest).
 */
function generateHighlights(score: EngineerScore): string[] {
  const sortedDims = DIMENSIONS
    .map(d => ({
      dim: d,
      score: score.dimensions[d].finalScore,
      label: DIMENSION_LABELS[d],
    }))
    .sort((a, b) => b.score - a.score);

  const highlights: string[] = [];
  for (let i = 0; i < Math.min(3, sortedDims.length); i++) {
    const { dim, score: dimScore, label } = sortedDims[i];
    if (dimScore < 5) continue; // skip trivially low scores

    // Build a highlight from the dimension's evidence
    const evidence = score.dimensions[dim].evidence;
    const positiveEvidence = evidence.filter(e => e.type === 'positive');

    if (positiveEvidence.length > 0) {
      highlights.push(
        `${label} (${Math.round(dimScore)}/100): ${positiveEvidence[0].description}`,
      );
    } else if (evidence.length > 0) {
      highlights.push(
        `${label} (${Math.round(dimScore)}/100): ${evidence[0].description}`,
      );
    } else {
      highlights.push(
        `${label} (${Math.round(dimScore)}/100)`,
      );
    }
  }

  return highlights;
}

/**
 * Generate caveats about low confidence, penalties, or limited data.
 */
function generateCaveats(
  engineer: EngineerData,
  score: EngineerScore,
): string[] {
  const caveats: string[] = [];

  // Anti-gaming penalties (lowered threshold to 0.02 so minor penalties surface)
  if (score.antiGamingPenalty.totalPenalty > 0.02) {
    for (const detail of score.antiGamingPenalty.details) {
      caveats.push(detail);
    }
  }

  // Low confidence dimensions
  const lowConfidenceDims = DIMENSIONS.filter(
    d => score.dimensions[d].confidence < 0.5,
  );
  if (lowConfidenceDims.length > 0) {
    const labels = lowConfidenceDims.map(d => DIMENSION_LABELS[d]).join(', ');
    caveats.push(
      `Lower confidence in: ${labels} — limited data for these dimensions.`,
    );
  }

  // Overall low confidence
  if (score.overallConfidence < 0.5) {
    caveats.push(
      `Overall confidence is ${Math.round(score.overallConfidence * 100)}%. This score is based on limited activity — treat as preliminary.`,
    );
  }

  // Very few PRs
  const mergedPRs = engineer.pullRequests.filter(p => p.state === 'merged').length;
  if (mergedPRs < 3) {
    caveats.push(
      `Only ${mergedPRs} merged PRs in this period. Scores become more reliable with more contributions.`,
    );
  }

  // No reviews given
  const reviewsGiven = engineer.reviewsGiven.filter(r => !r.isBot).length;
  if (reviewsGiven === 0) {
    caveats.push('No code reviews recorded — review contributions are not reflected in this score.');
  }

  // Narrow scope
  const dirs = new Set<string>();
  engineer.pullRequests.forEach(pr => pr.files.forEach(f => { if (f.directory) dirs.add(f.directory); }));
  if (dirs.size === 1) {
    caveats.push(`All work is in a single directory (${[...dirs][0]}). Breadth of ownership score may be limited.`);
  }

  return caveats;
}

/**
 * Enrich dimension evidence items with PR URLs where available.
 * Scans the engineer's PRs for matches to evidence descriptions that reference PR numbers.
 */
function enrichEvidenceWithLinks(
  engineer: EngineerData,
  score: EngineerScore,
): EngineerScore {
  const prMap = new Map(
    engineer.pullRequests.map(p => [p.number, p]),
  );

  const updatedDimensions = { ...score.dimensions };

  for (const dim of DIMENSIONS) {
    const dimension = { ...updatedDimensions[dim] };
    const updatedEvidence = dimension.evidence.map(item => {
      // If already has a link, keep it
      if (item.link) return item;

      // Try to extract a PR number from the description
      const prMatch = item.description.match(/PR\s+#?(\d+)/i);
      if (prMatch) {
        const prNumber = parseInt(prMatch[1], 10);
        const pr = prMap.get(prNumber);
        if (pr) {
          return { ...item, link: pr.url };
        }
      }
      return item;
    });

    dimension.evidence = updatedEvidence;
    updatedDimensions[dim] = dimension;
  }

  return { ...score, dimensions: updatedDimensions };
}

/**
 * Generate explanations for an engineer's score.
 *
 * Populates:
 * - summary: 2-3 sentence narrative about their impact profile
 * - highlights: top 3 strengths (dimensions where they score highest)
 * - caveats: warnings about low confidence, penalties, or limited data
 * - Each dimension's evidence items reference specific PRs with URLs
 */
export function generateExplanations(
  engineer: EngineerData,
  score: EngineerScore,
): EngineerScore {
  // Enrich evidence with PR links first
  const enriched = enrichEvidenceWithLinks(engineer, score);

  return {
    ...enriched,
    summary: generateSummary(engineer, enriched),
    highlights: generateHighlights(enriched),
    caveats: generateCaveats(engineer, enriched),
  };
}
