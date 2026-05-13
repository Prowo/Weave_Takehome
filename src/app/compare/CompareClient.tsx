'use client';

import { useState } from 'react';
import type { DashboardEngineer } from '@/types/dashboard';
import ComparisonGrid from '@/components/ComparisonGrid';

interface CompareClientProps {
  engineers: DashboardEngineer[];
}

export default function CompareClient({ engineers }: CompareClientProps) {
  const [selectedA, setSelectedA] = useState<string>(engineers[0]?.login ?? '');
  const [selectedB, setSelectedB] = useState<string>(engineers.length > 1 ? engineers[1].login : '');

  const engineerA = engineers.find((e) => e.login === selectedA);
  const engineerB = engineers.find((e) => e.login === selectedB);

  if (engineers.length < 2) {
    return (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-foreground mb-4">Compare Engineers</h1>
        <p className="text-muted">Need at least 2 engineers in the dataset to use comparison.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Compare Engineers</h1>
        <p className="mt-1 text-sm text-muted">Side-by-side comparison of two engineers across all dimensions</p>
      </div>

      {/* Selectors */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        <div>
          <label htmlFor="engineer-a" className="block text-sm font-medium text-muted mb-1.5">
            Engineer A
          </label>
          <select
            id="engineer-a"
            value={selectedA}
            onChange={(e) => setSelectedA(e.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {engineers.map((e) => (
              <option key={e.login} value={e.login}>
                {e.login} ({e.compositeScore.toFixed(1)})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="engineer-b" className="block text-sm font-medium text-muted mb-1.5">
            Engineer B
          </label>
          <select
            id="engineer-b"
            value={selectedB}
            onChange={(e) => setSelectedB(e.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
          >
            {engineers.map((e) => (
              <option key={e.login} value={e.login}>
                {e.login} ({e.compositeScore.toFixed(1)})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Comparison */}
      {engineerA && engineerB && engineerA.login !== engineerB.login && (
        <ComparisonGrid engineerA={engineerA} engineerB={engineerB} />
      )}

      {engineerA && engineerB && engineerA.login === engineerB.login && (
        <div className="rounded-lg border border-border bg-card p-8 text-center text-muted">
          Select two different engineers to compare.
        </div>
      )}
    </div>
  );
}
