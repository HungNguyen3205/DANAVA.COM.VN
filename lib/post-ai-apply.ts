/**
 * Đưa đề xuất AI vào bài — phần thuần (không React, không mạng), dùng chung "Nhờ AI viết", "Hoàn thiện thông tin bài" và kiểm thử.
 *  - fieldOffers / applyFieldOffers: mỗi trường (tiêu đề, tóm tắt, SEO, danh mục, thẻ, nguồn, đường dẫn) là một ô chọn.
 *    Mặc định CHỈ chọn trường còn trống; trường người viết đã điền chỉ đổi khi họ tự tích. Không bao giờ đổi đường dẫn bài đang công khai.
 *  - snapshotDoc / checkDraftTarget: chụp bài lúc hỏi AI (mã bài, nội dung, vị trí chèn); lúc nhận kết quả kiểm tra lại
 *    (bài khác → không áp dụng; vị trí chèn đã bị xóa → không chèn chỗ khác).
 *  - mergeOutline: dàn ý mới "Thay" hoặc "Bổ sung" (chỉ thêm phần chưa có), không nối trùng âm thầm.
 *  - mergeChecks: đưa "Cần kiểm chứng" vào brief.checks (bỏ trùng, giữ trạng thái đã đánh dấu).
 */
import { serializeBlocks, type ArticleBlock } from './article.ts';
import type { Post } from './content.ts';
import { fold, slugOf, type Brief } from './post-check.ts';

/* ------------------------------------------------------------------ Trường thông tin */
export type FieldKey = 'title' | 'excerpt' | 'seoTitle' | 'seoDescription' | 'topicId' | 'tags' | 'source' | 'slug';
export const FIELD_LABELS: Record<FieldKey, string> = {
  title: 'Tiêu đề', excerpt: 'Tóm tắt', seoTitle: 'Tiêu đề tìm kiếm', seoDescription: 'Mô tả tìm kiếm', topicId: 'Danh mục', tags: 'Thẻ', source: 'Nguồn bài', slug: 'Đường dẫn'
};
/** Giá trị AI đề xuất; trường rỗng / thiếu = không đề xuất. */
export type Incoming = { title?: string; excerpt?: string; seoTitle?: string; seoDescription?: string; topicId?: string; tags?: string[]; sourceName?: string; sourceUrl?: string; slug?: string };
export type FieldOffer = { key: FieldKey; label: string; now: string; next: string; checked: boolean };

export const PLACEHOLDER_TITLE = 'Bài viết mới';
export const TEMP_SLUG = /^bai-viet-[0-9a-f]{6,}$/;
const S = (v: unknown) => (typeof v === 'string' ? v : '');

/** Trường còn trống (tiêu đề mặc định "Bài viết mới" và đường dẫn tạm cũng tính là trống). */
export function isEmptyField(p: Post, k: FieldKey): boolean {
  switch (k) {
    case 'title': return !p.title.trim() || p.title === PLACEHOLDER_TITLE;
    case 'tags': return !(p.tags || []).length;
    case 'source': return !S(p.sourceName).trim() && !S(p.sourceUrl).trim();
    case 'slug': return !p.slug || TEMP_SLUG.test(p.slug);
    default: return !S(p[k]).trim();
  }
}
const newTags = (p: Post, a: Incoming) => (a.tags || []).filter(t => t.trim() && !(p.tags || []).some(x => fold(x) === fold(t)));

/**
 * Danh sách trường có đề xuất khác giá trị hiện tại. checked = trường đang trống.
 * live: bài đang công khai → không bao giờ đề xuất đổi đường dẫn.
 */
export function fieldOffers(p: Post, a: Incoming, o: { live: boolean; topicName?: (id: string) => string }): FieldOffer[] {
  const out: FieldOffer[] = [];
  const push = (key: FieldKey, now: string, next: string) => { if (next.trim() && next !== now) out.push({ key, label: FIELD_LABELS[key], now, next, checked: isEmptyField(p, key) }); };
  push('title', p.title === PLACEHOLDER_TITLE ? '' : p.title, S(a.title));
  push('excerpt', S(p.excerpt), S(a.excerpt));
  push('seoTitle', S(p.seoTitle), S(a.seoTitle));
  push('seoDescription', S(p.seoDescription), S(a.seoDescription));
  const name = o.topicName || ((id: string) => id);
  if (a.topicId && a.topicId !== p.topicId) out.push({ key: 'topicId', label: FIELD_LABELS.topicId, now: p.topicId ? name(p.topicId) : '', next: name(a.topicId), checked: isEmptyField(p, 'topicId') });
  const add = newTags(p, a);
  if (add.length) out.push({ key: 'tags', label: FIELD_LABELS.tags, now: (p.tags || []).join(', '), next: `Thêm: ${add.join(', ')}`, checked: isEmptyField(p, 'tags') });
  if (a.sourceName && (a.sourceName !== p.sourceName || S(a.sourceUrl) !== S(p.sourceUrl))) {
    out.push({ key: 'source', label: FIELD_LABELS.source, now: [p.sourceName, p.sourceUrl].filter(Boolean).join(' — '), next: [a.sourceName, a.sourceUrl].filter(Boolean).join(' — '), checked: isEmptyField(p, 'source') });
  }
  const slug = slugOf(S(a.slug));
  if (!o.live && slug && slug !== p.slug) push('slug', p.slug, slug);
  return out;
}

