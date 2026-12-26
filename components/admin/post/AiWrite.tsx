'use client';
/**
 * "Nhờ AI viết": một hộp thoại cho mọi cách tạo bản nháp bài.
 *  1. Từ thông tin gốc: chữ HOẶC một link (Facebook / trang web) + ảnh đính kèm (poster, ảnh sự kiện) → AI viết.
 *  2. Theo chủ đề: chủ đề + mô tả ngắn → AI viết bản nháp, chỗ thiếu dữ liệu ghi [cần xác minh: …].
 *  3. Dùng bài từ ChatGPT: chép prompt → dán câu trả lời (không gọi máy chủ; dùng được cả khi chưa bật AI).
 * Nhập → Tạo bản nháp (Hủy dừng yêu cầu) → Xem bản nháp → Đưa vào bài (chèn tại chỗ / cuối bài / thay toàn bộ, MỘT bước hoàn tác).
 *  - Chụp bài lúc hỏi AI (mã bài, nội dung, vị trí chèn); nhận kết quả mà bài đã khác / vị trí đã mất → không áp dụng, vẫn xem và sao chép được.
 *  - Tiêu đề, tóm tắt, danh mục, SEO, nguồn: chỉ tích sẵn trường còn trống (lib/post-ai-apply.ts).
 *  - Ảnh đính kèm chỉ gửi cho AI đọc; chỉ tải lên thư viện khi người viết chọn "Đặt vào chỗ ảnh…".
 *  - "Cần kiểm chứng" được lưu vào brief.checks khi đưa vào bài.
 * Máy chủ: app/api/admin/post-import (lib/post-ai-draft.ts). Phần thuần: lib/post-ai-source.ts, lib/post-ai-apply.ts, lib/post-chatgpt.ts.
 */
import { Check, ChevronDown, ClipboardPaste, Copy, ImageIcon, Loader2, Paperclip, RotateCcw, Sparkles, Undo2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CTA_KINDS, isEmptyBlock, ratioLabel, serializeBlocks, type ArticleBlock, type CtaKind } from '@/lib/article';
import { topicChoices, usedTags } from '@/lib/blog-taxonomy';
import type { Post, SiteData } from '@/lib/content';
import { can } from '@/lib/permissions';
import { applyFieldOffers, checkDraftTarget, defaultPicks, fieldOffers, mergeChecks, needMarks, snapshotDoc, type DraftSnapshot, type FieldKey, type Placement } from '@/lib/post-ai-apply';
import { DRAFT_LIMITS, SOURCE_IMAGE, WRITE_STYLES, base64Bytes, detectSource, emptyOptions, type DraftOptions } from '@/lib/post-ai-source';
import { buildChatgptPrompt, parseChatgptArticle } from '@/lib/post-chatgpt';
import { checkPost } from '@/lib/post-check';
import { placeBlocks } from '@/lib/post-templates';
import { csrfToken } from '../../adminData';
import { ArticleBlocks } from '../../site/ArticleBlocks';
import { uploadMedia } from '../../upload-media';
import { ActionMenu, Button, Modal, useConfirm } from '../kit';
import { useAdminUser } from '../ui';
import { toItems, type Doc, type PostDoc } from './usePostDoc';

export type AiWriteMode = 'source' | 'topic' | 'chatgpt';
type Step = 'nhap' | 'dang' | 'xem' | 'xong';
type Pic = { id: string; file: File; blob: Blob; url: string; mime: string; data: string; up: '' | 'dang' | 'loi'; src: string; err: string };
type Draft = {
  id: string; from: 'ai' | 'chatgpt'; title: string; excerpt: string; seoTitle: string; seoDescription: string; topicId: string; tags: string[]; keyword: string;
  blocks: ArticleBlock[]; checks: string[]; sourceName: string; sourceUrl: string; photos: string[]; tips: string[];
};
type Done = { doc: Doc | null; where: Placement; filled: string[]; checks: number };

const AI_OFF = 'Trợ lý AI chưa được bật. Bạn vẫn có thể tự viết hoặc dùng ChatGPT.';
const MAX_ORIGINAL = 15 * 1024 * 1024, MAX_EDGE = 1600;
const WHERE: Record<Placement, string> = { 'tai-cho': 'tại vị trí đang chọn', cuoi: 'vào cuối bài', thay: 'thay toàn bộ nội dung' };
let seq = 0;
const uid = () => `aw${Date.now().toString(36)}${(seq++).toString(36)}`;

function toBase64(blob: Blob): Promise<string> {
  return new Promise((ok, bad) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => bad(r.error); r.readAsDataURL(blob); });
}
/** Thu nhỏ ảnh còn cạnh dài 1600 px (JPEG) trước khi gửi cho AI; ảnh nhỏ giữ nguyên. */
async function shrink(file: File): Promise<{ blob: Blob; mime: string }> {
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size <= 1_500_000) { bmp.close(); return { blob: file, mime: file.type }; }
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bmp.width * k)); c.height = Math.max(1, Math.round(bmp.height * k));
    const g = c.getContext('2d');
    if (!g) { bmp.close(); return { blob: file, mime: file.type }; }
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
    const blob = await new Promise<Blob | null>(r => c.toBlob(r, 'image/jpeg', 0.85));
    return blob ? { blob, mime: 'image/jpeg' } : { blob: file, mime: file.type };
  } catch { return { blob: file, mime: file.type }; }
}

