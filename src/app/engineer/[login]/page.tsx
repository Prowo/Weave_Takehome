import { notFound } from 'next/navigation';
import { getEngineerByLogin, getEngineerLogins, dashboardData } from '@/lib/load-data';
import EngineerDetailView from './EngineerDetailView';
import type { Metadata } from 'next';

interface PageProps {
  params: Promise<{ login: string }>;
}

export function generateStaticParams() {
  const logins = getEngineerLogins();
  return logins.map((login) => ({ login }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { login } = await params;
  const engineer = getEngineerByLogin(login);
  return {
    title: engineer ? `${engineer.login} - Impact Dashboard` : 'Engineer Not Found',
    description: engineer?.summary ?? 'Engineer detail view',
  };
}

export default async function EngineerPage({ params }: PageProps) {
  const { login } = await params;
  const engineer = getEngineerByLogin(login);

  if (!engineer) {
    notFound();
  }

  return <EngineerDetailView engineer={engineer} repoName={dashboardData.metadata.repoName} />;
}
