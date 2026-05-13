'use client';

import { useState, useMemo } from 'react';
import type { GraphData, GraphNode } from '@/lib/graph-data';

interface KnowledgeGraphProps {
  data: GraphData;
  engineerLogin: string;
}

type ViewMode = 'trace' | 'graph';

const typeColors: Record<string, string> = {
  engineer: 'bg-blue-500',
  pr: 'bg-purple-500',
  folder: 'bg-emerald-500',
  label: 'bg-yellow-500',
  reviewer: 'bg-orange-500',
};

const typeBorders: Record<string, string> = {
  engineer: 'border-blue-500/40',
  pr: 'border-purple-500/40',
  folder: 'border-emerald-500/40',
  label: 'border-yellow-500/40',
  reviewer: 'border-orange-500/40',
};

function TracePathView({ data, engineerLogin }: { data: GraphData; engineerLogin: string }) {
  const authoredEdges = data.edges.filter((e) => e.type === 'authored');
  const reviewedEdges = data.edges.filter((e) => e.type === 'reviewed');
  const authoredPRIds = new Set(authoredEdges.map((e) => e.target));
  const reviewedPRIds = new Set(reviewedEdges.map((e) => e.target));

  function getConnected(prId: string, edgeType: string) {
    const seen = new Set<string>();
    return data.edges
      .filter((e) => e.source === prId && e.type === edgeType)
      .map((e) => data.nodes.find((n) => n.id === e.target))
      .filter((n): n is GraphNode => {
        if (!n) return false;
        if (seen.has(n.id)) return false;
        seen.add(n.id);
        return true;
      });
  }

  return (
    <div className="p-3 space-y-4 max-h-[500px] overflow-y-auto text-sm">
      {/* Authored PRs */}
      {authoredEdges.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            Authored PRs
          </h3>
          <div className="space-y-2">
            {authoredEdges.slice(0, 5).map((edge) => {
              const prNode = data.nodes.find((n) => n.id === edge.target);
              if (!prNode) return null;
              const folders = getConnected(prNode.id, 'touched');
              const labels = getConnected(prNode.id, 'has_label');
              const reviewers = getConnected(prNode.id, 'reviewed_by');

              return (
                <div key={prNode.id} className="rounded border border-border/50 bg-card-hover/50 p-2.5">
                  <div className="flex items-start gap-2">
                    <span className={`shrink-0 mt-1 h-2 w-2 rounded-full ${typeColors.pr}`} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground text-xs truncate" title={prNode.label}>
                        {prNode.label}
                      </div>
                      {(folders.length > 0 || labels.length > 0) && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {folders.slice(0, 3).map((f) => (
                            <span key={f.id} className="text-[10px] rounded px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400">
                              {f.label}
                            </span>
                          ))}
                          {labels.slice(0, 3).map((l) => (
                            <span key={l.id} className="text-[10px] rounded px-1.5 py-0.5 bg-yellow-500/10 text-yellow-400">
                              {l.label}
                            </span>
                          ))}
                        </div>
                      )}
                      {reviewers.length > 0 && (
                        <div className="text-[10px] text-muted mt-1">
                          Reviewed by: {reviewers.map((r) => r.label).join(', ')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Reviewed PRs */}
      {reviewedEdges.length > 0 && (
        <div>
          <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">
            Reviewed PRs
          </h3>
          <div className="space-y-2">
            {reviewedEdges.slice(0, 5).map((edge) => {
              const prNode = data.nodes.find((n) => n.id === edge.target);
              if (!prNode) return null;
              const authorNode = data.nodes.find(
                (n) =>
                  n.type === 'engineer' &&
                  data.edges.some(
                    (e) => e.source === n.id && e.target === prNode.id && e.type === 'authored',
                  ),
              );

              return (
                <div key={prNode.id} className="rounded border border-border/50 bg-card-hover/50 p-2.5">
                  <div className="flex items-start gap-2">
                    <span className={`shrink-0 mt-1 h-2 w-2 rounded-full ${typeColors.pr}`} />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground text-xs truncate" title={prNode.label}>
                        {prNode.label}
                      </div>
                      {authorNode && (
                        <div className="text-[10px] text-muted mt-0.5">
                          by {authorNode.label}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex flex-wrap gap-3 pt-2 border-t border-border/50">
        {Object.entries(typeColors).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5 text-[10px] text-muted">
            <span className={`h-2 w-2 rounded-full ${color}`} />
            <span className="capitalize">{type}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function InteractiveGraphView({ data }: { data: GraphData }) {
  // Simple SVG-based graph layout
  const positioned = useMemo(() => {
    const centerX = 250;
    const centerY = 200;
    const nodes = data.nodes.map((node, i) => {
      let x: number, y: number;
      if (node.type === 'engineer') {
        x = centerX;
        y = centerY;
      } else if (node.type === 'pr') {
        const angle = (i / data.nodes.filter((n) => n.type === 'pr').length) * Math.PI * 2;
        x = centerX + Math.cos(angle) * 100;
        y = centerY + Math.sin(angle) * 80;
      } else {
        const prEdges = data.edges.filter((e) => e.target === node.id || e.source === node.id);
        const prNode = prEdges[0]
          ? data.nodes.find((n) => n.id === (prEdges[0].type === 'touched' || prEdges[0].type === 'has_label' || prEdges[0].type === 'reviewed_by' ? prEdges[0].source : prEdges[0].target))
          : null;
        if (prNode) {
          const prIdx = data.nodes.indexOf(prNode);
          const baseAngle = (prIdx / data.nodes.filter((n) => n.type === 'pr').length) * Math.PI * 2;
          const prX = centerX + Math.cos(baseAngle) * 100;
          const prY = centerY + Math.sin(baseAngle) * 80;
          const offset = (i % 3 + 1) * 35;
          x = prX + Math.cos(baseAngle) * offset;
          y = prY + Math.sin(baseAngle) * offset;
        } else {
          x = centerX + (i - data.nodes.length / 2) * 30;
          y = 20 + (i % 5) * 30;
        }
      }
      return { ...node, x, y };
    });
    return nodes;
  }, [data]);

  const svgColors: Record<string, string> = {
    engineer: '#3b82f6',
    pr: '#a855f7',
    folder: '#10b981',
    label: '#eab308',
    reviewer: '#f97316',
  };

  return (
    <div className="p-2 overflow-auto" style={{ maxHeight: 500 }}>
      <svg viewBox="0 0 500 400" className="w-full h-auto">
        {/* Edges */}
        {data.edges.map((edge, i) => {
          const source = positioned.find((n) => n.id === edge.source);
          const target = positioned.find((n) => n.id === edge.target);
          if (!source || !target) return null;
          return (
            <line
              key={i}
              x1={source.x}
              y1={source.y}
              x2={target.x}
              y2={target.y}
              stroke="rgba(148,163,184,0.2)"
              strokeWidth={1}
            />
          );
        })}
        {/* Nodes */}
        {positioned.map((node) => (
          <g key={node.id}>
            <circle
              cx={node.x}
              cy={node.y}
              r={node.type === 'engineer' ? 12 : node.type === 'pr' ? 8 : 5}
              fill={svgColors[node.type] || '#64748b'}
              opacity={0.8}
            />
            <text
              x={node.x}
              y={node.y + (node.type === 'engineer' ? 22 : 16)}
              textAnchor="middle"
              fill="rgba(203,213,225,0.7)"
              fontSize={node.type === 'engineer' ? 9 : 7}
            >
              {node.label.length > 20 ? node.label.slice(0, 18) + '..' : node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}

export default function KnowledgeGraph({ data, engineerLogin }: KnowledgeGraphProps) {
  const [mode, setMode] = useState<ViewMode>('trace');

  if (data.nodes.length === 0) {
    return (
      <div className="p-8 text-center text-muted text-sm">
        Select an engineer to see their knowledge graph
      </div>
    );
  }

  return (
    <div>
      {/* Toggle */}
      <div className="flex items-center gap-1 px-3 py-2 border-b border-border/50">
        <button
          className={`px-2.5 py-1 rounded text-xs transition-colors ${
            mode === 'trace'
              ? 'bg-accent text-white'
              : 'text-muted hover:text-foreground'
          }`}
          onClick={() => setMode('trace')}
        >
          Trace Path
        </button>
        <button
          className={`px-2.5 py-1 rounded text-xs transition-colors ${
            mode === 'graph'
              ? 'bg-accent text-white'
              : 'text-muted hover:text-foreground'
          }`}
          onClick={() => setMode('graph')}
        >
          Graph View
        </button>
        <span className="ml-auto text-[10px] text-muted">
          {data.nodes.length} nodes / {data.edges.length} edges
        </span>
      </div>

      {mode === 'trace' ? (
        <TracePathView data={data} engineerLogin={engineerLogin} />
      ) : (
        <InteractiveGraphView data={data} />
      )}
    </div>
  );
}
