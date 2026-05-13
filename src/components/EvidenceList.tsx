'use client';

import { useState } from 'react';
import type { EvidenceItem } from '@/types/scoring';
import { formatMetricValue } from '@/lib/format';

interface EvidenceListProps {
  evidence: EvidenceItem[];
  title?: string;
  initialExpanded?: boolean;
}

const typeStyles: Record<EvidenceItem['type'], { bg: string; text: string; dot: string; label: string }> = {
  positive: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400', label: '+' },
  negative: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400', label: '-' },
  neutral: { bg: 'bg-slate-500/10', text: 'text-slate-400', dot: 'bg-slate-400', label: '~' },
};

export default function EvidenceList({ evidence, title, initialExpanded = false }: EvidenceListProps) {
  const [expanded, setExpanded] = useState(initialExpanded);

  if (!evidence.length) return null;

  return (
    <div>
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm font-medium text-muted hover:text-foreground transition-colors"
      >
        <svg
          className={`h-4 w-4 transition-transform ${expanded ? 'rotate-90' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
        </svg>
        {title ?? 'Evidence'} ({evidence.length})
      </button>
      {expanded && (
        <ul className="mt-2 space-y-2 pl-6">
          {evidence.map((item, i) => {
            const style = typeStyles[item.type];
            return (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-xs font-bold ${style.bg} ${style.text}`}>
                  {style.label}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-foreground">{item.description}</p>
                  <p className="text-xs text-muted mt-0.5">
                    {item.metric}: <span className="font-mono">{formatMetricValue(item.value)}</span>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-1 text-accent hover:underline"
                      >
                        [link]
                      </a>
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
