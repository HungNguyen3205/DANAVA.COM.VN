import type { Metadata } from 'next';
import { Shell } from '@/components/builder/app/Shell';
import { SettingsScreen } from '@/components/builder/app/SettingsScreen';

export const metadata: Metadata = { title: 'Cài đặt' };
export default function Page() {
  return <Shell><SettingsScreen /></Shell>;
}
