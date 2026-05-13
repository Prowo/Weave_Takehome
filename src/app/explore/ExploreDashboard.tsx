'use client';

import { useState, useMemo } from 'react';
import type { DashboardEngineer } from '@/types/dashboard';
import type { NormalizedData } from '@/lib/load-data';
import {
  buildTemporalData,
  buildFolderActivity,
  buildEngineerGraph,
} from '@/lib/graph-data';
import TemporalHeatmap from '@/components/TemporalHeatmap';
import FolderHeatmap from '@/components/FolderHeatmap';
import KnowledgeGraph from '@/components/KnowledgeGraph';

interface ExploreDashboardProps {
  normalizedData: NormalizedData;
  dashboardEngineers: DashboardEngineer[];
}

export default function ExploreDashboard({
  normalizedData,
  dashboardEngineers,
}: ExploreDashboardProps) {
  const [selectedEngineer, setSelectedEngineer] = useState<string>(
    dashboardEngineers[0]?.login ?? '',
  );
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [selectedWeek, setSelectedWeek] = useState<string | null>(null);

  const temporalData = useMemo(
    () => buildTemporalData(normalizedData),
    [normalizedData],
  );

  const folderActivity = useMemo(
    () => buildFolderActivity(normalizedData),
    [normalizedData],
  );

  const engineerGraph = useMemo(
    () =>
      selectedEngineer
        ? buildEngineerGraph(normalizedData, selectedEngineer)
        : { nodes: [], edges: [] },
    [normalizedData, selectedEngineer],
  );

  if (normalizedData.prs.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-4">Explore</h1>
        <div className="rounded-lg border border-border bg-card p-12 text-center">
          <p className="text-muted">
            No normalized data available. Run the data pipeline to generate
            normalized.json.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Explore</h1>
          <p className="mt-1 text-sm text-muted">
            Contribution patterns across time, folders, and relationships
          </p>
        </div>

        <div className="w-full sm:w-64">
          <label
            htmlFor="engineer-select"
            className="block text-sm font-medium text-muted mb-1.5"
          >
            Focus Engineer
          </label>
          <select
            id="engineer-select"
            value={selectedEngineer}
            onChange={(e) => {
              setSelectedEngineer(e.target.value);
              setSelectedWeek(null);
              setSelectedFolder(null);
            }}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {dashboardEngineers.map((e) => (
              <option key={e.login} value={e.login}>
                {e.login}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Active filters */}
      {(selectedWeek || selectedFolder) && (
        <div className="mb-4 flex items-center gap-2 text-sm">
          <span className="text-muted">Active filters:</span>
          {selectedWeek && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-0.5 text-accent">
              Week: {selectedWeek}
              <button
                onClick={() => setSelectedWeek(null)}
                className="ml-1 hover:text-accent/70"
                aria-label="Clear week filter"
              >
                &times;
              </button>
            </span>
          )}
          {selectedFolder && (
            <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 px-3 py-0.5 text-accent">
              Folder: {selectedFolder}
              <button
                onClick={() => setSelectedFolder(null)}
                className="ml-1 hover:text-accent/70"
                aria-label="Clear folder filter"
              >
                &times;
              </button>
            </span>
          )}
        </div>
      )}

      {/* Temporal Heatmap */}
      <section className="mb-6">
        <div className="rounded-lg border border-border bg-card overflow-hidden">
          <div className="px-4 py-3 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">
              Temporal Heatmap
            </h2>
            <p className="text-xs text-muted mt-0.5">
              Activity intensity by engineer and week — click cells to filter
            </p>
          </div>
          <TemporalHeatmap
            data={temporalData}
            selectedEngineer={selectedEngineer}
            selectedWeek={selectedWeek}
            onSelectWeek={setSelectedWeek}
            onSelectEngineer={(login) => {
              if (login && dashboardEngineers.some((e) => e.login === login)) {
                setSelectedEngineer(login);
              }
            }}
          />
        </div>
      </section>

      {/* Folder Activity + Knowledge Graph */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section>
          <div className="rounded-lg border border-border bg-card overflow-hidden h-full">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="text-sm font-semibold text-foreground">
                Folder Activity
              </h2>
              <p className="text-xs text-muted mt-0.5">
                PR activity grouped by directory — click to explore
              </p>
            </div>
            <FolderHeatmap
              folderActivity={folderActivity}
              selectedEngineer={selectedEngineer}
              selectedFolder={selectedFolder}
              onSelectFolder={setSelectedFolder}
              onSelectEngineer={(login) => {
                if (login && dashboardEngineers.some((e) => e.login === login)) {
                  setSelectedEngineer(login);
                }
              }}
            />
          </div>
        </section>

        <section>
          <div className="rounded-lg border border-border bg-card overflow-hidden h-full">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="text-sm font-semibold text-foreground">
                Knowledge Graph
              </h2>
              <p className="text-xs text-muted mt-0.5">
                Trace connections for {selectedEngineer || 'selected engineer'}
              </p>
            </div>
            <KnowledgeGraph
              data={engineerGraph}
              engineerLogin={selectedEngineer}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
