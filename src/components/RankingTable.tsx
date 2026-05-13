'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import type { DashboardEngineer } from '@/types/dashboard';
import type { DimensionName } from '@/types/scoring';
import ConfidenceBadge from './ConfidenceBadge';
import { formatScore } from '@/lib/format';

interface RankingTableProps {
  engineers: DashboardEngineer[];
}

type SortKey = 'rank' | 'login' | 'compositeScore' | 'delivery' | 'review' | 'ownership' | 'collaboration' | 'complexity' | 'prCount';
type SortDir = 'asc' | 'desc';

const columns: { key: SortKey; label: string; tooltip: string }[] = [
  { key: 'rank', label: '#', tooltip: 'Rank position' },
  { key: 'login', label: 'Engineer', tooltip: 'GitHub username' },
  { key: 'compositeScore', label: 'Impact Score', tooltip: 'Weighted composite of all 5 dimensions, adjusted by confidence' },
  { key: 'delivery', label: 'Delivery', tooltip: 'Quality & consistency of code: PR size, merge rate, lines changed' },
  { key: 'review', label: 'Review', tooltip: 'Review participation & thoroughness: volume, word count, engagement' },
  { key: 'ownership', label: 'Ownership', tooltip: 'Domain stewardship: directories touched, scopes, file type breadth' },
  { key: 'collaboration', label: 'Collab', tooltip: 'Team amplification: comments on others, reciprocity, unique collaborators' },
  { key: 'complexity', label: 'Complexity', tooltip: 'Technical difficulty: files/lines per PR, core logic, multi-domain work' },
  { key: 'prCount', label: 'PRs', tooltip: 'Number of merged pull requests' },
];

function getDimensionScore(engineer: DashboardEngineer, dim: string): number {
  if (dim === 'compositeScore') return engineer.compositeScore;
  if (dim === 'prCount') return engineer.prCount;
  if (dim === 'login') return 0;
  if (dim === 'rank') return engineer.rank ?? 0;
  return engineer.dimensions[dim as DimensionName]?.finalScore ?? 0;
}

function scoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-400';
  if (score >= 60) return 'text-yellow-400';
  if (score >= 40) return 'text-orange-400';
  return 'text-red-400';
}

function avatarSrc(eng: { login: string; avatarUrl?: string }): string {
  if (eng.avatarUrl) return eng.avatarUrl;
  return `https://github.com/${eng.login}.png?size=56`;
}

function GitHubIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 16 16" fill="currentColor" className="shrink-0">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}

export default function RankingTable({ engineers }: RankingTableProps) {
  const router = useRouter();
  const [sortKey, setSortKey] = useState<SortKey>('rank');
  const [sortDir, setSortDir] = useState<SortDir>('asc');

  const handleSort = (key: SortKey) => {
    if (key === sortKey) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir(key === 'rank' ? 'asc' : 'desc');
    }
  };

  const sorted = [...engineers].sort((a, b) => {
    const aVal = getDimensionScore(a, sortKey);
    const bVal = getDimensionScore(b, sortKey);
    if (sortKey === 'login') {
      return sortDir === 'asc' ? a.login.localeCompare(b.login) : b.login.localeCompare(a.login);
    }
    return sortDir === 'asc' ? aVal - bVal : bVal - aVal;
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-card border-b border-border">
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col.key)}
                title={col.tooltip}
                className="px-3 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors select-none whitespace-nowrap group relative"
              >
                <span className="inline-flex items-center gap-1">
                  {col.label}
                  {sortKey === col.key && (
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      {sortDir === 'asc' ? (
                        <path d="M18 15l-6-6-6 6" />
                      ) : (
                        <path d="M6 9l6 6 6-6" />
                      )}
                    </svg>
                  )}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((eng, idx) => {
            const isTop3 = (eng.rank ?? 99) <= 3;
            return (
              <tr
                key={eng.login}
                onClick={() => router.push(`/engineer/${eng.login}`)}
                className={`border-b border-border/50 cursor-pointer transition-colors hover:bg-card-hover
                  ${isTop3 ? 'bg-accent/[0.03]' : ''}
                  ${idx === sorted.length - 1 ? 'border-b-0' : ''}`}
              >
                <td className="px-3 py-3">
                  <span className={`font-mono text-sm ${eng.rank === 1 ? 'text-yellow-400 font-bold' : eng.rank === 2 ? 'text-slate-300 font-semibold' : eng.rank === 3 ? 'text-amber-500 font-semibold' : 'text-muted'}`}>
                    {eng.rank ?? idx + 1}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2.5">
                    <Image src={avatarSrc(eng)} alt={eng.login} width={28} height={28} className="rounded-full" />
                    <span className="font-medium text-foreground">{eng.login}</span>
                    <a
                      href={`https://github.com/${eng.login}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-foreground transition-colors"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <GitHubIcon />
                    </a>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`font-mono font-semibold ${scoreColor(eng.compositeScore)}`}>
                      {formatScore(eng.compositeScore)}
                    </span>
                    <ConfidenceBadge label={eng.confidenceLabel} confidence={eng.overallConfidence} />
                  </div>
                </td>
                {(['delivery', 'review', 'ownership', 'collaboration', 'complexity'] as DimensionName[]).map((dim) => {
                  const dimScore = eng.dimensions[dim];
                  return (
                    <td key={dim} className="px-3 py-3" title={`${dim}: ${dimScore.finalScore.toFixed(1)}/100 (confidence: ${Math.round(dimScore.confidence * 100)}%)`}>
                      <span className={`font-mono ${scoreColor(dimScore.finalScore)}`}>
                        {dimScore.finalScore.toFixed(0)}
                      </span>
                    </td>
                  );
                })}
                <td className="px-3 py-3">
                  <span className="text-muted tabular-nums">{eng.prCount}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
