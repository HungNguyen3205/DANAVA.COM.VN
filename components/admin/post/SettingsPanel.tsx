'use client';
/**
 * Tab Thông tin bài: Danh mục chính và Ảnh bìa trước; các trường ít dùng (tác giả, thẻ, loại nội dung, nguồn, giải pháp liên quan, ngày)
 * gom vào nhóm thu gọn "Tùy chỉnh thêm". Tóm tắt chỉ có một chỗ (dưới tiêu đề bài); SEO nằm ở tab Kiểm tra.
 */
import { X } from 'lucide-react';
import { useState } from 'react';
import { POST_SOURCE_URL, type Post, type SiteData } from '@/lib/content';
import { INDUSTRY_TAGS, MAIN_TOPICS, POST_KINDS, taxonomyReady, topicChoices, usedTags, type PostKind } from '@/lib/blog-taxonomy';
import { fold } from '@/lib/post-check';
import MediaPicker from '../../MediaPicker';
import { ServiceChecks } from '../../AdminContentEditors';
import { FormSection } from '../kit';
import type { PostDoc } from './usePostDoc';

export function SettingsPanel({ s, data }: { s: PostDoc; data: SiteData }) {
  const post = s.post!, edit = (patch: Partial<Post>, tag = '') => s.edit(patch, tag);
  // Mọi trường ở đây đi qua s.edit (chỉ đổi thông tin bài, không đổi phần nội dung / định dạng bài cũ)
  return (
    <div className="pe-panel">
      <label>Danh mục chính
        <select value={post.topicId || ''} onChange={e => edit({ topicId: e.target.value })}>
          <option value="">Chưa chọn</option>
          {topicChoices(data, post.topicId).map(t => <option key={t.id} value={t.id}>{t.name}{t.published ? '' : ' (đang ẩn)'}</option>)}
        </select>
        {!taxonomyReady(data) && <small className="field-note">Năm danh mục mới chưa được áp dụng. Vào Bài viết → Danh mục để xem trước và áp dụng.</small>}
      </label>
      <div className="pe-cover">
        <MediaPicker label="Ảnh bìa" value={post.image || ''} onChange={image => edit({ image }, 'image')} />
        <small className="field-note">Dùng cho thẻ bài, đầu bài và khi chia sẻ.</small>
      </div>
      <p className="field-note">Tóm tắt viết ngay dưới tiêu đề bài. Tiêu đề, mô tả tìm kiếm và đường dẫn nằm ở tab Kiểm tra.</p>

      <FormSection title="Tùy chỉnh thêm" description="Tác giả, thẻ, nguồn, ngày đăng…" advanced>
        <div className="pe-panel">
          <label>Tác giả
            <select value={post.authorId || ''} onChange={e => edit({ authorId: e.target.value || undefined })}>
              <option value="">DANAVA Solutions (tổ chức)</option>
              {data.staff.filter(p => p.visible || p.id === post.authorId).map(p => <option key={p.id} value={p.id}>{p.name} — {p.role}</option>)}
            </select>
            <small className="field-note">Chỉ chọn người thật sự viết bài.</small>
          </label>
          <Tags s={s} data={data} />
          <label>Loại nội dung
            <select value={post.kind || ''} onChange={e => edit({ kind: (e.target.value || undefined) as PostKind | undefined })}>
              <option value="">Không đặt</option>
              {Object.entries(POST_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <fieldset className="pe-source">
            <legend>Nguồn bài viết</legend>
            <label>Tên nguồn<input maxLength={120} value={post.sourceName || ''} placeholder="vd. Danang FantastiCity" onChange={e => edit({ sourceName: e.target.value || undefined }, 'sourceName')} /></label>
            <label>Link nguồn<input type="url" inputMode="url" maxLength={500} value={post.sourceUrl || ''} placeholder="https://facebook.com/..." onChange={e => edit({ sourceUrl: e.target.value.trim() || undefined }, 'sourceUrl')} /></label>
            {post.sourceUrl && !POST_SOURCE_URL.test(post.sourceUrl) && <small className="pe-err" role="alert">Link phải bắt đầu bằng https:// (hoặc http://).</small>}
            <small className="field-note">Hiện cuối bài: “Nguồn: tên” (bấm mở link). Để trống nếu bài tự viết.</small>
          </fieldset>
          <ServiceChecks services={data.services} value={post.serviceIds || []} onChange={serviceIds => edit({ serviceIds })} label="Giải pháp liên quan" />
          <label>Ngày đăng<input type="date" value={post.date} onChange={e => edit({ date: e.target.value }, 'date')} /></label>
          <label>Ngày cập nhật<input type="date" value={post.updated || ''} onChange={e => edit({ updated: e.target.value || undefined }, 'updated')} /></label>
          <label>Nhãn hiển thị khi chưa có danh mục<input maxLength={100} value={post.category} onChange={e => edit({ category: e.target.value }, 'category')} /></label>
        </div>
      </FormSection>
    </div>
  );
}

function Tags({ s, data }: { s: PostDoc; data: SiteData }) {
  const post = s.post!, tags = post.tags || [];
  const [v, setV] = useState('');
  const used = usedTags(data), main = MAIN_TOPICS.find(t => t.id === post.topicId);
  const has = (t: string) => tags.some(x => fold(x) === fold(t));
  const add = (raw: string) => {
    const t = raw.trim().replace(/\s+/g, ' ').slice(0, 60);
    setV('');
    // Trùng thẻ đã có trên website (khác dấu, khác hoa thường) → dùng lại đúng thẻ cũ
    const known = [...used, ...MAIN_TOPICS.flatMap(x => x.tags)].find(x => fold(x) === fold(t)) || t;
    if (t && !has(known) && tags.length < 20) s.edit({ tags: [...tags, known] });
  };
  const suggest = [...new Set([...(main?.tags || []), ...INDUSTRY_TAGS, ...used])].filter(t => !has(t)).slice(0, 10);
  return (
    <div className="pe-tags">
      <label htmlFor="pe-tag">Thẻ <small className="field-note">nên chọn 2–4</small></label>
      {!!tags.length && <ul>{tags.map(t => <li key={t}>{t}<button type="button" aria-label={`Bỏ thẻ ${t}`} onClick={() => s.edit({ tags: tags.filter(x => x !== t) })}><X size={12} /></button></li>)}</ul>}
      <input id="pe-tag" value={v} maxLength={60} placeholder="Nhập thẻ rồi Enter" onChange={e => setV(e.target.value)} onBlur={() => add(v)}
        onKeyDown={e => { if (!e.nativeEvent.isComposing && (e.key === 'Enter' || e.key === ',')) { e.preventDefault(); add(v); } }} />
      <div className="pe-tags__more" aria-label="Thẻ gợi ý">{suggest.map(t => <button key={t} type="button" onClick={() => add(t)}>+ {t}</button>)}</div>
    </div>
  );
}
