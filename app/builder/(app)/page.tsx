import { Suspense } from 'react';
import { Shell } from '@/components/builder/app/Shell';
import { WebsitesScreen } from '@/components/builder/app/WebsitesScreen';

export default function Page() {
  return <Shell><Suspense><WebsitesScreen /></Suspense></Shell>;
}
