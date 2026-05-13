'use client';

import Image from 'next/image';
import Link from 'next/link';
import type { DashboardEngineer } from '@/types/dashboard';
import type { DimensionName, DimensionScore } from '@/types/scoring';
import ConfidenceBadge from '@/components/ConfidenceBadge';
import DimensionRadar from '@/components/DimensionRadar';
import ScoreBar from '@/components/ScoreBar';
import EvidenceList from '@/components/EvidenceList';
import { formatScore, formatNumber } from '@/lib/format';

interface EngineerDetailViewProps {
  engineer: DashboardEngineer;
  repoName: string;
}

const dimensionLabels: Record<DimensionName, { label: string; description: string }> = {
  delivery: {
    label: 'Delivery',
    description: 'Quality and consistency of code contributions',
  },
  review: {
    label: 'Review',
    description: 'Code review participation and thoroughness',
  },
  ownership: {
    label: 'Ownership',
    description: 'Domain ownership and stewardship',
  },
  collaboration: {
    label: 'Collaboration',
    description: 'How this engineer enables others',
  },
  complexity: {
    label: 'Complexity',
    description: 'Difficulty level of work undertaken',
  },
};

const dimensionKeys: DimensionName[] = ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

export default function EngineerDetailView({ engineer, repoName }: EngineerDetailViewProps) {
  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Back link */}
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-foreground transition-colors mb-6"
      >
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M15 18l-6-6 6-6" />
        </svg>
        Back to Rankings
      </Link>

      {/* Header */}
      <div className="rounded-lg border border-border bg-card p-6 mb-6">
        <div className="flex items-start gap-5">
          <Image
            src={engineer.avatarUrl}
            alt={engineer.login}
            width={72}
            height={72}
            className="rounded-full"
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold text-foreground">{engineer.login}</h1>
              {engineer.rank && (
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold
                  ${engineer.rank === 1 ? 'bg-yellow-500/15 text-yellow-400' :
                    engineer.rank === 2 ? 'bg-slate-400/15 text-slate-300' :
                    engineer.rank === 3 ? 'bg-amber-600/15 text-amber-500' :
                    'bg-card text-muted border border-border'}`}>
                  #{engineer.rank}
                </span>
              )}
              <ConfidenceBadge label={engineer.confidenceLabel} confidence={engineer.overallConfidence} size="md" />
            </div>
            <p className="mt-2 text-sm text-muted max-w-2xl">{engineer.summary}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {engineer.topAreas.map((area) => (
                <span key={area} className="rounded bg-accent/10 px-2 py-0.5 text-xs text-accent">
                  {area}
                </span>
              ))}
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-4xl font-bold tabular-nums text-foreground">{formatScore(engineer.compositeScore)}</div>
            <div className="text-sm text-muted">Impact Score</div>
          </div>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'PRs Merged', value: engineer.prCount },
          { label: 'Reviews Given', value: engineer.reviewCount },
          { label: 'Lines Changed', value: formatNumber(engineer.linesChanged) },
          { label: 'Anti-Gaming Penalty', value: engineer.antiGamingPenalty.totalPenalty },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border border-border bg-card p-3 text-center">
            <div className="text-xl font-bold tabular-nums text-foreground">{stat.value}</div>
            <div className="text-xs text-muted mt-0.5">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Radar chart */}
      <div className="rounded-lg border border-border bg-card p-6 mb-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Dimension Profile</h2>
        <DimensionRadar dimensions={engineer.dimensions} name={engineer.login} />
      </div>

      {/* Dimension details */}
      <div className="space-y-4 mb-6">
        <h2 className="text-lg font-semibold text-foreground">Dimension Breakdown</h2>
        {dimensionKeys.map((key) => {
          const dim: DimensionScore = engineer.dimensions[key];
          const meta = dimensionLabels[key];
          return (
            <div key={key} className="rounded-lg border border-border bg-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <h3 className="font-semibold text-foreground">{meta.label}</h3>
                  <p className="text-xs text-muted">{meta.description}</p>
                </div>
                <div className="text-right">
                  <span className="text-xl font-bold tabular-nums text-foreground">{dim.finalScore.toFixed(0)}</span>
                  <span className="text-xs text-muted"> / 100</span>
                  {dim.penalty > 0 && (
                    <div className="text-xs text-red-400">-{dim.penalty} penalty</div>
                  )}
                </div>
              </div>
              <ScoreBar score={dim.finalScore} confidence={dim.confidence} />
              <div className="mt-3">
                <EvidenceList evidence={dim.evidence} title="Evidence" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Highlights */}
      {engineer.highlights.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-5 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-3">Highlights</h2>
          <ul className="space-y-2">
            {engineer.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
                <span className="text-slate-300">{h}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Caveats */}
      {engineer.caveats.length > 0 && (
        <div className="rounded-lg border border-yellow-500/20 bg-yellow-500/5 p-5 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-3">Caveats</h2>
          <ul className="space-y-2">
            {engineer.caveats.map((c, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
                <span className="text-slate-300">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Anti-gaming details */}
      {engineer.antiGamingPenalty.details.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-5">
          <h2 className="text-lg font-semibold text-foreground mb-3">Anti-Gaming Analysis</h2>
          <ul className="space-y-2">
            {engineer.antiGamingPenalty.details.map((d, i) => (
              <li key={i} className="flex items-start gap-2 text-sm text-muted">
                <span className="mt-1 h-1.5 w-1.5 rounded-full bg-negative shrink-0" />
                {d}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
