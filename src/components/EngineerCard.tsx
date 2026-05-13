import Image from 'next/image';
import Link from 'next/link';
import type { DashboardEngineer } from '@/types/dashboard';
import ConfidenceBadge from './ConfidenceBadge';
import { formatScore } from '@/lib/format';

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

export default function EngineerCard({ engineer, rank, compact = false, href }: EngineerCardProps) {
  const rankStyle = rank && rank <= 3 ? rankStyles[rank] : 'border-border';

  const content = (
    <div className={`rounded-lg border p-4 transition-colors ${rankStyle} ${href ? 'hover:bg-card-hover cursor-pointer' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="relative shrink-0">
          <Image
            src={engineer.avatarUrl}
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
            <ConfidenceBadge label={engineer.confidenceLabel} confidence={engineer.overallConfidence} />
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
    </div>
  );

  if (href) {
    return <Link href={href} className="block">{content}</Link>;
  }

  return content;
}
