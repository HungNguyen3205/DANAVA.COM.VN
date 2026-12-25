import { notFound } from 'next/navigation';
import { ArticleView, type ArticleStats } from '@/components/site/ArticleView';
import { WebinarBlogCta } from '@/components/site/webinar/WebinarHome';
import { JsonLd, postCover } from '@/components/site/blocks';
import { getSiteContent } from '@/lib/database';
import { canPreview } from '@/lib/auth';
import { seo, siteURL, ORG_ID, BRAND, breadcrumbLD, notFoundMeta, absoluteURL, plainExcerpt } from '@/lib/seo';
import { plainBody } from '@/lib/article';
import { authorOf, topicHasPage, topicHref, topicOf } from '@/lib/site-queries';
import { blogViews, reactionCounts } from '@/lib/post-reactions-db';
import { publicComments } from '@/lib/blog-comments-db';
import { publicCount } from '@/lib/blog-comments';

/** Lượt xem + cảm xúc + bình luận đã duyệt của bài (lỗi database → null, giao diện ẩn mục đó thay vì hiện số giả). */
async function statsOf(post: { id: string; slug: string }): Promise<ArticleStats> {
  const [views, reactions, comments] = await Promise.all([blogViews(post.slug), reactionCounts(post.id).catch(() => null), publicComments(post.id).catch(() => null)]);
  return { views, reactions, comments, commentCount: comments ? publicCount(comments) : null };
}

type Params = { params: Promise<{ slug: string }> };

/** Bài nháp: 404 với khách; quản trị viên đã đăng nhập xem trước (noindex). */
async function load(slug: string) {
  const { data } = await getSiteContent();
  const post = data.posts.find(p => p.slug === slug);
  if (!post) return null;
  if (post.published) return { post, data, preview: false };
  return (await canPreview()) ? { post, data, preview: true } : null;
}

export async function generateMetadata({ params }: Params) {
  const { slug } = await params;
  const r = await load(slug);
  if (!r) return notFoundMeta;
  const p = r.post;
  const meta = seo(
    p.seoTitle || p.title,
    p.seoDescription || p.excerpt || plainExcerpt(plainBody(p), 160),
    `/blogs/${p.slug}/`,
    postCover(p) || undefined,
    {
      type: 'article',
      publishedTime: p.date || undefined,
      modifiedTime: p.updated || undefined,
      noindex: r.preview || !!p.noindex
    }
  );
  // Bài đăng lại từ nơi khác: canonical trỏ về bản gốc (không kèm hreflang của bản này)
  return p.canonical ? { ...meta, alternates: { canonical: p.canonical } } : meta;
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const r = await load(slug);
  if (!r) notFound();
  const { post: p, data } = r;
  const stats = r.preview ? undefined : await statsOf(p);
  const url = `${siteURL}/blogs/${p.slug}/`;
  const author = authorOf(data, p);
  const topic = topicOf(data, p);
  const cover = postCover(p);
  const crumbs = [
    { label: 'Trang chủ', href: '/' },
    { label: 'Blogs', href: '/blogs/' },
    ...(topic && topicHasPage(data, topic) ? [{ label: topic.name, href: topicHref(topic) }] : []),
    { label: p.title, href: `/blogs/${p.slug}/` }
  ];
  return (
    <>
      {!r.preview && (
        <>
          <JsonLd value={{
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: p.title.slice(0, 110),
            description: p.seoDescription || p.excerpt || plainExcerpt(plainBody(p), 160),
            mainEntityOfPage: url,
            url,
            ...(p.date ? { datePublished: p.date } : {}),
            ...(p.updated || p.date ? { dateModified: p.updated || p.date } : {}),
            ...(cover ? { image: absoluteURL(cover) } : {}),
            ...(topic ? { articleSection: topic.name } : {}),
            inLanguage: 'vi',
            // Tác giả cá nhân chỉ khi đã gắn hồ sơ nhân sự thật; còn lại là tổ chức.
            author: author
              ? { '@type': 'Person', name: author.name, jobTitle: author.role, url: `${siteURL}/doi-ngu/${author.id}/` }
              : { '@type': 'Organization', '@id': ORG_ID, name: BRAND },
            publisher: { '@id': ORG_ID }
          }} />
          <JsonLd value={breadcrumbLD(crumbs)} />
        </>
      )}
      <ArticleView post={p} data={data} preview={r.preview} after={<WebinarBlogCta />} stats={stats} />
    </>
  );
}
