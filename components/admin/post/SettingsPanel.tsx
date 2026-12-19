'use client';
/** Tab Thiết lập của trình soạn bài: phân loại, thẻ, ảnh bìa, tác giả, ngày, sản phẩm liên quan. */
import { X } from 'lucide-react';
import { useState } from 'react';
import type { Post, SiteData } from '@/lib/content';
import { INDUSTRY_TAGS, MAIN_TOPICS, POST_KINDS, taxonomyReady, topicChoices, usedTags, type PostKind } from '@/lib/blog-taxonomy';
import { fold } from '@/lib/post-check';
import MediaPicker from '../../MediaPicker';
import { ServiceChecks } from '../../AdminContentEditors';
import { FormSection } from '../kit';
import type { PostDoc } from './usePostDoc';

export function SettingsPanel({ s, data }: { s: PostDoc; data: SiteData }) {
  const post = s.post!, edit = (patch: Partial<Post>, tag = '') => s.edit(patch, tag);
  return (
    <div className="pe-panel">
      <label>Danh mục chính
        <select value={post.topicId || ''} onChange={e => edit({ topicId: e.target.value })}>
          <option value="">Chưa chọn</option>
          {topicChoices(data, post.topicId).map(t => <option key={t.id} value={t.id}>{t.name}{t.published ? '' : ' (đang ẩn)'}</option>)}
        </select>
        {!taxonomyReady(data) && <small className="field-note">Năm danh mục mới chưa được áp dụng. Vào Bài viết → Danh mục để xem trước và áp dụng.</small>}
      </label>
      <label>Loại nội dung
        <select value={post.kind || ''} onChange={e => edit({ kind: (e.target.value || undefined) as PostKind | undefined })}>
          <option value="">Không đặt</option>
          {Object.entries(POST_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <Tags s={s} data={data} />
      <MediaPicker label="Ảnh bìa (thẻ bài, đầu bài, ảnh khi chia sẻ)" value={post.image || ''} onChange={image => edit({ image }, 'image')} />
      <label>Tác giả
        <select value={post.authorId || ''} onChange={e => edit({ authorId: e.target.value || undefined })}>
          <option value="">DANAVA Solutions (tổ chức)</option>
          {data.staff.filter(p => p.visible || p.id === post.authorId).map(p => <option key={p.id} value={p.id}>{p.name} — {p.role}</option>)}
        </select>
        <small className="field-note">Chỉ chọn người thật sự viết bài.</small>
      </label>
      <ServiceChecks services={data.services} value={post.serviceIds || []} onChange={serviceIds => edit({ serviceIds })} label="Giải pháp liên quan" />
      <FormSection title="Ngày và nhãn" advanced>
        <label>Ngày đăng<input type="date" value={post.date} onChange={e => edit({ date: e.target.value }, 'date')} /></label>
        <label>Ngày cập nhật<input type="date" value={post.updated || ''} onChange={e => edit({ updated: e.target.value || undefined }, 'updated')} /></label>
        <label>Nhãn hiển thị khi chưa có danh mục<input maxLength={100} value={post.category} onChange={e => edit({ category: e.target.value }, 'category')} /></label>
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
