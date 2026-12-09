import type { Metadata } from 'next';
import { Editor } from '@/components/builder/editor/Editor';

export const metadata: Metadata = { title: 'Trình chỉnh sửa' };
type P = { params: Promise<{ id: string }> };

/** Trình chỉnh sửa toàn màn hình (không có menu chính). Quyền được kiểm tra ở API khi tải website. */
export default async function Page({ params }: P) {
  const { id } = await params;
  return <Editor key={id} siteId={id} />;
}
