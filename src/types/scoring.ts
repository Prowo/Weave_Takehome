export type DimensionName = 'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity';

export interface EvidenceItem {
  type: 'positive' | 'negative' | 'neutral';
  description: string;
  link?: string;
  metric: string;
  value: number | string;
}

export interface DimensionScore {
  name: DimensionName;
  rawScore: number;
  penalty: number;
  finalScore: number;
  confidence: number;
  evidence: EvidenceItem[];
}

export interface AntiGamingPenalty {
  automationPenalty: number;
  tinyChangePenalty: number;
  genericReviewPenalty: number;
  totalPenalty: number;
  details: string[];
}

export interface EngineerScore {
  login: string;
  dimensions: Record<DimensionName, DimensionScore>;
  compositeScore: number;
  overallConfidence: number;
  confidenceLabel: 'high' | 'medium' | 'low';
  antiGamingPenalty: AntiGamingPenalty;
  rank?: number;
  summary: string;
  highlights: string[];
  caveats: string[];
}
