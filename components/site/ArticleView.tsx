/**
 * /blogs/[slug]/ — trang bài viết (server component: toàn văn, mục lục và JSON-LD có trong HTML phản hồi).
 * Mục lục tự sinh từ tiêu đề; mỗi tiêu đề có id ổn định theo nội dung để liên kết neo hoạt động.
 */
import Link from 'next/link';
import { ArrowLeft, CalendarDays, Clock, ChevronDown, Eye, ListOrdered } from 'lucide-react';
import { POST_SOURCE_URL, type Post, type SiteData } from '@/lib/content';
import type { ReactNode } from 'react';
import { authorOf, relatedPosts, servicesForPost, topicHasPage, topicHref, topicOf } from '@/lib/site-queries';
import { Crumbs, CtaBand } from './ui';
import { ArticleReading } from './ArticleReading';
import { formatDate } from './catalog';
import { postCover, RelatedPosts, ServiceLinks } from './blocks';
import { contactHrefFor } from './ServiceDetailPage';
import { DraftBanner } from './SubServicePage';
import { pageCopy } from '@/lib/blocks';
import { cmsImage, cmsText, ct } from './cms';
/** Giữ số + đơn vị là một mục trong hàng meta (inline-flex có khoảng cách) như chữ thuần trước đây. */
const INLINE = { display: 'inline' } as const;
import { sentenceCase } from '@/lib/sentence-case';
import { rich } from './rich';
import { countWords, parseArticleBody, parseBlocks, plainBody, tocOf, type TocItem } from '@/lib/article';
import { ArticleBlocks } from './ArticleBlocks';
import { BlogAdBox, BlogRailInline, BlogRailTop } from './BlogRail';
import { blogLayout } from '@/lib/blog-layout';
import { siteURL } from '@/lib/seo';
import type { ReactionCounts } from '@/lib/post-reactions';
import { ArticleActions, ArticleLikeCount, type ArticleActionLabels } from './ArticleActions';
import { BlogComments, COMMENTS_ANCHOR } from './blog/BlogComments';
import type { PublicComment } from '@/lib/blog-comments';

/** Số liệu thật của bài (app/(site)/blogs/[slug]/page.tsx): lượt xem từ bảng visits, cảm xúc từ post_reactions; null = không đọc được (ẩn). */
/** comments: bình luận đã duyệt (Quản trị → Bình luận); null = không đọc được, khung bình luận tự tải lại phía trình duyệt */
export type ArticleStats = { views: number | null; reactions: ReactionCounts | null; comments?: PublicComment[] | null; commentCount?: number | null };

function TocList({ toc }: { toc: TocItem[] }) {
  return (
    <ol className="s-article-toc__list">
      {toc.map(item => (
        <li key={item.id} className={item.level === 3 ? 's-article-toc__sub' : undefined}>
          <a href={`#${item.id}`}>{item.title}</a>
        </li>
      ))}
    </ol>
  );
}

