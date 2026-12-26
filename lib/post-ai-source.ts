/**
 * "Nhờ AI viết" (trình soạn bài): phần thuần dùng chung trình duyệt, máy chủ và kiểm thử. Không gọi mạng, không dùng module Node.
 *  - parseFacebookUrl / isFacebookHost: chỉ nhận link https của Facebook; bỏ tham số theo dõi (chuyển từ lib/post-facebook.ts).
 *  - detectSource: ô "Thông tin gốc" nhận chữ HOẶC một link → biết là chữ, link Facebook hay link trang khác.
 *  - readSourceImages: ảnh đính kèm (poster, ảnh sự kiện) gửi kèm cho AI đọc: tối đa 4 ảnh, mỗi ảnh ≤ 4 MB, JPEG/PNG/WebP,
 *    kiểm tra đúng chữ ký tệp (không tin loại tệp trình duyệt khai).
 *  - readDraftInput: kiểm tra yêu cầu gửi lên app/api/admin/post-import (chuỗi = câu báo lỗi).
 */
import { CTA_KINDS, type CtaKind } from './article.ts';
import { POST_SOURCE_URL } from './content.ts';

/* ------------------------------------------------------------------ Link Facebook */
const FB_HOSTS = new Set(['facebook.com', 'www.facebook.com', 'm.facebook.com', 'web.facebook.com', 'mbasic.facebook.com', 'fb.watch', 'fb.me']);
export const isFacebookHost = (host: string) => FB_HOSTS.has(host.toLowerCase().replace(/\.$/, ''));
/** Tham số cần để mở đúng bài (permalink.php, photo.php, watch…); mọi tham số khác (fbclid, utm_*, __cft__, mibextid…) bị bỏ. */
const KEEP_PARAMS = new Set(['story_fbid', 'id', 'v', 'fbid', 'set']);

export type FbUrl = { ok: true; url: string } | { ok: false; error: string };
export function parseFacebookUrl(input: unknown): FbUrl {
  const raw = typeof input === 'string' ? input.trim() : '';
  if (!raw) return { ok: false, error: 'Hãy dán link bài viết Facebook.' };
  if (raw.length > 600) return { ok: false, error: 'Link quá dài. Hãy chép lại link bài viết (nút Chia sẻ → Sao chép liên kết).' };
  let u: URL;
  try { u = new URL(raw); } catch { return { ok: false, error: 'Link không hợp lệ. Link phải bắt đầu bằng https://' }; }
  if (u.protocol !== 'https:') return { ok: false, error: 'Chỉ nhận link bắt đầu bằng https:// của Facebook.' };
  if (u.username || u.password || (u.port && u.port !== '443')) return { ok: false, error: 'Link không hợp lệ.' };
  const host = u.hostname.toLowerCase().replace(/\.$/, '');
  if (!isFacebookHost(host)) return { ok: false, error: 'Đây không phải link Facebook. Chỉ nhận link từ facebook.com, fb.watch hoặc fb.me.' };
  if (u.pathname === '/' || !u.pathname) return { ok: false, error: 'Đây là link trang chủ. Hãy dán link của một bài viết cụ thể.' };
  const out = new URL(`https://${/facebook\.com$/.test(host) ? 'www.facebook.com' : host}${u.pathname}`);
  for (const [k, v] of u.searchParams) if (KEEP_PARAMS.has(k) && /^[\w.-]{1,80}$/.test(v)) out.searchParams.set(k, v);
  const url = out.href;
  if (url.length > 500 || !POST_SOURCE_URL.test(url)) return { ok: false, error: 'Link không hợp lệ.' };
  return { ok: true, url };
}

/* ------------------------------------------------------------- Nhận biết thông tin gốc */
export type SourceKind =
  | { kind: 'empty' }
  | { kind: 'text'; text: string }
  | { kind: 'url'; url: string }
  /** error ≠ '' = link Facebook nhưng không dùng được (trang chủ, http…) */
  | { kind: 'facebook'; url: string; error: string };

