import { dashboardData } from '@/lib/load-data';
import { formatDate } from '@/lib/format';
import RankingTable from '@/components/RankingTable';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Rankings - Impact Dashboard',
  description: 'Engineer impact rankings based on multi-dimensional scoring',
};

export default function RankingsPage() {
  const { engineers, metadata } = dashboardData;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Engineer Impact Rankings</h1>
        <p className="mt-1 text-sm text-muted">
          {metadata.repoName && (
            <>
              {metadata.repoName} &middot;{' '}
            </>
          )}
          {metadata.dateRange.from && (
            <>
              {formatDate(metadata.dateRange.from)} to {formatDate(metadata.dateRange.to)}
            </>
          )}
          {metadata.totalPRs > 0 && (
            <> &middot; {metadata.totalPRs} PRs analyzed</>
          )}
        </p>
      </div>

      {engineers.length > 0 ? (
        <RankingTable engineers={engineers} />
      ) : (
        <div className="rounded-lg border border-border bg-card p-12 text-center">
          <p className="text-muted">No engineer data available. Run the data pipeline to generate engineers.json.</p>
        </div>
      )}
    </div>
  );
}
