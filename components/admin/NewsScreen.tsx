'use client';
/**
 * Giải pháp → DANAVA NEWS: nội dung nút loa nổi góc trái website (lib/news-dock.ts).
 * Hai cách thêm tin: (1) chọn bài Blogs đã xuất bản → tự điền tiêu đề, ảnh, chuyên mục, đường dẫn;
 * (2) tự tạo tin mới với tiêu đề + link bất kỳ. Tin mới nằm đầu danh sách.
 * Phần sửa chi tiết dùng trình sửa khối chung (truyền vào qua `panel`). Lưu bằng nút Lưu nháp / Xuất bản chung.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { CalendarHeart, Check, ExternalLink, FileText, Gift, Megaphone, Newspaper, PenLine, Plus, Search } from 'lucide-react';
import { postPhotos } from '@/lib/media';
import { Switch } from '../AdminContentEditors';
import { fold } from './ui';
import type { SiteData } from '@/lib/content';
import { block, withBlock } from '@/lib/blocks';
import { safeHref } from '@/lib/blog-layout';
import { NEWS_AUTO_POSTS, NEWS_KINDS, NEWS_MAX_ITEMS, type NewsKind } from '@/lib/news-dock';
import { sentenceCase } from '@/lib/sentence-case';

const KIND_ICON = { 'su-kien': CalendarHeart, 'tin-tuc': Newspaper, 'uu-dai': Gift } as const;

export function NewsScreen({ draft, setDraft, panel }: { draft: SiteData; setDraft: (d: SiteData) => void; panel: ReactNode }) {
  const news = block(draft, 'news');
  const [mode, setMode] = useState<'blog' | 'new'>('blog');
  const [postId, setPostId] = useState('');
  const [kind, setKind] = useState<NewsKind>('tin-tuc');
  const [title, setTitle] = useState('');
  const [href, setHref] = useState('');
  const [q, setQ] = useState('');
  const posts = useMemo(() => draft.posts.filter(p => p.published && !p.archived).sort((a, b) => (b.date || '').localeCompare(a.date || '')), [draft.posts]);
  const used = new Set(news.items.map(x => x.href));
  const full = news.items.length >= NEWS_MAX_ITEMS;
  const post = posts.find(x => x.id === postId);
  const coverOf = (p: (typeof posts)[number]) => { const c = p.image || postPhotos[p.id] || ''; return c.startsWith('/assets/') ? c : ''; };
  const shown = useMemo(() => { const k = fold(q.trim()); return k ? posts.filter(p => fold(`${p.title} ${p.category || ''}`).includes(k)) : posts; }, [posts, q]);
  const shownCount = news.items.filter(x => x.visible).length;
  const hrefOk = !href.trim() || safeHref(href.trim());

  const setNews = (p: Partial<typeof news>) => setDraft(withBlock(draft, 'news', { ...news, ...p }));
  const allOk = !news.allHref.trim() || safeHref(news.allHref.trim());
  const push = (item: (typeof news.items)[number]) => setDraft(withBlock(draft, 'news', { ...news, items: [item, ...news.items] }));
  const addPost = () => {
    if (!post || full) return;
    push({ kind, title: sentenceCase(post.title).slice(0, 90), text: (post.category || '').slice(0, 160), image: coverOf(post), href: `/blogs/${post.slug}/`, visible: true });
    setPostId('');
  };
  const addNew = () => {
    if (full || !title.trim() || !hrefOk) return;
    push({ kind, title: title.trim().slice(0, 90), text: '', image: '', href: href.trim() || '/', visible: true });
    setTitle(''); setHref('');
  };

  return (
    <div className="blk-stack">
      <section className="admin-panel nws">
        <div className="nws__head">
          <span className="nws__orb" aria-hidden="true"><Megaphone size={20} /></span>
          <div>
            <h2>DANAVA NEWS</h2>
            <p>
              {news.enabled ? <><b>{shownCount}</b> tin đang hiện{news.items.length ? '' : ` (chưa có tin → tự hiện ${NEWS_AUTO_POSTS} bài Blogs mới nhất)`}</> : <b className="nws__off">Nút đang tắt</b>}
              {' · '}tối đa {NEWS_MAX_ITEMS} tin · bấm <b>Xuất bản</b> để áp dụng
            </p>
          </div>
          <a className="admin-secondary nws__view" href="/" target="_blank" rel="noopener"><ExternalLink size={15} /> Xem trên website</a>
        </div>

        <div className="nws__modes" role="tablist" aria-label="Cách thêm tin">
          <button type="button" role="tab" aria-selected={mode === 'blog'} className={mode === 'blog' ? 'is-on' : ''} onClick={() => setMode('blog')}>
            <FileText size={18} aria-hidden="true" /><span><b>Chọn bài Blogs có sẵn</b><small>Tự lấy tiêu đề, ảnh và link bài</small></span>
          </button>
          <button type="button" role="tab" aria-selected={mode === 'new'} className={mode === 'new' ? 'is-on' : ''} onClick={() => setMode('new')}>
            <PenLine size={18} aria-hidden="true" /><span><b>Tự tạo tin mới</b><small>Tiêu đề + link bất kỳ (sự kiện, ưu đãi…)</small></span>
          </button>
        </div>

        <div className="nws__form">
          <div className="nws__kinds" role="radiogroup" aria-label="Loại tin">
            <span>Loại tin</span>
            {NEWS_KINDS.map(k => {
              const Icon = KIND_ICON[k.value];
              return (
                <button key={k.value} type="button" role="radio" aria-checked={kind === k.value} className={kind === k.value ? 'is-on' : ''} onClick={() => setKind(k.value)}>
                  <Icon size={14} aria-hidden="true" /> {k.label}
                </button>
              );
            })}
          </div>

          {mode === 'blog' ? (
            <div className="nws__pick">
              <div className="nws__pickbar">
                <label className="nws__search"><Search size={15} aria-hidden="true" /><input type="search" value={q} placeholder={`Tìm trong ${posts.length} bài viết…`} onChange={e => setQ(e.target.value)} aria-label="Tìm bài viết" /></label>
                <button type="button" className="admin-primary" disabled={!post || full} onClick={addPost}><Plus size={15} /> {post ? 'Thêm bài đã chọn' : 'Chọn một bài bên dưới'}</button>
              </div>
              <div className="nws__cards" role="listbox" aria-label="Bài viết Blogs">
                {shown.map(p => {
                  const has = used.has(`/blogs/${p.slug}/`), on = p.id === postId, img = coverOf(p);
                  return (
                    <button key={p.id} type="button" role="option" aria-selected={on} disabled={has} className={`nws__card${on ? ' is-on' : ''}`} onClick={() => setPostId(on ? '' : p.id)}>
                      <span className="nws__cardimg">{img ? <img src={img} alt="" loading="lazy" /> : <FileText size={20} aria-hidden="true" />}{on && <i className="nws__tick" aria-hidden="true"><Check size={14} /></i>}{has && <em>Đã có</em>}</span>
                      <b>{sentenceCase(p.title)}</b>
                      <small>{[p.category, p.date ? p.date.split('-').reverse().join('/') : ''].filter(Boolean).join(' · ')}</small>
                    </button>
                  );
                })}
                {!shown.length && <p className="nws__err">Không có bài nào khớp “{q}”.</p>}
              </div>
            </div>
          ) : (
            <div className="nws__row nws__row--new">
              <input type="text" value={title} maxLength={90} placeholder="Tiêu đề tin, vd. Workshop vận hành phòng gym 2027" onChange={e => setTitle(e.target.value)} aria-label="Tiêu đề tin" />
              <input type="text" value={href} placeholder="Link: /blogs/... hoặc https://..." onChange={e => setHref(e.target.value)} aria-label="Đường dẫn" aria-invalid={!hrefOk} />
              <button type="button" className="admin-primary" disabled={full || !title.trim() || !hrefOk} onClick={addNew}><Plus size={15} /> Tạo tin</button>
            </div>
          )}
          {!hrefOk && mode === 'new' && <p className="nws__err">Link phải bắt đầu bằng / (trang trong website) hoặc https://</p>}
          {full && <p className="nws__err">Đã đủ {NEWS_MAX_ITEMS} tin: xoá hoặc ẩn bớt tin cũ ở danh sách bên dưới để thêm tin mới.</p>}
          {mode === 'new' && !full && <p className="nws__hint">Ảnh và mô tả ngắn thêm sau ở danh sách tin bên dưới.</p>}
        </div>
      </section>

      <section className="admin-panel nws-set" aria-labelledby="nws-set-title">
        <div className="nws-set__head">
          <div>
            <h2 id="nws-set-title">Cài đặt nút loa</h2>
            <p>Chữ hiện trên nút và bảng tin ngoài website.</p>
          </div>
          <div className="nws-set__preview" aria-hidden="true">
            <span className="nws-set__fab"><Megaphone size={16} /></span>
            <span className="nws-set__pill">{news.label || 'DANAVA NEWS'}</span>
          </div>
        </div>
        <div className="nws-set__switch">
          <Switch on={news.enabled} title="Hiện nút loa trên website" sub="Tắt để ẩn nút và bảng tin ở mọi trang." onChange={v => setNews({ enabled: v })} accent />
        </div>
        <div className="ldp-form nws-set__grid">
          <label className="ldp-field"><span>Chú thích cạnh nút</span>
            <input value={news.label} maxLength={40} placeholder="DANAVA NEWS" onChange={e => setNews({ label: e.target.value })} />
            <small>Hiện khi rê chuột vào nút · {news.label.length}/40</small>
          </label>
          <label className="ldp-field"><span>Tiêu đề bảng tin</span>
            <input value={news.heading} maxLength={60} placeholder="Sự kiện nổi bật" onChange={e => setNews({ heading: e.target.value })} />
            <small>Dòng đầu bảng tin khi khách bấm nút · {news.heading.length}/60</small>
          </label>
          <label className="ldp-field"><span>Chữ liên kết cuối bảng</span>
            <input value={news.allLabel} maxLength={30} placeholder="Xem tất cả" onChange={e => setNews({ allLabel: e.target.value })} />
          </label>
          <label className="ldp-field"><span>Liên kết tới</span>
            <input value={news.allHref} placeholder="/blogs/" aria-invalid={!allOk} onChange={e => setNews({ allHref: e.target.value })} />
            <small className={allOk ? '' : 'nws__err'}>{allOk ? 'Vd. /blogs/ hoặc trang chuyên mục sự kiện.' : 'Bắt đầu bằng / (trang trong website) hoặc https://'}</small>
          </label>
        </div>
      </section>
      {panel}
    </div>
  );
}
