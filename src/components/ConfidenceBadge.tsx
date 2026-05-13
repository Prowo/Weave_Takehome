'use client';

type ConfidenceLabel = 'high' | 'medium' | 'low';

interface ConfidenceBadgeProps {
  label: ConfidenceLabel;
  confidence?: number;
  size?: 'sm' | 'md';
}

const config: Record<ConfidenceLabel, { bg: string; text: string; dot: string; tooltip: string }> = {
  high: {
    bg: 'bg-emerald-500/10',
    text: 'text-emerald-400',
    dot: 'bg-emerald-400',
    tooltip: 'High confidence: plenty of data to support this score',
  },
  medium: {
    bg: 'bg-yellow-500/10',
    text: 'text-yellow-400',
    dot: 'bg-yellow-400',
    tooltip: 'Medium confidence: moderate data available, score may shift with more data',
  },
  low: {
    bg: 'bg-red-500/10',
    text: 'text-red-400',
    dot: 'bg-red-400',
    tooltip: 'Low confidence: limited data, treat this score as preliminary',
  },
};

export default function ConfidenceBadge({ label, confidence, size = 'sm' }: ConfidenceBadgeProps) {
  const c = config[label];
  const sizeClasses = size === 'sm' ? 'text-xs px-1.5 py-0.5' : 'text-sm px-2 py-1';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full font-medium ${c.bg} ${c.text} ${sizeClasses} cursor-help`}
      title={c.tooltip + (confidence != null ? ` (${Math.round(confidence * 100)}%)` : '')}
    >
      <span className={`inline-block h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {label.charAt(0).toUpperCase() + label.slice(1)}
    </span>
  );
}
