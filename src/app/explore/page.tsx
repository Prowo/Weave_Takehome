import ExploreDashboard from './ExploreDashboard';
import { getNormalizedData, getEngineers } from '@/lib/load-data';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Explore - Impact Dashboard',
  description: 'Explore contribution patterns through temporal heatmaps, folder activity, and knowledge graphs',
};

export default function ExplorePage() {
  const normalizedData = getNormalizedData();
  const engineers = getEngineers();

  return <ExploreDashboard normalizedData={normalizedData} dashboardEngineers={engineers} />;
}