/**
 * Chỉ coi là link khi cả ô là MỘT địa chỉ (không có chữ khác). Chữ có kèm link ở giữa = chữ (link chỉ là một phần thông tin).
 * Thiếu https:// ("www.…", "facebook.com/…") thì tự thêm.
 */
export function detectSource(input: string): SourceKind {
  const t = (input || '').trim();
  if (!t) return { kind: 'empty' };
  if (!/^\S+$/.test(t) || !/^(https?:\/\/|www\.|(m\.|web\.|mbasic\.)?facebook\.com\/|fb\.(watch|me)\/)/i.test(t)) return { kind: 'text', text: t };
  const raw = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  let host = '';
  try { host = new URL(raw).hostname; } catch { return { kind: 'text', text: t }; }
  if (isFacebookHost(host)) { const r = parseFacebookUrl(raw); return r.ok ? { kind: 'facebook', url: r.url, error: '' } : { kind: 'facebook', url: '', error: r.error }; }
  return raw.length <= 500 && POST_SOURCE_URL.test(raw) ? { kind: 'url', url: raw } : { kind: 'text', text: t };
}

/* --------------------------------------------------------------------- Ảnh đính kèm */
export const SOURCE_IMAGE = { max: 4, bytes: 4 * 1024 * 1024, types: ['image/jpeg', 'image/png', 'image/webp'] as const };
export type SourceImage = { mime: string; data: string };
/** Số byte thật của chuỗi base64 */
export const base64Bytes = (s: string) => Math.floor((s.length * 3) / 4) - (s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0);
function magicOk(mime: string, data: string): boolean {
  let head = '';
  try { head = atob(data.slice(0, 24)); } catch { return false; }
  const b = [...head].map(c => c.charCodeAt(0));
  if (mime === 'image/jpeg') return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  if (mime === 'image/png') return b[0] === 0x89 && head.slice(1, 4) === 'PNG';
  return head.slice(0, 4) === 'RIFF' && head.slice(8, 12) === 'WEBP';
}
/** Ảnh gửi lên → danh sách hợp lệ, hoặc câu báo lỗi. */
export function readSourceImages(v: unknown): SourceImage[] | string {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v)) return 'Ảnh đính kèm không hợp lệ.';
  if (v.length > SOURCE_IMAGE.max) return `Chỉ đính kèm tối đa ${SOURCE_IMAGE.max} ảnh.`;
  const out: SourceImage[] = [];
  for (const x of v) {
    const o = x && typeof x === 'object' ? (x as Record<string, unknown>) : {};
    const mime = typeof o.mime === 'string' ? o.mime : '', data = typeof o.data === 'string' ? o.data : '';
    if (!(SOURCE_IMAGE.types as readonly string[]).includes(mime)) return 'Chỉ nhận ảnh JPEG, PNG hoặc WebP.';
    if (!data || data.length % 4 !== 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return 'Ảnh đính kèm bị lỗi. Hãy chọn lại ảnh.';
    if (base64Bytes(data) > SOURCE_IMAGE.bytes) return 'Mỗi ảnh tối đa 4 MB.';
    if (!magicOk(mime, data)) return 'Tệp đính kèm không phải ảnh JPEG, PNG hoặc WebP.';
    out.push({ mime, data });
  }
  return out;
}

