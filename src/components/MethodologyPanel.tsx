'use client';

import { DIMENSION_WEIGHTS, DIMENSIONS } from '@/scoring/aggregate';
import { DELIVERY_WEIGHTS } from '@/scoring/delivery';
import { REVIEW_WEIGHTS } from '@/scoring/review';
import { OWNERSHIP_WEIGHTS } from '@/scoring/ownership';
import { COLLABORATION_WEIGHTS } from '@/scoring/collaboration';
import { COMPLEXITY_WEIGHTS } from '@/scoring/complexity';
import type { DimensionName } from '@/types/scoring';

const subMetrics: Record<DimensionName, { weights: Record<string, number>; label: string }> = {
  delivery: { weights: DELIVERY_WEIGHTS as unknown as Record<string, number>, label: 'Delivery' },
  review: { weights: REVIEW_WEIGHTS as unknown as Record<string, number>, label: 'Review' },
  ownership: { weights: OWNERSHIP_WEIGHTS as unknown as Record<string, number>, label: 'Ownership' },
  collaboration: { weights: COLLABORATION_WEIGHTS as unknown as Record<string, number>, label: 'Collaboration' },
  complexity: { weights: COMPLEXITY_WEIGHTS as unknown as Record<string, number>, label: 'Complexity' },
};

function formatWeight(w: number): string {
  return `${Math.round(w * 100)}%`;
}

function humanize(key: string): string {
  return key.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase());
}

