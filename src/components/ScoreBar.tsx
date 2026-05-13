interface ScoreBarProps {
  score: number;
  maxScore?: number;
  confidence?: number;
  showValue?: boolean;
  height?: string;
}

function getScoreColor(score: number): string {
  if (score >= 75) return 'from-emerald-500 to-emerald-400';
  if (score >= 50) return 'from-yellow-500 to-yellow-400';
  return 'from-red-500 to-red-400';
}

export default function ScoreBar({ score, maxScore = 100, confidence, showValue = true, height = 'h-2' }: ScoreBarProps) {
  const pct = Math.min((score / maxScore) * 100, 100);
  const color = getScoreColor(score);
  const opacity = confidence != null ? 0.4 + confidence * 0.6 : 1;

  return (
    <div className="flex items-center gap-2 w-full">
      <div className={`flex-1 ${height} rounded-full bg-border overflow-hidden`}>
        <div
          className={`${height} rounded-full bg-gradient-to-r ${color} transition-all duration-500`}
          style={{ width: `${pct}%`, opacity }}
        />
      </div>
      {showValue && (
        <span className="text-xs text-muted w-8 text-right tabular-nums">{score.toFixed(0)}</span>
      )}
    </div>
  );
}