/** Kết quả máy chủ → bản nháp. Thiếu tiêu đề / khối → null (không báo "thành công"). */
function readDraft(v: Record<string, unknown>): Draft | null {
  const str = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '');
  const list = (k: string) => (Array.isArray(v[k]) ? (v[k] as unknown[]).filter((x): x is string => typeof x === 'string') : []);
  if (v.ok !== true || !str('title') || !Array.isArray(v.blocks) || !v.blocks.length) return null;
  return {
    id: uid(), from: 'ai', title: str('title'), excerpt: str('excerpt'), seoTitle: str('seoTitle'), seoDescription: str('seoDescription'), topicId: str('topicId'),
    tags: list('tags'), keyword: str('keyword'), blocks: v.blocks as ArticleBlock[], checks: list('checks'), sourceName: str('sourceName'), sourceUrl: str('sourceUrl'),
    photos: Array.isArray(v.photos) ? (v.photos as unknown[]).map(x => (typeof x === 'string' ? x : '')) : [], tips: []
  };
}
const isSlot = (b: ArticleBlock): b is Extract<ArticleBlock, { t: 'images' }> => b.t === 'images' && !b.images.length;

/** Bản nháp hiển thị dễ đọc; chỗ đặt ảnh hiện rõ khung (kích thước) và ảnh đã chọn cho chỗ đó. */
function DraftBody({ blocks, pics, assign }: { blocks: ArticleBlock[]; pics: Pic[]; assign: Record<number, string> }) {
  const parts: ({ k: 'text'; list: ArticleBlock[] } | { k: 'slot'; b: Extract<ArticleBlock, { t: 'images' }>; n: number })[] = [];
  let n = 0;
  for (const b of blocks) {
    if (isSlot(b)) { parts.push({ k: 'slot', b, n: ++n }); continue; }
    const last = parts[parts.length - 1];
    if (last?.k === 'text') last.list.push(b); else parts.push({ k: 'text', list: [b] });
  }
  return <div className="pe-aw__doc pe-render">{parts.map((x, i) => {
    if (x.k === 'text') return <ArticleBlocks key={i} blocks={x.list} />;
    const pic = pics.find(p => p.id === assign[x.n]);
    return (
      <div key={i} className={`pe-aw__slot${pic ? ' has-pic' : ''}`}>
        {pic ? <img src={pic.url} alt="" /> : <ImageIcon size={18} aria-hidden="true" />}
        <span><b>Chỗ ảnh {x.n}</b>{x.b.ratio && <em> · {ratioLabel(x.b.ratio)}</em>}<br /><small>{x.b.hint}</small>{pic && <small className="pe-aw__slot-pic"> — dùng ảnh đính kèm{pic.up === 'dang' ? ' (đang tải lên…)' : ''}</small>}</span>
      </div>
    );
  })}</div>;
}

