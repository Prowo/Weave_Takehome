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
            <span><strong className="text-emerald-400">High confidence:</strong> Sufficient data points across multiple areas to trust the score</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-yellow-400 shrink-0" />
            <span><strong className="text-yellow-400">Medium confidence:</strong> Moderate data; scores may shift with additional contributions</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-red-400 shrink-0" />
            <span><strong className="text-red-400">Low confidence:</strong> Very limited data; treat scores as preliminary and do not compare against high-confidence engineers</span>
          </li>
        </ul>
        <p className="mt-2">
          Confidence is calculated based on the volume of data (PRs, reviews, areas touched), the recency of activity, and the breadth of contribution areas.
        </p>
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
