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
            src={engineer.avatarUrl || `https://github.com/${engineer.login}.png?size=144`}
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
              <a
                href={`https://github.com/${engineer.login}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs text-muted hover:text-foreground hover:border-foreground/30 transition-colors"
              >
                <svg width={12} height={12} viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
                </svg>
                GitHub
              </a>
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
          { label: 'Top Areas', value: engineer.topAreas.length },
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