/* -------------------------------------------------------------- Yêu cầu tạo bản nháp */
export const WRITE_STYLES = ['Tin sự kiện', 'Hướng dẫn từng bước', 'Chia sẻ kinh nghiệm', 'Giới thiệu giải pháp', 'Hỏi đáp'] as const;
export type DraftOptions = { topicId: string; cta: CtaKind | ''; audience: string; tone: string; keyword: string; goal: string; style: string };
export type DraftMode = 'source' | 'topic';
export type DraftInput = { mode: DraftMode; input: string; pasted: string; topic: string; brief: string; images: SourceImage[]; options: DraftOptions; post: unknown };
export const DRAFT_LIMITS = { text: 12_000, topic: 200, brief: 2000, option: 200, minText: 40 } as const;
/** Giới hạn thân yêu cầu: chữ + tối đa 4 ảnh base64 */
export const DRAFT_MAX_BODY = 400_000 + SOURCE_IMAGE.max * Math.ceil((SOURCE_IMAGE.bytes * 4) / 3) + 8192;
export const emptyOptions = (): DraftOptions => ({ topicId: '', cta: '', audience: '', tone: '', keyword: '', goal: '', style: '' });

export function readDraftInput(v: unknown): DraftInput | string {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return 'Không đọc được yêu cầu.';
  const x = v as Record<string, unknown>;
  const s = (k: string, o: Record<string, unknown> = x) => (typeof o[k] === 'string' ? (o[k] as string).replace(/\r\n?/g, '\n').trim() : '');
  // Yêu cầu dạng cũ { url, text, keyword } (Tạo bài từ link Facebook) vẫn nhận
  const legacy = x.mode === undefined;
  const mode: DraftMode = x.mode === 'topic' ? 'topic' : 'source';
  if (!legacy && x.mode !== 'source' && x.mode !== 'topic') return 'Yêu cầu không hợp lệ.';
  const input = legacy ? s('url') || s('text') : s('input');
  const pasted = legacy ? (s('url') ? s('text') : '') : s('pasted');
  const topic = s('topic'), brief = s('brief');
  if (input.length > DRAFT_LIMITS.text || pasted.length > DRAFT_LIMITS.text) return `Nội dung quá dài (tối đa ${DRAFT_LIMITS.text.toLocaleString('vi-VN')} ký tự).`;
  if (topic.length > DRAFT_LIMITS.topic) return 'Chủ đề quá dài. Viết gọn trong một câu.';
  if (brief.length > DRAFT_LIMITS.brief) return `Mô tả quá dài (tối đa ${DRAFT_LIMITS.brief.toLocaleString('vi-VN')} ký tự).`;
  const images = readSourceImages(x.images);
  if (typeof images === 'string') return images;

  const o = x.options && typeof x.options === 'object' && !Array.isArray(x.options) ? (x.options as Record<string, unknown>) : {};
  const opt = (k: string) => s(k, o).replace(/\s+/g, ' ').slice(0, DRAFT_LIMITS.option);
  const cta = opt('cta');
  const options: DraftOptions = {
    topicId: opt('topicId').slice(0, 100), cta: Object.hasOwn(CTA_KINDS, cta) ? (cta as CtaKind) : '',
    audience: opt('audience'), tone: opt('tone'), keyword: (opt('keyword') || (legacy ? s('keyword').slice(0, 120) : '')).slice(0, 120), goal: opt('goal'), style: opt('style')
  };

  if (mode === 'topic') {
    if (topic.length < 5) return 'Nhập chủ đề bài (ít nhất vài chữ).';
  } else {
    const d = detectSource(input);
    const has = images.length > 0;
    if (d.kind === 'empty' && !pasted && !has) return 'Hãy dán thông tin gốc, link bài hoặc đính kèm ảnh.';
    if (d.kind === 'facebook' && d.error && !pasted) return d.error;
    if (d.kind === 'text' && d.text.length < DRAFT_LIMITS.minText && !has && !pasted) return 'Thông tin gốc quá ngắn để viết thành bài. Dán thêm nội dung hoặc đính kèm ảnh.';
    if (pasted && pasted.length < DRAFT_LIMITS.minText && !has) return 'Nội dung dán vào quá ngắn để viết thành bài. Hãy chép toàn bộ chữ của bài.';
  }
  return { mode, input, pasted, topic, brief, images, options, post: x.post ?? null };
}
