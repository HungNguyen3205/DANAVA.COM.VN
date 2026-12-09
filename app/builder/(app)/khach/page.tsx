import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Shell } from '@/components/builder/app/Shell';
import { LeadsScreen } from '@/components/builder/app/LeadsScreen';

export const metadata: Metadata = { title: 'Khách liên hệ' };
export default function Page() {
  return <Shell><Suspense><LeadsScreen /></Suspense></Shell>;
}
