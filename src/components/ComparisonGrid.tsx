'use client';

import type { DashboardEngineer } from '@/types/dashboard';
import type { DimensionName, DimensionScore } from '@/types/scoring';
import Image from 'next/image';
import EngineerCard from './EngineerCard';
import DimensionRadar from './DimensionRadar';
import ScoreBar from './ScoreBar';
import ConfidenceBadge from './ConfidenceBadge';

interface ComparisonGridProps {
  engineerA: DashboardEngineer;
  engineerB: DashboardEngineer;
}

const dimensionLabels: Record<DimensionName, string> = {
  delivery: 'Delivery',
  review: 'Review',
  ownership: 'Ownership',
  collaboration: 'Collaboration',
  complexity: 'Complexity',
};

const dimensionKeys: DimensionName[] = ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

function ComparisonBar({ scoreA, scoreB, label }: { scoreA: number; scoreB: number; label: string }) {
  const winner = scoreA > scoreB ? 'a' : scoreB > scoreA ? 'b' : 'tie';

  return (
    <div className="space-y-1.5">
      <div className="text-xs font-medium text-muted text-center">{label}</div>
      <div className="flex items-center gap-3">
        <div className="flex-1 flex justify-end">
          <div
            className={`h-2.5 rounded-l-full ${winner === 'a' ? 'bg-accent' : 'bg-border'}`}
            style={{ width: `${scoreA}%`, maxWidth: '100%' }}
          />
        </div>
        <div className="flex items-center gap-1.5 w-16 justify-center shrink-0">
          <span className={`text-xs font-mono ${winner === 'a' ? 'text-accent font-semibold' : 'text-muted'}`}>{scoreA.toFixed(0)}</span>
          <span className="text-xs text-muted">vs</span>
          <span className={`text-xs font-mono ${winner === 'b' ? 'text-accent font-semibold' : 'text-muted'}`}>{scoreB.toFixed(0)}</span>
        </div>
        <div className="flex-1 flex justify-start">
          <div
            className={`h-2.5 rounded-r-full ${winner === 'b' ? 'bg-orange-500' : 'bg-border'}`}
            style={{ width: `${scoreB}%`, maxWidth: '100%' }}
          />
        </div>
      </div>
    </div>
  );
}

export default function ComparisonGrid({ engineerA, engineerB }: ComparisonGridProps) {
  const avatarA = engineerA.avatarUrl || `https://github.com/${engineerA.login}.png?size=112`;
  const avatarB = engineerB.avatarUrl || `https://github.com/${engineerB.login}.png?size=112`;

  return (
    <div className="space-y-6">
      {/* Header cards */}
      <div className="grid grid-cols-2 gap-4">
        <div className="text-center">
          <div className="flex flex-col items-center gap-2">
            <Image src={avatarA} alt={engineerA.login} width={56} height={56} className="rounded-full" />
            <span className="font-semibold text-foreground">{engineerA.login}</span>
            <ConfidenceBadge label={engineerA.confidenceLabel} confidence={engineerA.overallConfidence} size="md" />
          </div>
        </div>
        <div className="text-center">
          <div className="flex flex-col items-center gap-2">
            <Image src={avatarB} alt={engineerB.login} width={56} height={56} className="rounded-full" />
            <span className="font-semibold text-foreground">{engineerB.login}</span>
            <ConfidenceBadge label={engineerB.confidenceLabel} confidence={engineerB.overallConfidence} size="md" />
          </div>
        </div>
      </div>

      {/* Composite score comparison */}
      <div className="rounded-lg border border-border bg-card p-4">
        <div className="text-center text-xs text-muted mb-2 uppercase tracking-wider">Impact Score</div>
        <div className="flex items-center justify-center gap-4">
          <span className={`text-3xl font-bold tabular-nums ${engineerA.compositeScore >= engineerB.compositeScore ? 'text-accent' : 'text-muted'}`}>
            {engineerA.compositeScore.toFixed(1)}
          </span>
          <span className="text-lg text-muted">vs</span>
          <span className={`text-3xl font-bold tabular-nums ${engineerB.compositeScore >= engineerA.compositeScore ? 'text-orange-500' : 'text-muted'}`}>
            {engineerB.compositeScore.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Radar chart overlay */}
      <div className="rounded-lg border border-border bg-card p-4">
        <DimensionRadar
          dimensions={engineerA.dimensions}
          name={engineerA.login}
          overlayDimensions={engineerB.dimensions}
          overlayName={engineerB.login}
        />
      </div>

      {/* Dimension comparison bars */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <h3 className="text-sm font-semibold text-foreground">Dimension Comparison</h3>
        {dimensionKeys.map((key) => (
          <ComparisonBar
            key={key}
            scoreA={engineerA.dimensions[key].finalScore}
            scoreB={engineerB.dimensions[key].finalScore}
            label={dimensionLabels[key]}
          />
        ))}
      </div>

      {/* Stats comparison */}
      <div className="rounded-lg border border-border bg-card p-4">
        <h3 className="text-sm font-semibold text-foreground mb-3">Activity Stats</h3>
        <div className="grid grid-cols-3 gap-4 text-center text-sm">
          <div className="text-muted">{engineerA.login}</div>
          <div className="text-muted text-xs uppercase tracking-wider">Metric</div>
          <div className="text-muted">{engineerB.login}</div>

          <div className="font-mono">{engineerA.prCount}</div>
          <div className="text-muted text-xs">PRs</div>
          <div className="font-mono">{engineerB.prCount}</div>

          <div className="font-mono">{engineerA.reviewCount}</div>
          <div className="text-muted text-xs">Reviews</div>
          <div className="font-mono">{engineerB.reviewCount}</div>

          <div className="font-mono">{engineerA.linesChanged.toLocaleString()}</div>
          <div className="text-muted text-xs">Lines</div>
          <div className="font-mono">{engineerB.linesChanged.toLocaleString()}</div>

          <div className="font-mono">{engineerA.antiGamingPenalty.totalPenalty}</div>
          <div className="text-muted text-xs">Anti-Gaming Penalty</div>
          <div className="font-mono">{engineerB.antiGamingPenalty.totalPenalty}</div>
        </div>
      </div>
    </div>
  );
}
