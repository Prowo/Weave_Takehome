import type { EngineerData, NormalizedPR } from '@/types/normalized';
import type { NormalizedData } from '@/lib/load-data';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type GraphNodeType = 'engineer' | 'pr' | 'folder' | 'label' | 'reviewer';

export interface GraphNode {
  id: string;
  type: GraphNodeType;
  label: string;
  [key: string]: unknown; // extra data like url, score, etc.
}

export interface GraphEdge {
  source: string;
  target: string;
  type: 'authored' | 'touched' | 'has_label' | 'reviewed' | 'reviewed_by';
}

export interface GraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface FolderActivity {
  prCount: number;
  contributors: Set<string>;
  additions: number;
  deletions: number;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Return the ISO week string (e.g. "2026-W09") for a date. */
function toWeekKey(dateStr: string): string {
  const d = new Date(dateStr);
  // Get the Monday of this week (ISO week starts Monday)
  const day = d.getUTCDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + mondayOffset));
  // Days from Jan 1 to this Monday
  const jan1 = Date.UTC(monday.getUTCFullYear(), 0, 1);
  const diff = (monday.getTime() - jan1) / 86400000;
  const weekNum = Math.floor(diff / 7) + 1;
  return `${monday.getUTCFullYear()}-W${String(weekNum).padStart(2, '0')}`;
}

/** Sort week keys chronologically. */
function sortWeekKeys(weeks: string[]): string[] {
  return [...weeks].sort();
}

/** Weighted activity score for a single PR. */
function prWeight(pr: NormalizedPR): number {
  return (
    pr.linesChanged +
    pr.reviews.length * 5 +
    pr.labels.length * 2 +
    (pr.conventionalType ? 3 : 0)
  );
}

// ---------------------------------------------------------------------------
// buildEngineerGraph
// ---------------------------------------------------------------------------

export function buildEngineerGraph(
  normalizedData: NormalizedData,
  login: string,
  limit = 20,
): GraphData {
  const { prs, engineers } = normalizedData;
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const nodeIds = new Set<string>();

  const addNode = (node: GraphNode) => {
    if (!nodeIds.has(node.id)) {
      nodeIds.add(node.id);
      nodes.push(node);
    }
  };

  // Engineer node
  addNode({ id: `engineer:${login}`, type: 'engineer', label: login });

  // Top N PRs authored by this engineer, sorted by linesChanged descending
  const authored = prs
    .filter((pr) => pr.author === login)
    .sort((a, b) => b.linesChanged - a.linesChanged)
    .slice(0, limit);

  for (const pr of authored) {
    const prId = `pr:${pr.number}`;
    addNode({ id: prId, type: 'pr', label: `#${pr.number}`, url: pr.url, title: pr.title });
    edges.push({ source: `engineer:${login}`, target: prId, type: 'authored' });

    // Folders touched by this PR (deduplicate)
    const seenFolders = new Set<string>();
    for (const file of pr.files) {
      if (seenFolders.has(file.directory)) continue;
      seenFolders.add(file.directory);
      const folderId = `folder:${file.directory}`;
      addNode({ id: folderId, type: 'folder', label: file.directory });
      edges.push({ source: prId, target: folderId, type: 'touched' });
    }

    // Labels (deduplicate)
    const seenLabels = new Set<string>();
    for (const label of pr.labels) {
      if (seenLabels.has(label)) continue;
      seenLabels.add(label);
      const labelId = `label:${label}`;
      addNode({ id: labelId, type: 'label', label });
      edges.push({ source: prId, target: labelId, type: 'has_label' });
    }

    // Reviewers / collaborators
    for (const review of pr.reviews) {
      if (review.author === login) continue;
      const reviewerId = `reviewer:${review.author}`;
      addNode({ id: reviewerId, type: 'reviewer', label: review.author });
      edges.push({ source: prId, target: reviewerId, type: 'reviewed_by' });
    }
  }

  return { nodes, edges };
}

// ---------------------------------------------------------------------------
// buildFolderActivity
// ---------------------------------------------------------------------------

export function buildFolderActivity(
  normalizedData: NormalizedData,
): Map<string, FolderActivity> {
  const { prs } = normalizedData;
  const folderMap = new Map<string, FolderActivity>();

  for (const pr of prs) {
    const seen = new Set<string>();
    for (const file of pr.files) {
      const dir = file.directory;
      if (!dir) continue;

      if (!folderMap.has(dir)) {
        folderMap.set(dir, { prCount: 0, contributors: new Set<string>(), additions: 0, deletions: 0 });
      }

      const entry = folderMap.get(dir)!;
      if (!seen.has(dir)) {
        entry.prCount += 1;
        seen.add(dir);
      }
      entry.contributors.add(pr.author);
      entry.additions += file.additions;
      entry.deletions += file.deletions;
    }
  }

  return folderMap;
}

// ---------------------------------------------------------------------------
// buildTemporalData
// ---------------------------------------------------------------------------

export interface TemporalData {
  weeks: string[];
  engineers: Map<string, Map<string, number>>;
}

export function buildTemporalData(normalizedData: NormalizedData): TemporalData {
  const { prs } = normalizedData;
  const weekSet = new Set<string>();
  const engineers = new Map<string, Map<string, number>>();

  for (const pr of prs) {
    const dateStr = pr.mergedAt ?? pr.createdAt;
    if (!dateStr) continue;

    const week = toWeekKey(dateStr);
    weekSet.add(week);

    const author = pr.author;
    if (!engineers.has(author)) {
      engineers.set(author, new Map<string, number>());
    }
    const authorMap = engineers.get(author)!;
    authorMap.set(week, (authorMap.get(week) ?? 0) + prWeight(pr));
  }

  const weeks = sortWeekKeys([...weekSet]);

  return { weeks, engineers };
}
