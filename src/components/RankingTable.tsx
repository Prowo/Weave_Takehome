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

const columns: { key: SortKey; label: string; align?: string }[] = [
  { key: 'rank', label: '#' },
  { key: 'login', label: 'Engineer' },
  { key: 'compositeScore', label: 'Impact Score' },
  { key: 'delivery', label: 'Delivery' },
  { key: 'review', label: 'Review' },
  { key: 'ownership', label: 'Ownership' },
  { key: 'collaboration', label: 'Collab' },
  { key: 'complexity', label: 'Complexity' },
  { key: 'prCount', label: 'PRs' },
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
                className="px-3 py-3 text-left text-xs font-medium text-muted uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors select-none whitespace-nowrap"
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
                    <Image src={eng.avatarUrl} alt={eng.login} width={28} height={28} className="rounded-full" />
                    <span className="font-medium text-foreground">{eng.login}</span>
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
                {(['delivery', 'review', 'ownership', 'collaboration', 'complexity'] as DimensionName[]).map((dim) => (
                  <td key={dim} className="px-3 py-3">
                    <span className={`font-mono ${scoreColor(eng.dimensions[dim].finalScore)}`}>
                      {eng.dimensions[dim].finalScore.toFixed(0)}
                    </span>
                  </td>
                ))}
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
