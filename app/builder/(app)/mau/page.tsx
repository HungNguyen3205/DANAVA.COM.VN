import type { Metadata } from 'next';
import { Shell } from '@/components/builder/app/Shell';
import { TemplatesScreen } from '@/components/builder/app/TemplatesScreen';

export const metadata: Metadata = { title: 'Kho mẫu' };
export default function Page() {
  return <Shell><TemplatesScreen /></Shell>;
}
