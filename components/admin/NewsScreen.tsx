'use client';
/**
 * Giải pháp → DANAVA NEWS: nội dung nút loa nổi góc trái website (lib/news-dock.ts).
 * Thêm nhanh: chọn một bài Blogs đã xuất bản → tự điền tiêu đề, ảnh, chuyên mục, đường dẫn; tin mới nằm đầu danh sách.
 * Phần sửa chi tiết dùng trình sửa khối chung (truyền vào qua `panel`). Lưu bằng nút Lưu nháp / Xuất bản chung.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { ExternalLink, Megaphone, Plus } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block, withBlock } from '@/lib/blocks';
import { NEWS_AUTO_POSTS, NEWS_KINDS, NEWS_MAX_ITEMS, type NewsKind } from '@/lib/news-dock';
import { sentenceCase } from '@/lib/sentence-case';

export function NewsScreen({ draft, setDraft, panel }: { draft: SiteData; setDraft: (d: SiteData) => void; panel: ReactNode }) {
  const news = block(draft, 'news');
  const [postId, setPostId] = useState('');
  const [kind, setKind] = useState<NewsKind>('tin-tuc');
  const posts = useMemo(() => draft.posts.filter(p => p.published && !p.archived).sort((a, b) => (b.date || '').localeCompare(a.date || '')), [draft.posts]);
  const used = new Set(news.items.map(x => x.href));
  const full = news.items.length >= NEWS_MAX_ITEMS;

  const addPost = () => {
    const p = posts.find(x => x.id === postId);
    if (!p || full) return;
    const item = { kind, title: sentenceCase(p.title).slice(0, 90), text: (p.category || '').slice(0, 160), image: p.image?.startsWith('/assets/') ? p.image : '', href: `/blogs/${p.slug}/`, visible: true };
    setDraft(withBlock(draft, 'news', { ...news, items: [item, ...news.items] }));
    setPostId('');
  };
  const addBlank = () => {
    if (full) return;
    setDraft(withBlock(draft, 'news', { ...news, items: [{ kind, title: 'Tin mới', text: '', image: '', href: '/', visible: true }, ...news.items] }));
  };

  return (
    <div className="blk-stack">
      <section className="admin-panel nws-quick">
        <div className="panel-heading">
          <h2><Megaphone size={18} aria-hidden="true" /> DANAVA NEWS – Sự kiện & Ưu đãi</h2>
          <a className="admin-secondary" href="/" target="_blank" rel="noopener"><ExternalLink size={15} /> Xem trên website</a>
        </div>
        <p className="field-note">
          Nút loa nổi ở góc trái mọi trang. Đang có <b>{news.items.filter(x => x.visible).length}</b> tin hiển thị{news.items.length ? '' : ` (chưa nhập tin nào → tự hiện ${NEWS_AUTO_POSTS} bài Blogs mới nhất)`}{news.enabled ? '' : ' · nút đang TẮT'}. Tối đa {NEWS_MAX_ITEMS} tin. Bấm <b>Xuất bản</b> để áp dụng.
        </p>
        <div className="nws-quick__row">
          <label className="nws-quick__post">
            <span>Thêm nhanh từ bài Blogs</span>
            <select value={postId} onChange={e => setPostId(e.target.value)}>
              <option value="">— Chọn bài viết —</option>
              {posts.map(p => <option key={p.id} value={p.id} disabled={used.has(`/blogs/${p.slug}/`)}>{sentenceCase(p.title)}{used.has(`/blogs/${p.slug}/`) ? ' (đã có)' : ''}</option>)}
            </select>
          </label>
          <label className="nws-quick__kind">
            <span>Loại tin</span>
            <select value={kind} onChange={e => setKind(e.target.value as NewsKind)}>
              {NEWS_KINDS.map(k => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
          </label>
          <button type="button" className="admin-primary" disabled={!postId || full} onClick={addPost}><Plus size={15} /> Thêm bài</button>
          <button type="button" className="admin-secondary" disabled={full} onClick={addBlank}><Plus size={15} /> Tin tự nhập (link bất kỳ)</button>
        </div>
        {full && <p className="field-note">Đã đủ {NEWS_MAX_ITEMS} tin: xoá hoặc ẩn bớt tin cũ để thêm tin mới.</p>}
      </section>
      {panel}
    </div>
  );
}
