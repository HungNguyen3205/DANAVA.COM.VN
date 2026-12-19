import { notFound } from 'next/navigation';
import { ArticleView } from '@/components/site/ArticleView';
import { canPreview } from '@/lib/auth';
import { getWorkingContent } from '@/lib/database';
import { siteView } from '@/lib/content';
import { POST_ID, postState } from '@/lib/posts-db';

/** Xem trước bài đang soạn (bản tự lưu nếu có) bằng đúng template công khai. Khách hoặc tài khoản không có quyền nội dung → 404. */
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Xem trước bài viết', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const id = (await searchParams).id;
  if (typeof id !== 'string' || !POST_ID.test(id) || !(await canPreview())) notFound();
  const s = await postState(id);
  const post = s.work?.post || s.post;
  if (!post) notFound();
  return <ArticleView post={post} data={siteView((await getWorkingContent()).data)} preview />;
}
