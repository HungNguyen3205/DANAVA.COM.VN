/**
 * Cột bên trang bài viết (/blogs/[slug]/): ô quảng cáo, tìm bài, chuyên mục, bài viết mới.
 * Cấu hình ở Quản trị → Bài viết → Bố cục trang Blogs (lib/blog-layout.ts → sidebar).
 * Dùng chung cho trang thật và bản xem trước trong quản trị (không dùng API chỉ có ở máy chủ).
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { Post, SiteData } from '@/lib/content';
import { ARCHIVE_TOPIC } from '@/lib/content-defaults';
import type { BlogAd, BlogSidebar } from '@/lib/blog-layout';
import { searchTopics } from '@/lib/blog-search';
import { knowledgePosts, postHref, topicHasPage, topicHref } from '@/lib/site-queries';
import { sentenceCase } from '@/lib/sentence-case';
import { postCover } from './blocks';
import { formatDate } from './catalog';
import { ct } from './cms';

type Data = SiteData;

/** Quảng cáo của quản trị viên. Liên kết ra ngoài mở tab mới, gắn rel="sponsored". */
export function BlogAdBox({ ad, sticky = false }: { ad: BlogAd; sticky?: boolean }) {
  const external = ad.href.startsWith('https://');
  const linkProps = external ? { target: '_blank', rel: 'sponsored noopener' } : {};
  const cls = `bl-ad${sticky ? ' bl-ad--sticky' : ''}`;
  if (ad.image) {
    const img = <img src={ad.image} alt={ad.title || 'Quảng cáo'} loading="lazy" decoding="async" />;
    return <div className={`${cls} bl-ad--image`}>{external ? <a href={ad.href} {...linkProps}>{img}</a> : <Link href={ad.href}>{img}</Link>}</div>;
  }
  const btn = <><span>{ad.button}</span> <ArrowRight aria-hidden="true" /></>;
  return (
    <div className={`${cls} bl-ad--${ad.tone}`}>
      {ad.title && <p className="bl-ad__title">{ad.title}</p>}
      {ad.text && <p className="bl-ad__text">{ad.text}</p>}
      {external ? <a className="bl-ad__btn" href={ad.href} {...linkProps}>{btn}</a> : <Link className="bl-ad__btn" href={ad.href}>{btn}</Link>}
    </div>
  );
}

/** Ô "Nhận tư vấn" khi chưa thêm quảng cáo: chữ sửa/dịch được như mọi chữ cố định khác. */
function DefaultAd({ data, href }: { data: Data; href: string }) {
  const title = ct(data, 'article.ad.title', 'Cần tư vấn giải pháp cho doanh nghiệp?', 'Tiêu đề ô tư vấn (cột bên bài viết)');
  const text = ct(data, 'article.ad.text', 'Chuyên gia DANAVA lắng nghe hiện trạng và đề xuất cách làm phù hợp với quy mô của bạn.', 'Mô tả ô tư vấn', { multiline: true });
  const button = ct(data, 'article.ad.button', 'Nhận tư vấn', 'Chữ nút ô tư vấn');
  return (
    <div className="bl-ad bl-ad--navy">
      <p className="bl-ad__title" {...title.a}>{title.v}</p>
      <p className="bl-ad__text" {...text.a}>{text.v}</p>
      <Link className="bl-ad__btn" href={href}><span {...button.a}>{button.v}</span> <ArrowRight aria-hidden="true" /></Link>
    </div>
  );
}

export function BlogRailSearch({ data }: { data: Data }) {
  const hint = ct(data, 'article.rail.search', 'Tìm bài viết…', 'Gợi ý ô tìm bài (cột bên bài viết)');
  const go = ct(data, 'article.rail.search-go', 'Tìm', 'Nhãn nút tìm (đọc màn hình)');
  return (
    <form className="bl-rail__box bl-rail__search" action="/blogs/" method="get" role="search">
      <input type="search" name="q" maxLength={100} placeholder={hint.v} aria-label={hint.v} />
      <button type="submit" aria-label={go.v}><Search aria-hidden="true" /></button>
    </form>
  );
}

