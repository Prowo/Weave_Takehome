# GitHub Engineer Impact Dashboard

A dashboard for measuring and visualizing engineering impact for the [PostHog/posthog](https://github.com/PostHog/posthog) repository. Built with Next.js, TypeScript, and Recharts.

## Quick Start

```bash
# Install dependencies
npm install

# Development server
npm run dev

# Production build (static export)
npm run build
```

## Data Pipeline

The dashboard ingests GitHub data through a multi-step pipeline. You need `gh` CLI authenticated with repo access.

```bash
# Run the full pipeline (fetch + normalize + detect bots + score)
npx tsx src/scripts/run-pipeline.ts
```

Pipeline stages:
1. **Fetch** -- Pull PRs, reviews, comments, and issues from GitHub API (`fetch-prs.ts`, `fetch-pr-details.ts`, `fetch-issues.ts`)
2. **Normalize** -- Transform raw GitHub data into a unified schema with conventional commit parsing and size classification (`normalize.ts`)
3. **Bot Detection** -- Identify and exclude bot accounts using login patterns, PR title patterns, and behavioral heuristics (`detect-bots.ts`)
4. **Scoring** -- Score each engineer across five dimensions, apply anti-gaming penalties, and rank (`aggregate.ts`)

## Scoring Methodology

Engineers are scored across five dimensions, each producing a 0-100 score:

| Dimension | Weight | What it measures |
|-----------|--------|-----------------|
| **Delivery** | 30% | Merged PRs, recency weighting, size distribution, merge rate |
| **Review** | 20% | Review volume, substantiveness (word count), state diversity, cross-author reviews |
| **Ownership** | 15% | Directory breadth and depth, conventional commit scope coverage, file type diversity |
| **Collaboration** | 15% | Comments on others' PRs, review reciprocity, unique collaborators |
| **Complexity** | 20% | Files/lines changed (log scale), core logic touches, multi-domain PRs, conventional commit types |

Composite score is a weighted sum of dimension scores, adjusted by a confidence multiplier.

## Key Design Decisions

### Why not raw counts?
Raw PR counts, line counts, or review counts reward volume over impact. A 2,000-line refactoring is not worth 100x a 20-line bug fix. The scoring uses log-scale normalization, recency weighting, and size-aware contributions to measure genuine impact.

### Anti-gaming
Metrics can be gamed by splitting work into many tiny PRs, rubber-stamping reviews, or letting automation inflate commit counts. The anti-gaming module detects three patterns:
- **Automation** -- Bot-authored PRs, dependency bumps, auto-formatting (50% penalty weight)
- **Tiny changes** -- PRs with <=10 lines and <=2 files (30% penalty weight)
- **Generic reviews** -- APPROVED reviews with <5 words (20% penalty weight)

Penalties are combined and capped at 80% to never fully zero out a score.

### Confidence scoring
Scores for engineers with limited data are less reliable. Confidence (0-1) is calculated per dimension based on sample size and data completeness. Low confidence triggers caveats in the explanation output and reduces the displayed score via a multiplier.

## Testing

```bash
# Run all tests
npx jest

# Run a specific test file
npx jest __tests__/scoring/delivery.test.ts
```

Tests cover delivery scoring, review scoring, anti-gaming penalties, confidence calculation, bot detection, conventional commit parsing, and end-to-end validation.
