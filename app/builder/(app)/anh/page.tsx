import type { Metadata } from 'next';
import { Shell } from '@/components/builder/app/Shell';
import { MediaScreen } from '@/components/builder/app/MediaScreen';

export const metadata: Metadata = { title: 'Thư viện ảnh' };
export default function Page() {
  return <Shell><MediaScreen /></Shell>;
}
