import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { PageView } from '@/components/builder/site/BwSite';
import { session } from '@/lib/auth';
import { draftFor } from '@/lib/builder/store';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Xem trước website', robots: { index: false, follow: false } };
type P = { params: Promise<{ id: string; path?: string[] }> };

/**
 * Bản xem trước BẢN NHÁP: chỉ người đăng nhập có quyền trên website mới xem được (kiểm tra ở máy chủ).
 * Dùng đúng bộ vẽ của bản công khai; form không gửi được ở đây.
 */
export default async function Preview({ params }: P) {
  const { id, path = [] } = await params;
  const s = await session();
  if (!s) {
    return (
      <div className="bwp-gate">
        <p>Bản xem trước chỉ dành cho người có quyền trên website.</p>
        <Link href="/builder/">Đăng nhập DANAVA Web Builder</Link>
      </div>
    );
  }
  const found = await draftFor({ id: s.user.id, name: s.user.name, role: s.user.role }, id).catch(() => null);
  if (!found || path.length > 1) notFound();
  const page = found.doc.pages.find(p => p.path === (path[0] || ''));
  if (!page) notFound();
  return (
    <>
      <div className="bwp-bar" role="note">
        <span><b>Bản xem trước</b> · {found.meta.name} — bản nháp chưa xuất bản, chỉ người trong nhóm xem được.</span>
        <Link href={`/builder/w/${id}/`}>Quay lại chỉnh sửa</Link>
      </div>
      <PageView ctx={{ doc: found.doc, page, base: `/builder/xem-truoc/${id}`, mode: 'preview', slug: found.meta.slug }} />
    </>
  );
}
