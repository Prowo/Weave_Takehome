'use client';

import { useMemo } from 'react';
import type { FolderActivity } from '@/lib/graph-data';

interface FolderHeatmapProps {
  folderActivity: Map<string, FolderActivity>;
  selectedEngineer: string | null;
  selectedFolder: string | null;
  onSelectFolder: (folder: string | null) => void;
  onSelectEngineer: (login: string | null) => void;
  maxFolders?: number;
}

function activityBar(prCount: number, maxCount: number): { width: string; color: string } {
  const pct = Math.min((prCount / maxCount) * 100, 100);
  if (pct > 60) return { width: `${pct}%`, color: 'bg-emerald-500' };
  if (pct > 30) return { width: `${pct}%`, color: 'bg-emerald-500/60' };
  return { width: `${pct}%`, color: 'bg-emerald-500/30' };
}

export default function FolderHeatmap({
  folderActivity,
  selectedEngineer,
  selectedFolder,
  onSelectFolder,
  onSelectEngineer,
  maxFolders = 30,
}: FolderHeatmapProps) {
  const sorted = useMemo(() => {
    const entries = [...folderActivity.entries()]
      .sort((a, b) => b[1].prCount - a[1].prCount)
      .slice(0, maxFolders);
    return entries;
  }, [folderActivity, maxFolders]);

  const maxCount = useMemo(() => {
    let max = 0;
    for (const [, activity] of sorted) {
      if (activity.prCount > max) max = activity.prCount;
    }
    return max || 1;
  }, [sorted]);

  if (sorted.length === 0) {
    return (
      <div className="p-8 text-center text-muted text-sm">
        No folder data available
      </div>
    );
  }

  return (
    <div className="overflow-y-auto" style={{ maxHeight: 400 }}>
      <div className="space-y-1 p-3">
        {sorted.map(([folder, activity]) => {
          const bar = activityBar(activity.prCount, maxCount);
          const topContributors = [...activity.contributors].slice(0, 3);
          const isSelected = selectedFolder === folder;

          return (
            <div
              key={folder}
              className={`rounded px-3 py-2 cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-accent/10 ring-1 ring-accent'
                  : 'hover:bg-card-hover'
              }`}
              onClick={() =>
                onSelectFolder(selectedFolder === folder ? null : folder)
              }
            >
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-xs font-mono truncate ${
                    isSelected ? 'text-accent' : 'text-foreground'
                  }`}
                >
                  {folder}
                </span>
                <span className="text-[10px] text-muted shrink-0 ml-2">
                  {activity.prCount} PRs
                </span>
              </div>
              <div className="h-1.5 bg-border/30 rounded-full overflow-hidden mb-1">
                <div
                  className={`h-full rounded-full ${bar.color} transition-all`}
                  style={{ width: bar.width }}
                />
              </div>
              <div className="flex items-center gap-1 flex-wrap">
                {topContributors.map((contributor) => (
                  <button
                    key={contributor}
                    className={`text-[10px] rounded px-1.5 py-0.5 transition-colors ${
                      selectedEngineer === contributor
                        ? 'bg-accent/20 text-accent'
                        : 'bg-card text-muted hover:text-foreground'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectEngineer(
                        selectedEngineer === contributor ? null : contributor,
                      );
                    }}
                  >
                    {contributor}
                  </button>
                ))}
                {activity.contributors.size > 3 && (
                  <span className="text-[10px] text-muted">
                    +{activity.contributors.size - 3}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