export default function MethodologyPanel() {
  return (
    <div className="space-y-8 text-sm leading-relaxed text-slate-300">
      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">Why Raw Counts Are Insufficient</h2>
        <p>
          Traditional engineering metrics like PR count, lines changed, or number of reviews are easily gamed and fail to capture actual impact. An engineer who submits 100 trivial PRs would outrank one who submits 10 architectural improvements under a raw-count model.
        </p>
        <p className="mt-2">
          This dashboard uses a multi-dimensional scoring approach that evaluates the <strong className="text-foreground">quality</strong>, not just the <strong className="text-foreground">quantity</strong>, of engineering contributions. Anti-gaming penalties further adjust scores to surface genuine impact.
        </p>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">The Five Dimensions</h2>
        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-medium text-accent mb-1">Delivery</h3>
            <p className="text-muted text-sm">
              Measures the quality and consistency of code contributions: PR size, merge success rate, time-to-merge, and revert rate. Rewards well-scoped, frequently merged PRs over large batch changes.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-medium text-accent mb-1">Review</h3>
            <p className="text-muted text-sm">
              Evaluates code review participation and quality: number of reviews, review thoroughness (length), cross-area coverage, and whether reviews are substantive. Reviews that only say &quot;LGTM&quot; receive lower scores.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-medium text-accent mb-1">Ownership</h3>
            <p className="text-muted text-sm">
              Assesses domain ownership and stewardship: CODEOWNERS participation, consistency of contributions to specific areas, and breadth of ownership. Engineers who maintain and improve their areas score higher.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-medium text-accent mb-1">Collaboration</h3>
            <p className="text-muted text-sm">
              Measures how engineers enable others: mentoring through review, unblocking work, participating in design discussions, and cross-team interactions. High collaboration means the engineer amplifies the team&apos;s output.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <h3 className="font-medium text-accent mb-1">Complexity</h3>
            <p className="text-muted text-sm">
              Evaluates the difficulty of work undertaken: architectural changes, algorithmic complexity, migration work, and the ratio of complex to simple changes. Boilerplate or repetitive changes score lower.
            </p>
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">Scoring Weights &amp; Formulas</h2>
        <p className="mb-4">
          Each engineer&apos;s impact score is a <strong className="text-foreground">weighted sum of five dimension scores</strong>, multiplied by a confidence multiplier:
        </p>
        <div className="rounded-lg border border-accent/30 bg-accent/5 p-4 mb-4 font-mono text-xs text-slate-300">
          <div className="mb-1 text-accent">Composite Formula:</div>
          <div className="ml-2">
            rawScore = {DIMENSIONS.map(d => `${formatWeight(DIMENSION_WEIGHTS[d])} x ${d}`).join(' + ')}
          </div>
          <div className="ml-2 mt-1">
            displayScore = rawScore x confidenceMultiplier
          </div>
        </div>

        <h3 className="font-medium text-foreground mb-2">Dimension Weights</h3>
        <div className="rounded-lg border border-border overflow-hidden mb-4">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-card border-b border-border">
                <th className="px-4 py-2 text-left text-xs font-medium text-muted uppercase">Dimension</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted uppercase">Weight</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-muted uppercase">Role</th>
              </tr>
            </thead>
            <tbody>
              {DIMENSIONS.map((dim) => (
                <tr key={dim} className="border-b border-border/50 last:border-b-0">
                  <td className="px-4 py-2 capitalize font-medium text-foreground">{dim}</td>
                  <td className="px-4 py-2 font-mono text-accent">{formatWeight(DIMENSION_WEIGHTS[dim])}</td>
                  <td className="px-4 py-2 text-muted">
                    {dim === 'delivery' && 'Primary driver — code output quality'}
                    {dim === 'review' && 'Peer engagement quality'}
                    {dim === 'ownership' && 'Domain stewardship breadth'}
                    {dim === 'collaboration' && 'Team amplification'}
                    {dim === 'complexity' && 'Technical difficulty of work'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <h3 className="font-medium text-foreground mb-2">Sub-Metric Breakdown</h3>
        <div className="space-y-3">
          {DIMENSIONS.map((dim) => {
            const meta = subMetrics[dim];
            return (
              <div key={dim} className="rounded-lg border border-border bg-card p-3">
                <div className="font-medium text-accent mb-2 capitalize">{meta.label}</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1">
                  {Object.entries(meta.weights).map(([key, weight]) => (
                    <div key={key} className="flex items-center gap-2 text-xs">
                      <span className="text-muted">{humanize(key)}</span>
                      <span className="font-mono text-foreground">{formatWeight(weight)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">Anti-Gaming Measures</h2>
        <p>
          The scoring system applies penalties for patterns that inflate raw metrics without adding value:
        </p>
        <ul className="mt-2 space-y-2 list-none">
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-negative shrink-0" />
            <span><strong className="text-foreground">Automation penalty:</strong> Flags PRs that appear auto-generated (e.g., mass refactoring from IDE tools, dependabot-like updates)</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-negative shrink-0" />
            <span><strong className="text-foreground">Tiny-change penalty:</strong> Penalizes extremely small PRs that are likely batch-split to inflate PR count</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-negative shrink-0" />
            <span><strong className="text-foreground">Generic review penalty:</strong> Identifies reviews that are too short or generic (e.g., &quot;looks good&quot;, &quot;+1&quot;) that do not provide meaningful feedback</span>
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">Confidence Scores</h2>
        <p>
          Each dimension score includes a confidence level indicating how reliable the score is:
        </p>
        <ul className="mt-2 space-y-2 list-none">
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span><strong className="text-emerald-400">High confidence (multiplier 1.0x):</strong> Overall confidence &gt; 0.7 — sufficient data points across multiple areas</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-yellow-400 shrink-0" />
            <span><strong className="text-yellow-400">Medium confidence (multiplier 0.9x):</strong> Overall confidence 0.4–0.7 — moderate data; scores may shift</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-red-400 shrink-0" />
            <span><strong className="text-red-400">Low confidence (multiplier 0.75x):</strong> Overall confidence &lt; 0.4 — very limited data; treat as preliminary</span>
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">What the Score Captures</h2>
        <ul className="space-y-1.5 list-none">
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
            Code contribution quality and consistency
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
            Review thoroughness and helpfulness
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
            Domain ownership and maintenance
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
            Team amplification and mentoring
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-positive shrink-0" />
            Technical complexity of work
          </li>
        </ul>
      </section>

      <section>
        <h2 className="text-lg font-semibold text-foreground mb-3">Limitations</h2>
        <ul className="space-y-1.5 list-none text-muted">
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Does not capture non-code contributions (meetings, planning, support)
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Cannot measure work done in other repositories or organizations
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Engineers in different roles (e.g., support, DX) may have inherently different contribution patterns
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Short measurement periods may not reflect sustained performance
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Anti-gaming heuristics may occasionally flag legitimate patterns
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-warning shrink-0" />
            Composite scores should be used as a starting point for conversation, not as a definitive ranking
          </li>
        </ul>
      </section>
    </div>
  );
}