/**
 * Trường đã chọn → bản vá cho bài. Thẻ được gộp (không xóa thẻ cũ). Nguồn: tên và link đi cùng nhau.
 * Đổi tiêu đề khi đường dẫn còn là tên tạm (và bài chưa công khai) → đường dẫn theo tiêu đề mới như trước.
 */
export function applyFieldOffers(p: Post, a: Incoming, picked: Iterable<FieldKey>, live: boolean): Partial<Post> {
  const on = new Set(picked), patch: Partial<Post> = {};
  for (const k of ['title', 'excerpt', 'seoTitle', 'seoDescription', 'topicId'] as const) if (on.has(k) && S(a[k]).trim()) patch[k] = S(a[k]);
  if (on.has('tags')) { const add = newTags(p, a); if (add.length) patch.tags = [...(p.tags || []), ...add].slice(0, 20); }
  if (on.has('source') && a.sourceName) { patch.sourceName = a.sourceName; patch.sourceUrl = S(a.sourceUrl); }
  if (!live) {
    const slug = slugOf(S(a.slug));
    if (on.has('slug') && slug) patch.slug = slug;
    else if (patch.title && TEMP_SLUG.test(p.slug)) patch.slug = slugOf(patch.title) || p.slug;
  }
  return patch;
}
export const defaultPicks = (offers: FieldOffer[]): FieldKey[] => offers.filter(o => o.checked).map(o => o.key);

/* --------------------------------------------------------------- Chụp bài lúc hỏi AI */
type Keyed = { key: string; b: ArticleBlock };
export type DraftSnapshot = { postId: string; body: string; target: string | null };
export type Placement = 'tai-cho' | 'cuoi' | 'thay';
export type StaleCheck = { ok: true; edited: boolean } | { ok: false; reason: 'bai-khac' | 'mat-vi-tri' };

export const snapshotDoc = (postId: string, items: Keyed[], target: string | null): DraftSnapshot =>
  ({ postId, body: serializeBlocks(items.map(i => i.b)), target: target && items.some(i => i.key === target) ? target : null });

/**
 * Kiểm tra trước khi đưa bản nháp vào bài. bai-khac: trình soạn đã mở bài khác. mat-vi-tri: chèn tại chỗ nhưng khối đích đã bị xóa.
 * edited = nội dung đã đổi từ lúc hỏi AI (vẫn chèn được; "Thay toàn bộ" phải nói rõ phần sửa đó cũng bị thay).
 */
export function checkDraftTarget(snap: DraftSnapshot, now: { postId: string; items: Keyed[] }, placement: Placement): StaleCheck {
  if (snap.postId !== now.postId) return { ok: false, reason: 'bai-khac' };
  if (placement === 'tai-cho' && (!snap.target || !now.items.some(i => i.key === snap.target))) return { ok: false, reason: 'mat-vi-tri' };
  return { ok: true, edited: serializeBlocks(now.items.map(i => i.b)) !== snap.body };
}

/* ---------------------------------------------------------------------------- Dàn ý */
/** Các phần "## Đề mục" của dàn ý (phần trước đề mục đầu tiên đi kèm phần đầu). */
const sections = (s: string) => s.trim() ? s.trim().split(/\n(?=##\s)/).map(x => x.trim()).filter(Boolean) : [];
const headOf = (sec: string) => fold(/^#{2,3}\s+(.+)$/m.exec(sec)?.[1] || sec.split('\n')[0]);

/** thay: dàn ý mới thay hẳn. bo-sung: giữ dàn ý cũ, chỉ thêm phần có đề mục chưa có. */
export function mergeOutline(old: string, fresh: string, mode: 'thay' | 'bo-sung'): string {
  if (mode === 'thay' || !old.trim()) return fresh.trim();
  const have = new Set(sections(old).map(headOf));
  const add = sections(fresh).filter(x => !have.has(headOf(x)));
  return add.length ? `${old.trim()}\n\n${add.join('\n\n')}` : old.trim();
}

/* ----------------------------------------------------------------------- Kiểm chứng */
export function mergeChecks(old: Brief['checks'], list: string[], max = 40): Brief['checks'] {
  const out = [...old];
  for (const t of list) { const v = t.trim(); if (v && !out.some(c => fold(c.text) === fold(v))) out.push({ text: v, done: false }); }
  return out.slice(0, max);
}
/** Chỗ "[cần …]" trong bài (bản dán từ ChatGPT không có danh sách kiểm chứng riêng). */
export function needMarks(blocks: ArticleBlock[]): string[] {
  const all = serializeBlocks(blocks);
  return [...new Set([...all.matchAll(/\[cần [^\]]+\]/gi)].map(m => `Cần bổ sung: ${m[0].slice(1, -1)}`))].slice(0, 20);
}
