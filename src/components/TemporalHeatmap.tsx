'use client';

import { useMemo, useState } from 'react';
import type { TemporalData } from '@/lib/graph-data';

interface TemporalHeatmapProps {
  data: TemporalData;
  selectedEngineer: string | null;
  selectedWeek: string | null;
  onSelectWeek: (week: string | null) => void;
  onSelectEngineer: (login: string | null) => void;
}

function heatColor(value: number, max: number): string {
  if (value === 0) return 'bg-border/30';
  const intensity = Math.min(value / max, 1);
  if (intensity > 0.75) return 'bg-emerald-500';
  if (intensity > 0.5) return 'bg-emerald-500/70';
  if (intensity > 0.25) return 'bg-emerald-500/40';
  return 'bg-emerald-500/20';
}

function formatWeek(weekKey: string): string {
  const match = weekKey.match(/^(\d{4})-W(\d{2})$/);
  if (!match) return weekKey;
  return `W${match[2]}`;
}

export default function TemporalHeatmap({
  data,
  selectedEngineer,
  selectedWeek,
  onSelectWeek,
  onSelectEngineer,
}: TemporalHeatmapProps) {
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

  const topEngineers = useMemo(() => {
    const totals = new Map<string, number>();
    for (const [login, weeks] of data.engineers) {
      let total = 0;
      for (const score of weeks.values()) total += score;
      totals.set(login, total);
    }
    return [...totals.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 25)
      .map(([login]) => login);
  }, [data]);

  const maxValue = useMemo(() => {
    let max = 0;
    for (const [, weeks] of data.engineers) {
      for (const score of weeks.values()) {
        if (score > max) max = score;
      }
    }
    return max || 1;
  }, [data]);

  if (data.weeks.length === 0) {
    return (
      <div className="p-8 text-center text-muted text-sm">
        No temporal data available
      </div>
    );
  }

  return (
    <div>
      <div className="overflow-x-auto overflow-y-auto" style={{ maxHeight: 500 }}>
        <table className="border-collapse" style={{ minWidth: data.weeks.length * 32 + 120 }}>
          <thead className="sticky top-0 z-10">
            <tr className="bg-card">
              <th className="w-28 min-w-[7rem] text-left text-[10px] text-muted font-normal pb-1 pl-3">
                Engineer
              </th>
              {data.weeks.map((week) => (
                <th
                  key={week}
                  className={`w-8 min-w-[2rem] text-center text-[10px] font-normal pb-1 cursor-pointer hover:text-foreground transition-colors ${
                    selectedWeek === week ? 'text-accent font-medium' : 'text-muted'
                  }`}
                  onClick={() => onSelectWeek(selectedWeek === week ? null : week)}
                  title={week}
                >
                  {formatWeek(week)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {topEngineers.map((login) => {
              const weeks = data.engineers.get(login);
              return (
                <tr
                  key={login}
                  className={selectedEngineer === login ? 'opacity-100' : 'opacity-80 hover:opacity-100'}
                >
                  <td className="w-28 min-w-[7rem] pr-2 pl-3 py-[1px]">
                    <button
                      className={`w-full text-left text-xs truncate cursor-pointer transition-colors ${
                        selectedEngineer === login
                          ? 'text-accent font-medium'
                          : 'text-muted hover:text-foreground'
                      }`}
                      onClick={() =>
                        onSelectEngineer(selectedEngineer === login ? null : login)
                      }
                      title={login}
                    >
                      {login}
                    </button>
                  </td>
                  {data.weeks.map((week) => {
                    const value = weeks?.get(week) ?? 0;
                    const isSelected = selectedWeek === week;
                    const cellKey = `${login}-${week}`;
                    const isHovered = hoveredCell === cellKey;

                    return (
                      <td key={week} className="p-[1px]">
                        <div
                          className={`w-8 h-[22px] rounded-sm cursor-pointer transition-all flex items-center justify-center ${
                            heatColor(value, maxValue)
                          } ${isSelected ? 'ring-1 ring-accent' : ''} ${
                            isHovered ? 'ring-1 ring-foreground/50 scale-110 z-10' : ''
                          }`}
                          onClick={() =>
                            onSelectWeek(selectedWeek === week ? null : week)
                          }
                          onMouseEnter={() => setHoveredCell(cellKey)}
                          onMouseLeave={() => setHoveredCell(null)}
                          title={`${login} — ${week}: score ${Math.round(value)}`}
                        >
                          {isHovered && value > 0 && (
                            <span className="text-[8px] font-bold text-white drop-shadow">
                              {Math.round(value)}
                            </span>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 px-3 py-2 border-t border-border/50">
        <div className="flex items-center gap-1.5 text-[10px] text-muted">
          <span>Less</span>
          <div className="flex gap-0.5">
            <div className="w-3 h-3 rounded-sm bg-border/30" />
            <div className="w-3 h-3 rounded-sm bg-emerald-500/20" />
            <div className="w-3 h-3 rounded-sm bg-emerald-500/40" />
            <div className="w-3 h-3 rounded-sm bg-emerald-500/70" />
            <div className="w-3 h-3 rounded-sm bg-emerald-500" />
          </div>
          <span>More</span>
        </div>
        <div className="text-[10px] text-muted">
          Click engineer to focus graph. Click week to filter. Hover cells for scores.
        </div>
      </div>
    </div>
  );
}
