import { dashboardData } from '@/lib/load-data';
import CompareClient from './CompareClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Compare - Impact Dashboard',
  description: 'Compare two engineers side by side across all impact dimensions',
};

export default function ComparePage() {
  return <CompareClient engineers={dashboardData.engineers} />;
}