export function ArticleView({ post, data, preview, after, stats }: { post: Post; data: SiteData; preview?: boolean; after?: ReactNode; stats?: ArticleStats }) {
  // Bài cũ (không có format) đọc và dựng như trước; bài soạn bằng khối dùng ArticleBlocks
  const rich2 = post.format === 2 ? parseBlocks(post.body || '') : null;
  const { blocks, toc, wordCount } = rich2 ? { blocks: [], toc: tocOf(rich2) as TocItem[], wordCount: countWords(plainBody(post)) } : parseArticleBody(post.body || '');
  const minutes = Math.max(2, Math.ceil(wordCount / 220));
  const cover = postCover(post);
  const topic = topicOf(data, post);
  const author = authorOf(data, post);
  const related = relatedPosts(data, post, 3);
  const services = servicesForPost(data, post);
  const hasToc = toc.length >= 2;
  const sidebar = blogLayout(data.blogLayout).sidebar;
  const contactHref = services[0] ? contactHrefFor(services[0]) : '/lien-he/';
  const topicCrumb = topic && topicHasPage(data, topic) ? { href: topicHref(topic), label: topic.name } : { label: topic?.name || post.category };
  // Chữ dùng chung cho mọi bài viết (txt.article.*) và trường của hồ sơ (chủ đề, nhân sự, bài viết, giải pháp)
  const t = (k: string, def: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `article.${k}`, def, label, opts);
  const rec = (kind: string, id: string, f: string, label: string, scopeLabel: string) => cmsText(`rec.${kind}.${id}.${f}`, label, { scope: 'record', scopeLabel });
  const topicName = (tp: { id: string }) => rec('topics', tp.id, 'name', 'Tên chủ đề', 'Hồ sơ chủ đề');
  const svcTitle = (id: string) => rec('services', id, 'title', 'Tên giải pháp', 'Hồ sơ giải pháp');
  const T = {
    author: t('meta.author', 'DANAVA Solutions', 'Tác giả mặc định'), updated: t('meta.updated', 'Cập nhật', 'Nhãn ngày cập nhật'), minutes: t('meta.minutes', 'phút đọc', 'Đơn vị thời gian đọc'),
    toc: t('toc.title', 'Mục lục nội dung', 'Tiêu đề mục lục'),
    svcEyebrow: t('services.eyebrow', 'Giải pháp liên quan', 'Dòng chữ nhỏ'), svcLead: t('services.lead', 'Bài viết thuộc chủ đề', 'Câu dẫn (trước tên giải pháp)'),
    svcAsk: t('services.ask', 'Bạn cần trao đổi cho trường hợp của doanh nghiệp mình?', 'Câu hỏi'),
    demo: t('services.demo', 'Đăng ký demo', 'Chữ nút'), consult: t('services.consult', 'Nhận tư vấn', 'Chữ nút'), learn: t('services.learn', 'Tìm hiểu', 'Chữ nút (trước tên giải pháp)'),
    by: t('meta.by', 'Tác giả:', 'Nhãn trước tên tác giả'), posted: t('meta.posted', 'Ngày đăng:', 'Nhãn ngày đăng'), source: t('meta.source', 'Nguồn:', 'Nhãn trước tên nguồn bài viết (cuối bài)'), comments: t('meta.comments', 'bình luận', 'Đơn vị số bình luận (hàng thông tin dưới tiêu đề)'),
    role: t('meta.role', 'Hệ sinh thái giải pháp số cho ngành Wellness', 'Dòng phụ dưới tên tác giả (khi tác giả là DANAVA)'),
    authorKicker: t('author.kicker', 'Tác giả', 'Nhãn nhỏ hộp tác giả'),
    authorBio: t('author.bio', 'DANAVA Solutions đồng hành cùng doanh nghiệp Wellness với phần mềm quản lý DANAVA Studio, website, truyền thông và sự kiện. Bài viết được đội ngũ DANAVA biên soạn từ kinh nghiệm triển khai thực tế.', 'Giới thiệu trong hộp tác giả', { multiline: true }),
    moreIn: t('foot.more-in', 'Bài khác trong', 'Chữ liên kết (trước tên chủ đề)'), all: t('foot.all', 'Tất cả bài viết', 'Chữ liên kết'),
    views: t('meta.views', 'lượt xem', 'Đơn vị lượt xem (hàng thông tin dưới tiêu đề)'), viewsHint: t('meta.views-hint', 'Lượt xem trong 90 ngày gần nhất', 'Chú thích khi rê chuột vào lượt xem')
  };
  // Thanh tương tác (cột dọc bên trái / hàng ngang cuối bài): chữ thuần cho thành phần phía trình duyệt
  const A: ArticleActionLabels = {
    group: t('actions.group', 'Tương tác với bài viết', 'Tên nhóm nút tương tác (trình đọc màn hình)').v,
    like: t('actions.like', 'Thích', 'Cảm xúc: Thích').v, love: t('actions.love', 'Yêu thích', 'Cảm xúc: Yêu thích').v,
    useful: t('actions.useful', 'Hữu ích', 'Cảm xúc: Hữu ích').v, wow: t('actions.wow', 'Bất ngờ', 'Cảm xúc: Bất ngờ').v,
    pick: t('actions.pick', 'Chọn cảm xúc', 'Nút mở bảng cảm xúc').v,
    share: t('actions.share', 'Chia sẻ', 'Nút chia sẻ').v, native: t('actions.native', 'Chia sẻ qua ứng dụng', 'Chia sẻ bằng hộp chia sẻ của điện thoại').v,
    copy: t('actions.copy', 'Sao chép link', 'Nút sao chép link bài').v, copied: t('actions.copied', 'Đã sao chép', 'Thông báo đã sao chép link').v,
    save: t('actions.save', 'Lưu bài', 'Nút lưu bài').v, saved: t('actions.saved', 'Đã lưu bài', 'Trạng thái đã lưu bài').v,
    print: t('actions.print', 'In bài', 'Nút in bài').v, error: t('actions.error', 'Chưa lưu được, thử lại sau.', 'Báo lỗi khi thả cảm xúc không thành công').v,
    likes: t('meta.likes', 'thích', 'Đơn vị lượt thích (hàng thông tin dưới tiêu đề)').v
  };
  const showActions = !preview;
  const actionProps = { slug: post.slug, url: `${siteURL}/blogs/${post.slug}/`, title: post.title, initial: stats?.reactions ?? null, labels: A };

  return (
    <main id="main">
      {preview && <DraftBanner />}
      <article>
        <ArticleReading toc={toc.map(x => ({ id: x.id, title: x.title, sub: x.level === 3 }))} label={T.toc.v} />
        <div className="s-container s-article-layout s-article-layout--top">
          <aside className="s-article-toc bl-rail" aria-label="Mục lục và thông tin thêm">
            {/* Cột bên: ô tư vấn → mục lục → tìm bài, chuyên mục, bài mới */}
            <BlogRailTop data={data} sidebar={{ ...sidebar, latest: false }} postId={post.id} contactHref={contactHref} featured />
            {sidebar.ads[1] && <div className="bl-rail__sticky"><BlogAdBox ad={sidebar.ads[1]} sticky /></div>}
          </aside>

          <div className="s-article-body">
            {/* Cột tương tác dọc: dính bên trái thẻ bài trên màn rộng (CSS ẩn trên màn hẹp, thay bằng hàng ngang cuối bài) */}
            {showActions && <div className="s-acts-dock"><ArticleActions variant="rail" {...actionProps} /></div>}
            {/* Đầu bài nằm trong cột nội dung (cột bên bắt đầu ngang tiêu đề): tiêu đề → ảnh bìa → tóm tắt → mục lục (điện thoại) → nội dung */}
            <header className="s-article-head">
              <p className="s-eyebrow s-article-cat" {...(topic?.name ? topicName(topic) : rec('posts', post.id, 'category', 'Chuyên mục', 'Bài viết này'))}>{topic?.name || post.category}</p>
              <Crumbs items={[{ href: '/', label: 'Trang chủ' }, { href: '/blogs/', label: 'Blogs' }, topicCrumb]} />
              <h1 className="s-h1 s-article-title">{sentenceCase(post.title)}</h1>
              <div className="s-article-byline">
                <span className="s-article-author">
                  <img src={author?.image || '/assets/danava-mark.png'} alt="" width={44} height={44} className={author?.image ? '' : 's-article-author__logo'} />
                  <span>
                    <span className="s-article-author__name"><span {...T.by.a}>{T.by.v}</span> {author ? <Link href={`/doi-ngu/${author.id}/`}><b {...rec('staff', author.id, 'name', 'Tên tác giả', 'Hồ sơ nhân sự')}>{author.name}</b></Link> : <b {...T.author.a}>{T.author.v}</b>}</span>
                    <small>{author ? <span {...rec('staff', author.id, 'role', 'Chức danh', 'Hồ sơ nhân sự')}>{author.role}</span> : <span {...T.role.a}>{T.role.v}</span>}</small>
                  </span>
                </span>
                <span className="s-article-dates">
                  <CalendarDays aria-hidden="true" />
                  {post.date && <span><span {...T.posted.a}>{T.posted.v}</span> <time dateTime={post.date}>{formatDate(post.date)}</time></span>}
                  {post.updated && post.updated !== post.date && <span><span {...T.updated.a}>{T.updated.v}</span> <time dateTime={post.updated}>{formatDate(post.updated)}</time></span>}
                  <span><Clock aria-hidden="true" />{minutes} <span style={INLINE} {...T.minutes.a}>{T.minutes.v}</span></span>
                  {/* Số thật: lượt xem (bảng visits, 90 ngày) — không đọc được thì ẩn; lượt thích cập nhật ngay khi khách bấm */}
                  {!preview && stats && stats.views !== null && <span className="s-article-views" title={T.viewsHint.v}><Eye aria-hidden="true" />{stats.views.toLocaleString('vi-VN')} <span style={INLINE} {...T.views.a}>{T.views.v}</span></span>}
                  {showActions && <ArticleLikeCount slug={post.slug} initial={stats?.reactions ?? null} label={A.likes} />}
                  {showActions && typeof stats?.commentCount === 'number' && <a className="s-article-ccount" href={`#${COMMENTS_ANCHOR}`}>{stats.commentCount.toLocaleString('vi-VN')} <span style={INLINE} {...T.comments.a}>{T.comments.v}</span></a>}
                </span>
              </div>
            </header>
            {cover && (
              <figure className="s-frame s-frame--plain s-article-cover">
                <img {...cmsImage(`rec.posts.${post.id}`, 'Ảnh bìa bài viết', { scope: 'record', scopeLabel: 'Bài viết này' })} src={cover} alt={post.title} fetchPriority="high" />
              </figure>
            )}
            {post.excerpt && <p className="s-lead s-article-excerpt" {...cmsText(`rec.posts.${post.id}.excerpt`, 'Tóm tắt bài viết', { multiline: true, scope: 'record', scopeLabel: 'Bài viết này' })}>{post.excerpt}</p>}
            {hasToc && (
              <details className="s-article-toc__mobile" id="s-article-toc">
                <summary><span className="s-article-toc__ico" aria-hidden="true"><ListOrdered /></span><span {...T.toc.a}>{T.toc.v}</span> <ChevronDown aria-hidden="true" /></summary>
                <TocList toc={toc} />
              </details>
            )}
            <div className="s-prose">
              {rich2 && <ArticleBlocks blocks={rich2} title={post.title} />}
              {blocks.map((b, i) => {
                if (b.type === 'heading') return b.level === 3
                  ? <h3 key={i} id={b.id}>{b.text}</h3>
                  : <h2 key={i} id={b.id}>{b.text}</h2>;
                if (b.type === 'list') return <ul key={i}>{b.items!.map((it, j) => <li key={j}>{it}</li>)}</ul>;
                if (b.type === 'quote') return <blockquote key={i}>{b.text}</blockquote>;
                if (b.type === 'images') return (
                  <div key={i} className={`s-article-gallery${b.images!.length > 1 ? ' s-article-gallery--grid' : ''}`}>
                    {b.images!.map((im, j) => (
                      <figure key={j}>
                        <img src={im.src} alt={im.alt || post.title} loading="lazy" decoding="async" />
                        {im.alt && <figcaption>{im.alt}</figcaption>}
                      </figure>
                    ))}
                  </div>
                );
                return <p key={i}>{b.text}</p>;
              })}
            </div>

            {/* Nguồn bài viết (Thiết lập → Nguồn bài viết): link ra ngoài, không truyền thứ hạng */}
            {post.sourceName?.trim() && (
              <p className="s-article-source">
                <span {...T.source.a}>{T.source.v}</span>{' '}
                {post.sourceUrl && POST_SOURCE_URL.test(post.sourceUrl)
                  ? <a href={post.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{post.sourceName.trim()}</a>
                  : <span>{post.sourceName.trim()}</span>}
              </p>
            )}

            {showActions && <div className="s-acts-inline"><ArticleActions variant="bar" {...actionProps} /></div>}

            {/* Bình luận: chỉ hiện bình luận đã được duyệt trong Quản trị → Bình luận */}
            {showActions && <BlogComments slug={post.slug} initialComments={stats?.comments ?? undefined} locale="vi-VN" />}

            {services.length > 0 && (
              <aside className="u-article-cta" aria-label="Giải pháp liên quan">
                <p className="s-eyebrow" {...T.svcEyebrow.a}>{T.svcEyebrow.v}</p>
                <p className="s-text"><span {...T.svcLead.a}>{T.svcLead.v}</span> {services.map((s, i) => <span key={s.id}>{i > 0 && ', '}<span {...svcTitle(s.id)}>{s.title}</span></span>)}. <span {...T.svcAsk.a}>{T.svcAsk.v}</span></p>
                <div className="s-row">
                  {(() => { const x = services[0].id === 'studio' ? T.demo : T.consult; return <Link className="s-btn s-btn--primary" href={contactHrefFor(services[0])}><span {...x.a}>{x.v}</span></Link>; })()}
                  <Link className="s-btn s-btn--secondary" href={`/giai-phap/${services[0].slug}/`}><span><span {...T.learn.a}>{T.learn.v}</span> <span {...svcTitle(services[0].id)}>{services[0].title}</span></span></Link>
                </div>
              </aside>
            )}

            {after}

            <section className="s-article-bio" aria-label={T.authorKicker.v}>
              <img src={author?.image || '/assets/danava-mark.png'} alt="" width={72} height={72} className={author?.image ? '' : 's-article-author__logo'} />
              <div>
                <p className="s-article-bio__kicker" {...T.authorKicker.a}>{T.authorKicker.v}</p>
                <p className="s-article-bio__name">{author ? <Link href={`/doi-ngu/${author.id}/`}><span {...rec('staff', author.id, 'name', 'Tên tác giả', 'Hồ sơ nhân sự')}>{author.name}</span></Link> : <span {...T.author.a}>{T.author.v}</span>}</p>
                {author && <p className="s-article-bio__role" {...rec('staff', author.id, 'role', 'Chức danh', 'Hồ sơ nhân sự')}>{author.role}</p>}
                <p className="s-article-bio__text" {...T.authorBio.a}>{T.authorBio.v}</p>
              </div>
            </section>

            <BlogRailInline data={data} sidebar={sidebar} contactHref={contactHref} postId={post.id} />

            <footer className="s-article-foot">
              <Link className="s-link" href={topic && topicHasPage(data, topic) ? topicHref(topic) : '/blogs/'}>
                <ArrowLeft aria-hidden="true" />{topic && topicHasPage(data, topic) ? <span><span {...T.moreIn.a}>{T.moreIn.v}</span> <span {...topicName(topic)}>{topic.name}</span></span> : <span {...T.all.a}>{T.all.v}</span>}
              </Link>
            </footer>
          </div>
        </div>
      </article>

      <RelatedPosts posts={related} data={data} title="Bài viết liên quan" id="s-article-related" soft />
      <ServiceLinks services={services.slice(0, 3)} />
      <CtaBand cms={{ title: 'pages.mac-dinh.ctaTitle', lead: 'pages.mac-dinh.ctaLead' }} title={rich(pageCopy(data, 'mac-dinh').ctaTitle)} lead={pageCopy(data, 'mac-dinh').ctaLead} primary={{ href: services[0] ? contactHrefFor(services[0]) : '/lien-he/', label: 'Nhận tư vấn' }} />
    </main>
  );
}

export default ArticleView;
