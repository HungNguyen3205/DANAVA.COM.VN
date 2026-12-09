'use client';
import { BuilderGate } from '@/components/builder/app/BuilderGate';
import { Toaster } from '@/components/builder/app/ui';

/** Cổng đăng nhập đặt ở layout: chuyển giữa các màn hình không kiểm tra phiên lại, không chớp màn đăng nhập. */
export default function BuilderAppLayout({ children }: { children: React.ReactNode }) {
  return <BuilderGate>{children}<Toaster /></BuilderGate>;
}
