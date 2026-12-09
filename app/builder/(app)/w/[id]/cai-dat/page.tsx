import type { Metadata } from 'next';
import { Shell } from '@/components/builder/app/Shell';
import { SiteSettingsScreen } from '@/components/builder/app/SiteSettingsScreen';

export const metadata: Metadata = { title: 'Cài đặt website' };
type P = { params: Promise<{ id: string }> };

export default async function Page({ params }: P) {
  const { id } = await params;
  return <Shell><SiteSettingsScreen key={id} siteId={id} /></Shell>;
}
