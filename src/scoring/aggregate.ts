import type { EngineerData } from '../types/normalized';
import type { DimensionName, DimensionScore, EngineerScore } from '../types/scoring';
import { scoreDelivery } from './delivery';
import { scoreReview } from './review';
import { scoreOwnership } from './ownership';
import { scoreCollaboration } from './collaboration';
import { scoreComplexity } from './complexity';
import { calculateAntiGamingPenalties } from './anti-gaming';
import { calculateConfidence } from './confidence';

/** Dimension weights for the composite score. */
export const DIMENSION_WEIGHTS: Record<DimensionName, number> = {
  delivery: 0.30,
  review: 0.20,
  ownership: 0.15,
  collaboration: 0.15,
  complexity: 0.20,
};

/** All dimension names in a fixed order. */
export const DIMENSIONS: DimensionName[] = [
  'delivery', 'review', 'ownership', 'collaboration', 'complexity',
];

/**
 * Geometric mean of an array of numbers.
 * Returns 0 if any value is 0.
 */
function geometricMean(values: number[]): number {
  if (values.length === 0) return 0;
  if (values.some(v => v <= 0)) return 0;
  const product = values.reduce((acc, v) => acc * v, 1);
  return Math.pow(product, 1 / values.length);
}

/**
 * Get the confidence multiplier based on the confidence label.
 */
function confidenceMultiplier(label: 'high' | 'medium' | 'low'): number {
  switch (label) {
    case 'high': return 1.0;
    case 'medium': return 0.9;
    case 'low': return 0.75;
  }
}

/**
 * Derive the confidence label from a numeric confidence value.
 */
function confidenceLabel(confidence: number): 'high' | 'medium' | 'low' {
  if (confidence > 0.7) return 'high';
  if (confidence >= 0.4) return 'medium';
  return 'low';
}

/**
 * Score a single engineer across all dimensions.
 *
 * Pipeline:
 * 1. Calculate all 5 dimension scores
 * 2. Apply anti-gaming penalties: finalScore = rawScore * (1 - penalty)
 * 3. Calculate confidence per dimension
 * 4. Composite = weighted sum of dimension scores
 * 5. Overall confidence = geometric mean of dimension confidences
 * 6. Confidence label and display score
 */
export function scoreEngineer(engineer: EngineerData): EngineerScore {
  // 1. Calculate raw dimension scores
  const rawDimensions: Record<DimensionName, DimensionScore> = {
    delivery: scoreDelivery(engineer),
    review: scoreReview(engineer),
    ownership: scoreOwnership(engineer),
    collaboration: scoreCollaboration(engineer),
    complexity: scoreComplexity(engineer),
  };

  // 2. Calculate anti-gaming penalties
  const antiGaming = calculateAntiGamingPenalties(engineer);

  // Apply penalties and confidence to each dimension
  const dimensions: Record<DimensionName, DimensionScore> = {} as Record<DimensionName, DimensionScore>;
  for (const dim of DIMENSIONS) {
    const raw = rawDimensions[dim];
    const penalty = antiGaming.totalPenalty;
    const finalScore = Math.round(raw.rawScore * (1 - penalty) * 100) / 100;
    const confidence = calculateConfidence(engineer, dim);

    dimensions[dim] = {
      ...raw,
      penalty,
      finalScore,
      confidence,
    };
  }

  // 4. Composite score = weighted sum of dimension finalScores
  let compositeScore = 0;
  for (const dim of DIMENSIONS) {
    compositeScore += DIMENSION_WEIGHTS[dim] * dimensions[dim].finalScore;
  }
  compositeScore = Math.round(compositeScore * 100) / 100;

  // 5. Overall confidence = geometric mean of dimension confidences
  const overallConfidence = geometricMean(
    DIMENSIONS.map(d => Math.max(dimensions[d].confidence, 0.01)),
  );

  // 6. Confidence label and display score
  const label = confidenceLabel(overallConfidence);
  const displayMultiplier = confidenceMultiplier(label);
  // Display score = composite * confidence multiplier
  // We store this in compositeScore but apply the multiplier conceptually
  // The compositeScore is the raw composite; displayScore is implicit via confidence label
  // But per spec: display score = composite * multiplier, stored in compositeScore
  const displayScore = Math.round(compositeScore * displayMultiplier * 100) / 100;

  return {
    login: engineer.login,
    dimensions,
    compositeScore: displayScore,
    overallConfidence: Math.round(overallConfidence * 1000) / 1000,
    confidenceLabel: label,
    antiGamingPenalty: antiGaming,
    summary: '', // populated by explanation module
    highlights: [],
    caveats: [],
  };
}

/**
 * Score and rank multiple engineers by display score (descending).
 */
export function rankEngineers(engineers: EngineerData[]): EngineerScore[] {
  const scores = engineers.map(e => scoreEngineer(e));

  // Sort by compositeScore descending
  scores.sort((a, b) => b.compositeScore - a.compositeScore);

  // Assign ranks
  for (let i = 0; i < scores.length; i++) {
    scores[i].rank = i + 1;
  }

  return scores;
}
