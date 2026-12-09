import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Shell } from '@/components/builder/app/Shell';
import { CreateWizard } from '@/components/builder/app/CreateWizard';

export const metadata: Metadata = { title: 'Tạo website mới' };
export default function Page() {
  return <Shell><Suspense><CreateWizard /></Suspense></Shell>;
}