export function BlogRailTopics({ data }: { data: Data }) {
  const topics = searchTopics(data).filter(t => t.id !== ARCHIVE_TOPIC);
  const title = ct(data, 'article.rail.topics', 'Chuyên mục', 'Tiêu đề khối chuyên mục (cột bên bài viết)');
  if (!topics.length) return null;
  return (
    <nav className="bl-rail__box" aria-label={title.v}>
      <p className="bl-rail__title" {...title.a}>{title.v}</p>
      <ul className="bl-rail__chips">
        {topics.map(t => <li key={t.id}><Link href={topicHasPage(data, t) ? topicHref(t) : `/blogs/?chu-de=${encodeURIComponent(t.slug)}`}>{t.name}</Link></li>)}
      </ul>
    </nav>
  );
}

export function BlogRailLatest({ data, exclude }: { data: Data; exclude?: string }) {
  const posts = knowledgePosts(data).filter(p => p.id !== exclude).slice(0, 4);
  const title = ct(data, 'article.rail.latest', 'Bài viết mới', 'Tiêu đề khối bài mới (cột bên bài viết)');
  if (!posts.length) return null;
  return (
    <section className="bl-rail__box" aria-label={title.v}>
      <p className="bl-rail__title" {...title.a}>{title.v}</p>
      <ul className="bl-rail__latest">
        {posts.map((p: Post) => {
          const img = postCover(p);
          return (
            <li key={p.id}>
              <Link href={postHref(p)}>
                {img ? <img src={img} alt="" loading="lazy" decoding="async" width={84} height={60} /> : <span className="bl-rail__noimg" aria-hidden="true" />}
                <span><strong>{p.title}</strong>{p.date && <small>{formatDate(p.date)}</small>}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** "Bài viết nổi bật": 5 bài mới nhất (trừ bài đang đọc), ảnh + tiêu đề. */
export function BlogRailFeatured({ data, exclude }: { data: Data; exclude?: string }) {
  const posts = knowledgePosts(data).filter(p => p.id !== exclude).slice(0, 5);
  const title = ct(data, 'article.rail.featured', 'Bài viết nổi bật', 'Tiêu đề khối bài viết nổi bật (cột bên bài viết)');
  if (!posts.length) return null;
  return (
    <section className="bl-rail__box" aria-label={title.v}>
      <p className="bl-rail__title" {...title.a}>{title.v}</p>
      <ul className="bl-rail__feat">
        {posts.map((p: Post) => {
          const img = postCover(p);
          return (
            <li key={p.id}>
              <Link href={postHref(p)}>
                {img ? <img src={img} alt="" loading="lazy" decoding="async" width={84} height={60} /> : <span className="bl-rail__noimg" aria-hidden="true" />}
                <strong>{sentenceCase(p.title)}</strong>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Phần đầu cột: quảng cáo 1, (afterAd: vd. mục lục bài viết), tìm bài, chuyên mục, bài mới. */
export function BlogRailTop({ data, sidebar, postId, contactHref, afterAd, featured = false }: { data: Data; sidebar: BlogSidebar; postId?: string; contactHref: string; afterAd?: ReactNode; featured?: boolean }) {
  return (
    <div className="bl-rail__top">
      {sidebar.ads[0] ? <BlogAdBox ad={sidebar.ads[0]} /> : <DefaultAd data={data} href={contactHref} />}
      {afterAd}
      {sidebar.search && <BlogRailSearch data={data} />}
      {featured && <BlogRailFeatured data={data} exclude={postId} />}
      {sidebar.topics && <BlogRailTopics data={data} />}
      {sidebar.latest && !featured && <BlogRailLatest data={data} exclude={postId} />}
    </div>
  );
}

/** Trên điện thoại: hiện sau nội dung bài (quảng cáo 1, tìm bài, bài nổi bật, chuyên mục). */
export function BlogRailInline({ data, sidebar, contactHref, postId }: { data: Data; sidebar: BlogSidebar; contactHref: string; postId?: string }) {
  return (
    <div className="bl-rail bl-rail--inline">
      {sidebar.ads[0] ? <BlogAdBox ad={sidebar.ads[0]} /> : <DefaultAd data={data} href={contactHref} />}
      {sidebar.search && <BlogRailSearch data={data} />}
      <BlogRailFeatured data={data} exclude={postId} />
      {sidebar.topics && <BlogRailTopics data={data} />}
    </div>
  );
}
