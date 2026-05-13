import MethodologyPanel from '@/components/MethodologyPanel';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Methodology - Impact Dashboard',
  description: 'How the Impact Dashboard scores and evaluates engineering contributions',
};

export default function MethodologyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-foreground">Methodology</h1>
        <p className="mt-1 text-sm text-muted">
          How we measure engineering impact and why
        </p>
      </div>
      <MethodologyPanel />
    </div>
  );
}
