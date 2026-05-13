'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { DashboardEngineer } from '@/types/dashboard';
import type { DimensionName } from '@/types/scoring';
import ConfidenceBadge from './ConfidenceBadge';
import { formatScore, formatNumber } from '@/lib/format';

interface EngineerCardProps {
  engineer: DashboardEngineer;
  rank?: number;
  compact?: boolean;
  href?: string;
}

const rankStyles: Record<number, string> = {
  1: 'border-yellow-500/40 bg-yellow-500/5',
  2: 'border-slate-400/30 bg-slate-400/5',
  3: 'border-amber-600/30 bg-amber-600/5',
};

const dimensionKeys: DimensionName[] = ['delivery', 'review', 'ownership', 'collaboration', 'complexity'];

function dimensionColor(score: number): string {
  if (score >= 70) return 'bg-emerald-500';
  if (score >= 50) return 'bg-yellow-500';
  if (score >= 30) return 'bg-orange-500';
  return 'bg-red-500';
}

function avatarSrc(engineer: { login: string; avatarUrl?: string }): string {
  if (engineer.avatarUrl) return engineer.avatarUrl;
  return `https://github.com/${engineer.login}.png?size=88`;
}

function GitHubIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export default function EngineerCard({ engineer, rank, compact = false, href }: EngineerCardProps) {
  const [expanded, setExpanded] = useState(false);
  const rankStyle = rank && rank <= 3 ? rankStyles[rank] : 'border-border';

  const handleToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setExpanded(!expanded);
  };

  const content = (
    <div className={`rounded-lg border p-4 transition-colors ${rankStyle} ${href ? 'hover:bg-card-hover cursor-pointer' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <Image
            src={avatarSrc(engineer)}
            alt={engineer.login}
            width={compact ? 36 : 44}
            height={compact ? 36 : 44}
            className="rounded-full"
          />
          {rank && rank <= 3 && (
            <span className={`absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold
              ${rank === 1 ? 'bg-yellow-500 text-black' : rank === 2 ? 'bg-slate-300 text-black' : 'bg-amber-600 text-white'}`}>
              {rank}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground truncate">{engineer.login}</span>
            <a
              href={`https://github.com/${engineer.login}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted hover:text-foreground transition-colors shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <GitHubIcon />
            </a>
            <ConfidenceBadge label={engineer.confidenceLabel} confidence={engineer.overallConfidence} />
            {!compact && (
              <button
                onClick={handleToggle}
                className="ml-auto text-muted hover:text-foreground transition-colors shrink-0"
                aria-label={expanded ? 'Collapse' : 'Expand'}
              >
                <svg className="h-4 w-4 transition-transform" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                  style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}>
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>
            )}
          </div>
          {!compact && (
            <>
              <div className="mt-1 text-sm text-muted">
                Impact Score: <span className="font-mono text-foreground font-semibold">{formatScore(engineer.compositeScore)}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {engineer.topAreas.slice(0, 3).map((area) => (
                  <span key={area} className="rounded bg-accent/10 px-1.5 py-0.5 text-xs text-accent">
                    {area}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        {!compact && (
          <div className="text-right shrink-0">
            <div className="text-2xl font-bold tabular-nums text-foreground">{formatScore(engineer.compositeScore)}</div>
            <div className="text-xs text-muted">impact score</div>
          </div>
        )}
      </div>
      {expanded && !compact && (
        <div className="mt-3 pt-3 border-t border-border/50 space-y-3">
          <div className="flex gap-4 text-xs text-muted">
            <span><strong className="text-foreground">{engineer.prCount}</strong> PRs</span>
            <span><strong className="text-foreground">{engineer.reviewCount}</strong> Reviews</span>
            <span><strong className="text-foreground">{formatNumber(engineer.linesChanged)}</strong> Lines</span>
          </div>
          <div className="space-y-1.5">
            {dimensionKeys.map((dim) => {
              const score = engineer.dimensions[dim].finalScore;
              return (
                <div key={dim} className="flex items-center gap-2">
                  <span className="text-xs text-muted w-24 capitalize">{dim}</span>
                  <div className="flex-1 h-2 bg-border rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${dimensionColor(score)}`} style={{ width: `${Math.min(score, 100)}%` }} />
                  </div>
                  <span className="text-xs text-muted tabular-nums w-8 text-right">{score.toFixed(0)}</span>
                </div>
              );
            })}
          </div>
          {engineer.summary && (
            <p className="text-xs text-muted">{engineer.summary}</p>
          )}
        </div>
      )}
    </div>
  );

  if (href) {
    return <Link href={href} className="block">{content}</Link>;
  }

  return content;
}