export function AiWriteDialog({ open, onOpenChange, s, data, mode, activeKey = null }: {
  open: boolean; onOpenChange: (o: boolean) => void; s: PostDoc; data: SiteData; mode?: AiWriteMode; activeKey?: string | null;
}) {
  const user = useAdminUser(), confirm = useConfirm();
  const canEdit = can(user.role, 'content.draft');
  const cats = useMemo(() => topicChoices(data).filter(t => t.published), [data]);
  const tags = useMemo(() => usedTags(data).slice(0, 25), [data]);
  const topicName = (id: string) => data.topics?.find(t => t.id === id)?.name || id;

  const [ready, setReady] = useState<boolean | null>(null);
  const [tab, setTab] = useState<AiWriteMode>('source'), [step, setStep] = useState<Step>('nhap');
  const [input, setInput] = useState(''), [pasted, setPasted] = useState(''), [need, setNeed] = useState('');
  const [topic, setTopic] = useState(''), [brief, setBriefText] = useState('');
  const [opts, setOpts] = useState<DraftOptions>(emptyOptions), [more, setMore] = useState(false);
  const [pics, setPics] = useState<Pic[]>([]), [picErr, setPicErr] = useState('');
  const [gpt, setGpt] = useState(''), [showPrompt, setShowPrompt] = useState(false), [copied, setCopied] = useState(false);
  const [error, setError] = useState(''), [since, setSince] = useState(0), [, tick] = useState(0);
  const [draft, setDraft] = useState<Draft | null>(null), [snap, setSnap] = useState<DraftSnapshot | null>(null);
  const [picked, setPicked] = useState<Set<FieldKey>>(new Set()), [assign, setAssign] = useState<Record<number, string>>({});
  const [done, setDone] = useState<Done | null>(null), [note, setNote] = useState('');
  const ctl = useRef<AbortController | null>(null), fileIn = useRef<HTMLInputElement>(null), replaceId = useRef(''), retarget = useRef(false);
  const picsRef = useRef(pics); picsRef.current = pics;

  useEffect(() => () => { ctl.current?.abort(); picsRef.current.forEach(p => URL.revokeObjectURL(p.url)); }, []);
  useEffect(() => { if (step !== 'dang') return; const t = setInterval(() => tick(v => v + 1), 1000); return () => clearInterval(t); }, [step]);
  // Mở hộp thoại: kiểm tra AI một lần, chọn đúng thẻ, lấy lại vị trí chèn nếu người viết vừa bấm "Chọn vị trí khác"
  useEffect(() => {
    if (!open) return;
    if (ready === null) fetch('/api/admin/post-ai/', { cache: 'no-store' }).then(r => r.json()).then(v => setReady(!!v.ready)).catch(() => setReady(false));
    if (mode) setTab(mode);
    if (step === 'xong') { setStep('nhap'); setDraft(null); setDone(null); setAssign({}); }
    if (!opts.topicId && s.post?.topicId) setOpts(o => ({ ...o, topicId: s.post!.topicId || '' }));
    if (retarget.current && snap) {
      retarget.current = false;
      const cur = s.current();
      setSnap({ ...snap, target: activeKey && cur?.items.some(i => i.key === activeKey) ? activeKey : null });
    }
    // Chỉ chạy lúc mở
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  useEffect(() => { if (ready === false && !mode) setTab(t => (t === 'chatgpt' ? t : 'chatgpt')); }, [ready, mode]);

  const cur = s.current();
  const live = !!s.live;
  const empty = !cur?.items.some(i => !isEmptyBlock(i.b));
  const src = detectSource(input);
  const prompt = useMemo(() => buildChatgptPrompt({ topics: cats, tags, topic: topic || s.brief.topic, keyword: opts.keyword || s.brief.keyword }), [cats, tags, topic, opts.keyword, s.brief.topic, s.brief.keyword]);
  const offers = useMemo(() => (draft && s.post ? fieldOffers(s.post, draft, { live, topicName }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [draft, s.post, live]);
  const findings = useMemo(() => {
    if (!draft || !s.post) return [];
    const p: Post = { ...s.post, ...applyFieldOffers(s.post, draft, picked, live), format: 2, body: serializeBlocks(draft.blocks) };
    return checkPost(p, data, { ...s.brief, keyword: s.brief.keyword || draft.keyword });
  }, [draft, s.post, s.brief, picked, live, data]);
  const stops = findings.filter(f => f.level === 'chan'), tips = findings.filter(f => f.level === 'goi-y');
  const slotCount = draft?.blocks.filter(isSlot).length || 0;

  function close(o: boolean) {
    if (!o && step === 'dang') { ctl.current?.abort(); ctl.current = null; setStep(draft ? 'xem' : 'nhap'); }
    onOpenChange(o);
  }

  /* ------------------------------------------------------------ Ảnh đính kèm */
  async function addFiles(list: FileList | null) {
    const files = [...(list || [])], rid = replaceId.current;
    replaceId.current = '';
    if (fileIn.current) fileIn.current.value = '';
    if (!files.length) return;
    setPicErr('');
    const room = rid ? 1 : SOURCE_IMAGE.max - picsRef.current.length;
    if (room <= 0) { setPicErr(`Tối đa ${SOURCE_IMAGE.max} ảnh.`); return; }
    const out: Pic[] = [];
    for (const file of files.slice(0, room)) {
      if (!(SOURCE_IMAGE.types as readonly string[]).includes(file.type)) { setPicErr('Chỉ nhận ảnh JPEG, PNG hoặc WebP.'); continue; }
      if (file.size > MAX_ORIGINAL) { setPicErr('Ảnh quá lớn (tối đa 15 MB trước khi thu nhỏ).'); continue; }
      const { blob, mime } = await shrink(file), data64 = await toBase64(blob).catch(() => '');
      if (!data64 || base64Bytes(data64) > SOURCE_IMAGE.bytes) { setPicErr('Ảnh sau khi thu nhỏ vẫn lớn hơn 4 MB. Chọn ảnh khác.'); continue; }
      out.push({ id: uid(), file, blob, url: URL.createObjectURL(blob), mime, data: data64, up: '', src: '', err: '' });
    }
    if (files.length > room && !rid) setPicErr(`Tối đa ${SOURCE_IMAGE.max} ảnh; đã bỏ bớt ảnh thừa.`);
    if (!out.length) return;
    setPics(l => {
      if (rid) { const old = l.find(p => p.id === rid); if (old) URL.revokeObjectURL(old.url); return l.map(p => (p.id === rid ? { ...out[0], id: rid } : p)); }
      return [...l, ...out].slice(0, SOURCE_IMAGE.max);
    });
    if (rid) setAssign(a => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== rid)));
  }
  function removePic(id: string) {
    setPics(l => { const p = l.find(x => x.id === id); if (p) URL.revokeObjectURL(p.url); return l.filter(x => x.id !== id); });
    setAssign(a => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== id)));
  }
  /** "Đặt vào chỗ ảnh…": tải ảnh lên thư viện ngay lúc chọn (chỉ ảnh người viết muốn dùng). */
  async function place(slot: number, id: string) {
    const draftId = draft?.id, pic = picsRef.current.find(p => p.id === id);
    if (!pic) return;
    setAssign(a => ({ ...Object.fromEntries(Object.entries(a).filter(([, v]) => v !== id)), [slot]: id }));
    if (pic.src || pic.up === 'dang') return;
    setPics(l => l.map(p => (p.id === id ? { ...p, up: 'dang', err: '' } : p)));
    try {
      const file = pic.file.size <= 6 * 1024 * 1024 ? pic.file : new File([pic.blob], 'anh-dinh-kem.jpg', { type: pic.mime });
      const url = await uploadMedia(file);
      setPics(l => l.map(p => (p.id === id ? { ...p, up: '', src: url } : p)));
    } catch (e) {
      setPics(l => l.map(p => (p.id === id ? { ...p, up: 'loi', err: e instanceof Error ? e.message : 'Không tải được ảnh.' } : p)));
      if (draftId === draft?.id) setAssign(a => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== id)));
    }
  }

  /* ------------------------------------------------------------ Tạo bản nháp */
  function start(d: Draft) {
    const c = s.current();
    setDraft(d); setAssign({}); setDone(null); setError(''); setNote('');
    setPicked(new Set(c ? defaultPicks(fieldOffers(c.post, d, { live: !!s.live, topicName })) : []));
    setStep('xem');
  }
  async function generate() {
    const c = s.current();
    if (!c || tab === 'chatgpt') return;
    const shot = snapshotDoc(c.post.id, c.items, activeKey);
    ctl.current?.abort();
    const me = new AbortController(); ctl.current = me;
    setError(''); setSince(Date.now()); setStep('dang');
    try {
      const body = tab === 'topic'
        ? { mode: 'topic', topic: topic.trim(), brief: brief.trim(), options: opts, post: c.post }
        : { mode: 'source', input: input.trim(), pasted: need ? pasted.trim() : '', images: pics.map(p => ({ mime: p.mime, data: p.data })), options: opts, post: c.post };
      const r = await fetch('/api/admin/post-import/', { method: 'POST', cache: 'no-store', signal: me.signal, headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify(body) });
      const v = await r.json().catch(() => ({})) as Record<string, unknown>;
      if (me.signal.aborted) return;
      if (v.needText === true) { setNeed(typeof v.message === 'string' ? v.message : 'Hãy copy nội dung và dán vào ô bên dưới.'); setStep('nhap'); return; }
      if (r.status === 503 && v.off) { setReady(false); setError(AI_OFF); setStep(draft ? 'xem' : 'nhap'); return; }
      const d = r.ok ? readDraft(v) : null;
      if (!d) {
        setError(r.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại ở tab khác rồi bấm Thử lại.' : r.status === 403 && !v.error ? 'Phiên làm việc không hợp lệ. Tải lại trang rồi thử lại.' : typeof v.error === 'string' ? v.error : `Máy chủ báo lỗi ${r.status}. Bấm Thử lại.`);
        setStep('nhap'); return;
      }
      setSnap(shot); start(d);
    } catch {
      if (me.signal.aborted) return;
      setError('Không kết nối được máy chủ. Kiểm tra mạng rồi bấm Thử lại.'); setStep('nhap');
    } finally { if (ctl.current === me) ctl.current = null; }
  }
  function cancel() { ctl.current?.abort(); ctl.current = null; setStep('nhap'); }
  function readGpt() {
    const c = s.current();
    if (!c) return;
    const r = parseChatgptArticle(gpt, cats);
    if (!r.ok) { setError(r.error); return; }
    const a = r.article;
    setSnap(snapshotDoc(c.post.id, c.items, activeKey));
    start({
      id: uid(), from: 'chatgpt', title: a.title, excerpt: a.excerpt, seoTitle: a.seoTitle, seoDescription: a.seoDescription, topicId: a.topicId, tags: a.tags, keyword: a.keyword,
      blocks: a.blocks, checks: [...needMarks(a.blocks), ...(a.category && !a.topicId ? [`Danh mục ChatGPT ghi “${a.category}” không khớp danh mục nào; hãy chọn ở Thiết lập.`] : [])],
      sourceName: a.sourceName, sourceUrl: a.sourceUrl, photos: [], tips: a.images
    });
  }
  async function copyPrompt() {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Trình duyệt không cho chép tự động. Bấm Ctrl + C để chép prompt:', prompt); }
  }
  function copyDraft() {
    if (!draft) return;
    void navigator.clipboard?.writeText(`# ${draft.title}\n\n${serializeBlocks(draft.blocks)}`).then(() => setNote('Đã sao chép bản nháp.'), () => setNote('Trình duyệt không cho sao chép tự động.'));
  }

  /* ------------------------------------------------------------ Đưa vào bài */
  const stale = draft && snap && cur ? (snap.postId !== cur.post.id ? 'bai-khac' : snap.target && !cur.items.some(i => i.key === snap.target) ? 'mat-vi-tri' : '') : '';
  const target = !stale && snap?.target ? snap.target : null;
  const uploading = Object.values(assign).some(id => pics.find(p => p.id === id)?.up === 'dang');

  async function apply(where: Placement) {
    const c0 = s.current();
    if (!draft || !snap || !c0 || !canEdit) return;
    const first = checkDraftTarget(snap, { postId: c0.post.id, items: c0.items }, where);
    if (!first.ok) { setNote(first.reason === 'bai-khac' ? 'Trình soạn đang mở bài khác nên không đưa bản nháp vào được.' : 'Khối đã chọn lúc hỏi AI không còn trong bài.'); return; }
    const isEmpty = !c0.items.some(i => !isEmptyBlock(i.b));
    if (!isEmpty && where === 'thay') {
      const n = c0.items.filter(i => !isEmptyBlock(i.b)).length;
      const ok = await confirm({
        title: 'Thay toàn bộ nội dung bài?', tone: 'danger', confirmLabel: 'Thay toàn bộ',
        body: `${n} khối nội dung đang có (đoạn văn, đề mục, ảnh, bảng…) sẽ được thay bằng bản nháp.${first.edited ? ' Phần bạn sửa trong lúc chờ AI cũng bị thay.' : ''} Tiêu đề và thông tin bài chỉ đổi ở các trường bạn đã tích. Bấm Hoàn tác (Ctrl + Z) để lấy lại.`
      });
      if (!ok) return;
    }
    const c = s.current();
    if (!c) return;
    const again = checkDraftTarget(snap, { postId: c.post.id, items: c.items }, where);
    if (!again.ok) { setNote('Bài đã thay đổi trong lúc xác nhận. Chọn lại vị trí.'); return; }
    // Ảnh đính kèm đã tải lên → đặt vào đúng chỗ ảnh đã chọn
    let n = 0;
    const blocks = draft.blocks.map((b): ArticleBlock => {
      if (!isSlot(b)) return b;
      const pic = pics.find(p => p.id === assign[++n]);
      if (!pic?.src) return b;
      const i = pics.indexOf(pic);
      return { ...b, images: [{ src: pic.src, alt: draft.photos[i] || b.hint || '', caption: '' }] };
    });
    const r = placeBlocks(c.items, toItems(structuredClone(blocks)), where, snap.target || '');
    const patch = applyFieldOffers(c.post, draft, picked, !!s.live);
    s.commitDoc({ ...c, post: { ...c.post, ...patch }, items: r.items, touched: true });
    const doc = s.current();
    const checks = mergeChecks(s.brief.checks, draft.checks);
    const fresh = checks.length - s.brief.checks.length;
    s.setBrief({ checks, ...(draft.keyword && !s.brief.keyword.trim() ? { keyword: draft.keyword } : {}) });
    const filled = offers.filter(o => picked.has(o.key) && (o.key === 'source' ? 'sourceName' in patch : o.key in patch)).map(o => o.label.toLowerCase());
    setDone({ doc, where: r.where, filled, checks: fresh });
    setStep('xong');
  }
  function chooseOther() { retarget.current = true; setNote(''); onOpenChange(false); }
  const canUndo = !!done?.doc && s.current() === done.doc;

  /* ------------------------------------------------------------ Giao diện */
  const off = ready === false;
  const opt = (k: keyof DraftOptions, v: string) => setOpts(o => ({ ...o, [k]: v }));
  const optionsUi = (
    <>
      <div className="pe-aw__opts">
        <label>Danh mục<select value={opts.topicId} onChange={e => opt('topicId', e.target.value)}><option value="">Để AI chọn</option>{cats.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        <label>Lời kêu gọi hành động<select value={opts.cta} onChange={e => opt('cta', e.target.value as CtaKind | '')}><option value="">Để AI chọn</option>{(Object.keys(CTA_KINDS) as CtaKind[]).map(k => <option key={k} value={k}>{CTA_KINDS[k].name}</option>)}</select></label>
      </div>
      <button type="button" className="pe-link pe-aw__more" aria-expanded={more} onClick={() => setMore(v => !v)}><ChevronDown size={14} className={more ? 'is-open' : undefined} aria-hidden="true" /> Tùy chỉnh thêm</button>
      {more && <div className="pe-aw__opts">
        <label>Người đọc<input value={opts.audience} maxLength={DRAFT_LIMITS.option} placeholder="Ví dụ: chủ phòng yoga nhỏ" onChange={e => opt('audience', e.target.value)} /></label>
        <label>Giọng văn<input value={opts.tone} maxLength={DRAFT_LIMITS.option} placeholder="Để trống = giọng DANAVA" onChange={e => opt('tone', e.target.value)} /></label>
        <label>Từ khóa chính<input value={opts.keyword} maxLength={120} placeholder="Cụm người đọc hay tìm" onChange={e => opt('keyword', e.target.value)} /></label>
        <label>Mục tiêu<input value={opts.goal} maxLength={DRAFT_LIMITS.option} placeholder="Đọc xong người đọc làm gì" onChange={e => opt('goal', e.target.value)} /></label>
        <label>Cách viết<select value={opts.style} onChange={e => opt('style', e.target.value)}><option value="">Để AI chọn</option>{WRITE_STYLES.map(x => <option key={x} value={x}>{x}</option>)}</select></label>
      </div>}
    </>
  );
  const srcHint = src.kind === 'facebook' ? (src.error ? <span className="pe-err">{src.error}</span> : 'Link Facebook: máy chủ đọc bài công khai; bị chặn thì bạn dán chữ ngay tại đây.')
    : src.kind === 'url' ? 'Link trang web: máy chủ đọc phần chữ của trang.'
    : `${input.trim().length.toLocaleString('vi-VN')} / ${DRAFT_LIMITS.text.toLocaleString('vi-VN')} ký tự`;
  const canGo = canEdit && !off && (tab === 'topic' ? topic.trim().length >= 5
    : (src.kind === 'text' && (src.text.length >= DRAFT_LIMITS.minText || pics.length > 0)) || (src.kind === 'url') || (src.kind === 'facebook' && !src.error) || (src.kind === 'empty' && pics.length > 0) || (!!need && pasted.trim().length >= DRAFT_LIMITS.minText));

  const title = step === 'xong' ? 'Đã đưa bản nháp vào bài' : step === 'xem' ? 'Xem bản nháp' : 'Nhờ AI viết';
  const footer = step === 'nhap' ? <>
    {draft && <Button variant="ghost" onClick={() => setStep('xem')}>Xem bản nháp trước</Button>}
    <Button variant="ghost" onClick={() => close(false)}>Đóng</Button>
    {tab === 'chatgpt'
      ? <Button variant="primary" disabled={!gpt.trim() || !canEdit} onClick={readGpt}><ClipboardPaste size={16} /> Đọc bài từ ChatGPT</Button>
      : <Button variant="primary" disabled={!canGo} onClick={() => void generate()}>{error ? <><RotateCcw size={16} /> Thử lại</> : <><Sparkles size={16} /> Tạo bản nháp</>}</Button>}
  </> : step === 'dang' ? <Button variant="ghost" onClick={cancel}>Hủy</Button>
    : step === 'xem' && draft ? <>
      <Button variant="ghost" onClick={() => { setError(''); setStep('nhap'); }}>Sửa thông tin</Button>
      {draft.from === 'ai' && <Button variant="ghost" disabled={!canEdit || off} onClick={() => void generate()}><RotateCcw size={16} /> Viết lại</Button>}
      <Button variant="ghost" onClick={copyDraft}><Copy size={16} /> Sao chép</Button>
      {stale === 'bai-khac' ? null : empty
        ? <Button variant="primary" disabled={!canEdit || uploading} onClick={() => void apply('thay')}>Đưa vào bài</Button>
        : <>
          {target && <Button variant="primary" disabled={!canEdit || uploading} onClick={() => void apply('tai-cho')}>Chèn tại vị trí đang chọn</Button>}
          <Button variant={target ? 'secondary' : 'primary'} disabled={!canEdit || uploading} onClick={() => void apply('cuoi')}>Thêm cuối bài</Button>
          <Button variant="secondary" disabled={!canEdit || uploading} onClick={() => void apply('thay')}>Thay toàn bộ…</Button>
        </>}
    </> : <>
      {canUndo && <Button variant="ghost" onClick={() => { s.undo(); setDone(null); setStep('xem'); }}><Undo2 size={16} /> Hoàn tác</Button>}
      <Button variant="primary" onClick={() => close(false)}>Xong</Button>
    </>;

  return (
    <Modal open={open} onOpenChange={close} size="lg" title={title} footer={footer}
      description={step === 'xem' ? 'Đọc kỹ trước khi đưa vào bài. Chỗ “[cần xác minh: …]” là thông tin còn thiếu. Không có gì được đăng tự động.'
        : step === 'xong' ? 'Bài chưa đăng lên website. Chọn ảnh cho các chỗ ảnh, điền chỗ “[cần xác minh: …]”, rồi Lưu nháp hoặc Xuất bản.' : undefined}>
      <div className="pe-aw">
        {step === 'nhap' && <>
          <div className="pe-aw__tabs" role="tablist" aria-label="Cách tạo bản nháp">
            {([['source', 'Từ thông tin gốc'], ['topic', 'Theo chủ đề'], ['chatgpt', 'Dùng bài từ ChatGPT']] as const).map(([id, label]) => (
              <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'is-on' : undefined} onClick={() => { setTab(id); setError(''); }}>{label}</button>
            ))}
          </div>
          {off && tab !== 'chatgpt' && <p className="pe-aw__off" role="status">{AI_OFF} <button type="button" className="pe-link" onClick={() => setTab('chatgpt')}>Dùng ChatGPT</button></p>}

          {tab === 'source' && <div className="pe-aw__form">
            <label className="pe-aw__label">Thông tin gốc
              <textarea rows={7} value={input} maxLength={DRAFT_LIMITS.text} autoFocus placeholder="Dán nội dung sự kiện, bài Facebook, ghi chú… hoặc một link (Facebook, trang web)."
                onChange={e => { setInput(e.target.value); setError(''); if (need && !['url', 'facebook'].includes(detectSource(e.target.value).kind)) setNeed(''); }} />
            </label>
            <small className="field-note">{srcHint}</small>
            {need && <div className="pe-aw__need">
              <p className="pe-info" role="status">{need}</p>
              <label className="pe-aw__label">Nội dung bài
                <textarea rows={8} value={pasted} maxLength={DRAFT_LIMITS.text} autoFocus placeholder="Mở bài, bấm “Xem thêm”, bôi đen toàn bộ chữ, Ctrl + C rồi dán vào đây." onChange={e => { setPasted(e.target.value); setError(''); }} />
              </label>
              <small className="field-note">{pasted.trim().length.toLocaleString('vi-VN')} / {DRAFT_LIMITS.text.toLocaleString('vi-VN')} ký tự. Link vẫn được ghi làm nguồn bài.</small>
            </div>}
            <div className="pe-aw__pics">
              <Button size="sm" disabled={pics.length >= SOURCE_IMAGE.max} onClick={() => { replaceId.current = ''; fileIn.current?.click(); }}><Paperclip size={14} /> Đính kèm ảnh</Button>
              <small>Poster, ảnh sự kiện… JPEG, PNG, WebP; tối đa {SOURCE_IMAGE.max} ảnh. Ảnh chỉ gửi cho AI đọc, không tự chèn vào bài.</small>
              <input ref={fileIn} hidden type="file" multiple accept={SOURCE_IMAGE.types.join(',')} onChange={e => void addFiles(e.target.files)} />
              {pics.length > 0 && <ul>{pics.map((p, i) => (
                <li key={p.id}>
                  <img src={p.url} alt={`Ảnh đính kèm ${i + 1}`} />
                  <span><button type="button" className="pe-link" onClick={() => { replaceId.current = p.id; fileIn.current?.click(); }}>Thay</button>
                    <button type="button" className="pe-mini" aria-label={`Bỏ ảnh ${i + 1}`} onClick={() => removePic(p.id)}><X size={14} /></button></span>
                </li>
              ))}</ul>}
              {picErr && <p className="pe-err" role="alert">{picErr}</p>}
            </div>
            {optionsUi}
          </div>}

          {tab === 'topic' && <div className="pe-aw__form">
            <label className="pe-aw__label">Chủ đề<input value={topic} maxLength={DRAFT_LIMITS.topic} autoFocus placeholder="Ví dụ: cách giữ chân hội viên phòng yoga sau 3 tháng đầu" onChange={e => { setTopic(e.target.value); setError(''); }} /></label>
            <label className="pe-aw__label">Mô tả ngắn<textarea rows={4} value={brief} maxLength={DRAFT_LIMITS.brief} placeholder="Ý chính muốn nói, dữ liệu thật đang có. Phần nào thiếu, AI sẽ ghi [cần xác minh: …]." onChange={e => setBriefText(e.target.value)} /></label>
            {optionsUi}
          </div>}

          {tab === 'chatgpt' && <div className="pe-aw__form">
            <ol className="pe-guide">
              <li>Bấm <b>Sao chép prompt</b>, mở ChatGPT, dán prompt và gửi kèm ảnh, bài Facebook hoặc thông tin sự kiện.</li>
              <li>Bấm nút <b>Sao chép</b> dưới câu trả lời của ChatGPT (đừng bôi đen), rồi dán vào ô bên dưới.</li>
            </ol>
            <div className="pe-row">
              <Button size="sm" variant="secondary" onClick={() => void copyPrompt()}>{copied ? <><Check size={14} /> Đã chép</> : <><Copy size={14} /> Sao chép prompt</>}</Button>
              <button type="button" className="pe-link" aria-expanded={showPrompt} onClick={() => setShowPrompt(v => !v)}><ChevronDown size={14} className={showPrompt ? 'is-open' : undefined} aria-hidden="true" /> {showPrompt ? 'Ẩn prompt' : 'Xem prompt'}</button>
            </div>
            {showPrompt && <textarea className="pe-gpt__prompt" readOnly rows={10} value={prompt} aria-label="Prompt cho ChatGPT" onFocus={e => e.currentTarget.select()} />}
            <label className="pe-aw__label">Câu trả lời của ChatGPT
              <textarea className="pe-aw__mono" rows={10} value={gpt} placeholder={'TIÊU ĐỀ: …\nTÓM TẮT: …\n…\n---NỘI DUNG---\n…'} onChange={e => { setGpt(e.target.value); setError(''); }} />
            </label>
          </div>}
          {error && <p className="pe-err" role="alert">{error}</p>}
        </>}

        {step === 'dang' && <div className="pe-aw__busy" role="status" aria-live="polite">
          <Loader2 size={20} className="pe-spin" aria-hidden="true" />
          <span>AI đang viết bản nháp… {Math.round((Date.now() - since) / 1000)} giây. Thường mất 20–60 giây.</span>
        </div>}

        {step === 'xem' && draft && <div className="pe-aw__view">
          {error && <p className="pe-err" role="alert">{error}</p>}
          {note && <p className="pe-info" role="status">{note}</p>}
          {stale === 'bai-khac' && <div className="pe-banner is-warn" role="alert"><span>Trình soạn đang mở bài khác với bài lúc hỏi AI, nên bản nháp không được đưa vào. Bạn vẫn có thể sao chép.</span><Button size="sm" variant="secondary" onClick={copyDraft}><Copy size={14} /> Sao chép</Button></div>}
          {stale === 'mat-vi-tri' && <div className="pe-banner is-warn" role="status"><span>Khối bạn chọn lúc hỏi AI đã bị xóa nên không chèn tại chỗ được.</span><Button size="sm" variant="secondary" onClick={chooseOther}>Chọn vị trí khác</Button><Button size="sm" variant="ghost" onClick={copyDraft}><Copy size={14} /> Sao chép</Button></div>}
          {!stale && !empty && !target && <p className="field-note">Muốn chèn vào giữa bài? <button type="button" className="pe-link" onClick={chooseOther}>Chọn vị trí trong bài</button> rồi mở lại “Nhờ AI viết”.</p>}
          <div className="pe-aw__cols">
            <article className="pe-aw__main">
              <h3>{draft.title}</h3>
              {draft.excerpt && <p className="pe-aw__lead">{draft.excerpt}</p>}
              <DraftBody blocks={draft.blocks} pics={pics} assign={assign} />
            </article>
            <aside className="pe-aw__side">
              {offers.length > 0 && <fieldset className="pe-aw__box">
                <legend>Thông tin bài</legend>
                <small>Chỉ tích sẵn ô còn trống. Ô bạn đã điền giữ nguyên trừ khi bạn tích.</small>
                {offers.map(o => (
                  <label key={o.key} className="pe-aw__field">
                    <input type="checkbox" checked={picked.has(o.key)} onChange={e => setPicked(p => { const n = new Set(p); if (e.target.checked) n.add(o.key); else n.delete(o.key); return n; })} />
                    <span><b>{o.label}</b>{o.now && <s>{o.now}</s>}<span>{o.next}</span></span>
                  </label>
                ))}
              </fieldset>}
              <div className="pe-aw__box">
                <b>Kiểm tra: {stops.length} lỗi chặn, {tips.length} gợi ý</b>
                {findings.length > 0 && <details><summary>Xem danh sách</summary><ul>{findings.map(f => <li key={f.id}>{f.level === 'chan' ? 'Chặn: ' : ''}{f.text}</li>)}</ul></details>}
                <small>Chấm trên bản nháp. Thêm ảnh bìa và ảnh vào chỗ ảnh sẽ hết các gợi ý về ảnh.</small>
              </div>
              {draft.checks.length > 0 && <div className="pe-aw__box">
                <b>Cần kiểm chứng ({draft.checks.length})</b>
                <ul>{draft.checks.map((c, i) => <li key={i}>{c}</li>)}</ul>
                <small>Được lưu vào mục “Cần kiểm chứng” khi đưa vào bài.</small>
              </div>}
              {pics.length > 0 && draft.from === 'ai' && <div className="pe-aw__box">
                <b>Ảnh đính kèm</b>
                <small>{slotCount ? 'Chọn chỗ ảnh cho ảnh muốn dùng; ảnh chỉ tải lên thư viện khi bạn chọn.' : 'Bản nháp không có chỗ ảnh.'}</small>
                <ul className="pe-aw__picuse">{pics.map((p, i) => {
                  const at = Object.entries(assign).find(([, v]) => v === p.id)?.[0];
                  return (
                    <li key={p.id}>
                      <img src={p.url} alt={draft.photos[i] || `Ảnh đính kèm ${i + 1}`} />
                      <span>
                        {p.up === 'dang' ? <small>Đang tải lên…</small> : p.up === 'loi' ? <small className="pe-err">{p.err}</small> : at ? <small>Ở chỗ ảnh {at}</small> : <small>Chưa dùng</small>}
                        {slotCount > 0 && <ActionMenu align="start" label={`Đặt ảnh ${i + 1} vào chỗ ảnh`} trigger={<button type="button" className="pe-link" disabled={!canEdit}>Đặt vào chỗ ảnh…</button>}
                          actions={[
                            ...draft.blocks.filter(isSlot).map((b, j) => ({ label: `Chỗ ảnh ${j + 1}: ${(b.hint || '').slice(0, 48)}`, onSelect: () => void place(j + 1, p.id) })),
                            { label: 'Không dùng ảnh này', hidden: !at, onSelect: () => setAssign(a => Object.fromEntries(Object.entries(a).filter(([, v]) => v !== p.id))) }
                          ]} />}
                      </span>
                    </li>
                  );
                })}</ul>
              </div>}
              {draft.tips.length > 0 && <div className="pe-aw__box"><b>ChatGPT gợi ý ảnh</b><ul>{draft.tips.map((t, i) => <li key={i}>{t}</li>)}</ul><small>Gợi ý này không được đưa vào bài.</small></div>}
            </aside>
          </div>
        </div>}

        {step === 'xong' && done && <div className="pe-gpt__done">
          <p className="pe-info"><Check size={14} /> Đã đưa bản nháp {WHERE[done.where]}{done.filled.length ? `; điền: ${done.filled.join(', ')}` : ''}.</p>
          {done.checks > 0 && <p className="field-note">Đã thêm {done.checks} mục vào “Cần kiểm chứng”.</p>}
          <p className="field-note">Bấm vào từng <b>chỗ ảnh</b> trong bài để chọn ảnh đúng khung ghi sẵn, chọn ảnh bìa ở <b>Thiết lập</b>.</p>
        </div>}
      </div>
    </Modal>
  );
}
