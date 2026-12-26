'use client';
/**
 * Tab Trợ lý AI (gọn): hai việc chính ở đầu —
 *  - "Nhờ AI viết" (hộp thoại AiWriteDialog: thông tin gốc / link / ảnh, theo chủ đề, bài ChatGPT);
 *  - "Hoàn thiện thông tin bài": MỘT bộ đề xuất (tiêu đề, tóm tắt, SEO, danh mục, thẻ, liên kết nội bộ; thêm sửa chữ theo mục Kiểm tra nếu muốn),
 *    mỗi mục một ô chọn, mặc định chỉ tích trường còn trống, áp dụng trong một bước hoàn tác, không đổi đường dẫn bài đang công khai.
 * Bên dưới, thu gọn: "Viết theo dàn ý" (góc viết, dàn ý có Thay/Bổ sung, viết từng phần / cả bài), "Công cụ khác" (gợi ý chỗ ảnh, rà kiểm chứng),
 * "Cần kiểm chứng". Thao tác trên đoạn đang chọn (menu AI ở thanh công cụ) hiện đề xuất ở đầu tab, kiểm tra đoạn gốc đã đổi chưa trước khi thay.
 * Trạng thái SEO nằm ở mục Kiểm tra, không lặp ở đây.
 */
import { Check, ChevronDown, Copy, ImagePlus, Plus, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { parseBlocks, plainBody, ratioLabel, serializeBlocks, type ArticleBlock } from '@/lib/article';
import type { SiteData, Topic } from '@/lib/content';
import { applyFieldOffers, defaultPicks, fieldOffers, mergeChecks, mergeOutline, type FieldKey, type Incoming } from '@/lib/post-ai-apply';
import { AI_OPS, type AiAngles, type AiBody, type AiChecks, type AiImageSpots, type AiMeta, type AiOutline, type AiSeoFix, type AiSource, type AiTask } from '@/lib/post-ai-types';
import { fold, slugOf, type Brief, type Finding } from '@/lib/post-check';
import { insertSlots, resolveSpots, type SlotResult, type SpotTarget } from '@/lib/post-image-slots';
import { POST_TEMPLATES } from '@/lib/post-templates';
import { csrfToken } from '../../adminData';
import { ArticleBlocks } from '../../site/ArticleBlocks';
import { Button } from '../kit';
import { AiWriteDialog } from './AiWrite';
import { toItems, type Doc, type Item, type PostDoc } from './usePostDoc';
export { AI_OPS };

export type AiAsk = { op: string; key: string; sel: { start: number; end: number } | null; n: number };
type Target = { keys: string[]; sel: { start: number; end: number } | null; text: string };
type Spot = SpotTarget & { state: '' | SlotResult };
/** Sửa chữ theo mục Kiểm tra: key = khối gốc lúc hỏi (tìm theo đúng chữ cũ); state: '' chờ · ok đã áp dụng · doi khối đã đổi. */
type Fix = AiSeoFix['fixes'][number] & { key: string; state: '' | 'ok' | 'doi' };
/** Một bộ đề xuất "Hoàn thiện thông tin bài". */
type Polish = { meta: AiMeta; seo: AiSeoFix | null; fixes: Fix[]; picked: Set<FieldKey>; links: Set<number>; fixOn: Set<number>; applied: Doc | null };
type Suggestion = { title: string; body: string; checks: string[]; target: Target | null; mode: 'thay' | 'them' | 'cuoi' };
const GUIDE_KEY = 'danava.pe.ai-guide';
const AI_OFF = 'Trợ lý AI chưa được bật. Bạn vẫn có thể tự viết hoặc dùng ChatGPT.';

const FIELDS: [keyof Brief, string, string, boolean][] = [
  ['topic', 'Chủ đề', 'Ví dụ: quy trình chăm sóc hội viên sắp hết hạn', true],
  ['audience', 'Độc giả', 'Ví dụ: quản lý phòng yoga có 2–3 nhân viên', false],
  ['goal', 'Mục tiêu bài viết', 'Đọc xong họ làm được gì', false],
  ['problem', 'Vấn đề của độc giả', 'Họ đang vướng ở đâu', true],
  ['keyword', 'Từ khóa chính', 'Cụm người ta gõ khi tìm', false],
  ['keywords', 'Từ khóa phụ', 'Cách nhau bằng dấu phẩy', false],
  ['facts', 'Dữ liệu thật và ghi chú', 'Số liệu, ví dụ, quy trình thật của DANAVA. AI chỉ được dùng con số có ở đây hoặc trong nguồn.', true],
  ['cta', 'Muốn người đọc làm gì', 'Ví dụ: đăng ký dùng thử DANAVA Studio', false],
  ['tone', 'Giọng văn', 'Để trống = giọng DANAVA', false]
];
const INTENTS = ['', 'Muốn hiểu khái niệm', 'Muốn biết cách làm', 'Đang so sánh để chọn', 'Đang tìm nhà cung cấp'];

const sectionKeys = (items: Item[], key: string): string[] => {
  const i = items.findIndex(x => x.key === key), b = items[i]?.b;
  if (!b) return [];
  if (b.t !== 'h') return [key];
  let j = i + 1;
  for (; j < items.length; j++) { const n = items[j].b; if (n.t === 'h' && n.level <= b.level) break; }
  return items.slice(i, j).map(x => x.key);
};
const textOf = (items: Item[], t: Pick<Target, 'keys' | 'sel'>): string => {
  // Các khối gốc phải còn đủ, đúng thứ tự và liền nhau (chèn/chuyển khối vào giữa phần = đã đổi), nếu không "Thay" sẽ xóa nhầm khối mới
  const at = t.keys.map(k => items.findIndex(x => x.key === k));
  if (!at.length || at.some((v, i) => v < 0 || v !== at[0] + i)) return '\u0000';
  const own = at.map(i => items[i]);
  const b = own[0]?.b;
  return t.sel ? (b?.t === 'p' ? b.text.slice(t.sel.start, t.sel.end) : '\u0000') : serializeBlocks(own.map(x => x.b));
};

/** Gắn liên kết vào lần xuất hiện đầu tiên của cụm chữ (chưa nằm trong liên kết khác). null = không tìm thấy. */
function linkItems(items: Item[], anchor: string, path: string): Item[] | null {
  const key = anchor.trim();
  let done = false;
  const swap = (t: string) => { const i = done || !key ? -1 : t.indexOf(key); if (i < 0 || /\[[^\]]*$/.test(t.slice(0, i)) || /\]\([^)]*$/.test(t.slice(0, i))) return t; done = true; return `${t.slice(0, i)}[${key}](${path})${t.slice(i + key.length)}`; };
  const next = items.map((x): Item => {
    if (done) return x;
    const b = x.b;
    if (b.t === 'p' || b.t === 'note') { const text = swap(b.text); return done ? { key: x.key, b: { ...b, text } } : x; }
    if (b.t === 'ul' || b.t === 'ol' || b.t === 'check') { const list = b.items.map(swap); return done ? { key: x.key, b: { ...b, items: list } } : x; }
    return x;
  });
  return done ? next : null;
}
/** Đề xuất trường của một bộ "Hoàn thiện": gợi ý SEO trước, phần sửa theo mục Kiểm tra chỉ bổ sung trường còn thiếu. */
const incomingOf = (p: Polish): Incoming => ({
  title: p.meta.title, topicId: p.meta.topicId, tags: p.meta.tags,
  excerpt: p.meta.excerpt || p.seo?.excerpt || '', seoTitle: p.meta.seoTitle || p.seo?.seoTitle || '', seoDescription: p.meta.seoDescription || p.seo?.seoDescription || '',
  slug: p.seo?.slug || ''
});
const toggle = <T,>(set: Set<T>, v: T, on: boolean) => { const n = new Set(set); if (on) n.add(v); else n.delete(v); return n; };

export function AiPanel({ s, ask, canEdit, topics = [], findings = [], data, onAskAi, onOpenCheck, activeKey = null }: {
  s: PostDoc; ask: AiAsk | null; canEdit: boolean; topics?: Topic[];
  /** Không còn dùng (ChatGPT đã chuyển vào "Nhờ AI viết"); giữ để PostEditor cũ vẫn gọi được */
  cats?: Topic[]; tags?: string[];
  /** Kết quả checkPost của bài hiện tại: chỉ dùng để biết có gợi ý nào cần sửa chữ */
  findings?: Finding[]; goTo?: (index: number) => void;
  /** Có data mà không có onAskAi → tab tự mở hộp thoại "Nhờ AI viết" */
  data?: SiteData;
  /** Trình soạn tự mở hộp thoại "Nhờ AI viết" (một hộp thoại dùng chung cho cả trình soạn) */
  onAskAi?: () => void;
  /** Mở mục Kiểm tra (trạng thái SEO) */
  onOpenCheck?: () => void;
  /** Khối đang chọn trong bài (vị trí chèn của "Nhờ AI viết" khi tab tự mở hộp thoại) */
  activeKey?: string | null;
}) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [run, setRun] = useState<{ what: string; since: number } | null>(null), [, tick] = useState(0);
  const [error, setError] = useState(''), [info, setInfo] = useState('');
  const [sug, setSug] = useState<Suggestion | null>(null), [applied, setApplied] = useState<Doc | null>(null);
  const [angles, setAngles] = useState<AiAngles['angles']>([]), [missing, setMissing] = useState<string[]>([]);
  const [outline, setOutline] = useState<AiOutline | null>(null), [prevOutline, setPrevOutline] = useState<string | null>(null);
  const [src, setSrc] = useState('');
  const [spots, setSpots] = useState<Spot[]>([]);
  const [pol, setPol] = useState<Polish | null>(null);
  const [guide, setGuide] = useState(false), [own, setOwn] = useState(false);
  useEffect(() => { try { setGuide(localStorage.getItem(GUIDE_KEY) === '1'); } catch {} }, []);
  const toggleGuide = () => setGuide(g => { try { localStorage.setItem(GUIDE_KEY, g ? '0' : '1'); } catch {} return !g; });
  const ctl = useRef<AbortController | null>(null), top = useRef<HTMLDivElement>(null);
  const { brief, setBrief } = s, post = s.post!;
  const live = !!s.live;

  useEffect(() => { fetch('/api/admin/post-ai/', { cache: 'no-store' }).then(r => r.json()).then(v => setReady(!!v.ready)).catch(() => setReady(false)); return () => ctl.current?.abort(); }, []);
  useEffect(() => { if (!run) return; const t = setInterval(() => tick(v => v + 1), 1000); return () => clearInterval(t); }, [run]);

  async function call<T>(what: string, task: AiTask, extra: Record<string, unknown> = {}): Promise<T | null> {
    ctl.current?.abort();
    const me = new AbortController(); ctl.current = me;
    setRun({ what, since: Date.now() }); setError(''); setInfo('');
    try {
      const r = await fetch('/api/admin/post-ai/', { method: 'POST', signal: me.signal, headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ task, post: s.post || post, brief: s.brief, ...extra }) });
      const v = await r.json().catch(() => ({}));
      if (me.signal.aborted) return null;
      if (r.status === 503 && v.off) setReady(false);
      if (!r.ok) throw Error(v.error || 'Trợ lý AI chưa trả lời được. Bài của bạn không bị ảnh hưởng.');
      return v as T;
    } catch (e) {
      if (!me.signal.aborted) setError(e instanceof TypeError ? 'Mất kết nối khi gọi AI. Bài của bạn không bị ảnh hưởng.' : (e as Error).message);
      return null;
    } finally { if (ctl.current === me) { ctl.current = null; setRun(null); } }
  }
  const addChecks = (list: string[]) => {
    const old = s.brief.checks, next = mergeChecks(old, list);
    if (next.length > old.length) setBrief({ checks: next });
    return next.length - old.length;
  };

  /* ----------------------------------------------- Thao tác trên đoạn chọn */
  useEffect(() => {
    if (!ask) return;
    if (ready === false) { setError(AI_OFF); return; }
    if (!ready) return;
    const items = s.current()!.items, op = AI_OPS.find(o => o.id === ask.op)!;
    const keys = ask.sel ? [ask.key] : sectionKeys(items, ask.key), target: Target = { keys, sel: ask.sel, text: '' };
    target.text = textOf(items, target);
    setSug(null); setApplied(null);
    if (!target.text.trim() || target.text === '\u0000') { setError('Đoạn đang chọn chưa có chữ.'); return; }
    const before = serializeBlocks(items.slice(0, items.findIndex(x => x.key === keys[0])).map(x => x.b)).slice(-3000);
    top.current?.scrollIntoView({ block: 'nearest' });
    void call<AiBody & AiChecks>(op.name, 'sua', { op: op.id, passage: target.text, before }).then(r => {
      if (!r) return;
      if (op.mode === 'doc') { const n = addChecks(r.checks); setInfo(r.checks.length ? `Đã thêm ${n} mục vào “Cần kiểm chứng”.` : 'Không thấy câu nào cần bổ sung nguồn trong đoạn này. Bạn vẫn nên tự đọc lại.'); return; }
      setSug({ title: op.name, body: r.body, checks: r.checks, target, mode: op.mode === 'them' ? 'them' : 'thay' });
    });
    // Chỉ chạy khi có lệnh mới
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ask?.n, ready]);

  const stale = !!sug?.target && !applied && textOf(s.doc!.items, sug.target) !== sug.target.text;
  function apply(mode: Suggestion['mode']) {
    const doc = s.current();
    if (!sug || !doc) return;
    let blocks: ArticleBlock[] = parseBlocks(sug.body);
    const t = sug.target, items = doc.items;
    let next: Item[];
    if (mode === 'cuoi' || !t) {
      const empty = items.every(x => x.b.t === 'p' && !x.b.text.trim());
      next = [...(empty ? [] : items), ...toItems(blocks)];
    } else if (mode === 'them') {
      const last = items.findIndex(x => x.key === t.keys[t.keys.length - 1]);
      if (last < 0) { setError('Đoạn gốc không còn trong bài nên không chèn bên dưới được. Bấm “Chép” rồi dán vào chỗ muốn đặt.'); return; }
      next = [...items.slice(0, last + 1), ...toItems(blocks), ...items.slice(last + 1)];
    } else {
      if (textOf(items, t) !== t.text) return; // đoạn đã đổi: không ghi đè chữ mới
      const first = items.findIndex(x => x.key === t.keys[0]), b = items[first].b;
      if (t.sel && b.t === 'p') {
        const pre = b.text.slice(0, t.sel.start), after = b.text.slice(t.sel.end);
        if (blocks.length === 1 && blocks[0].t === 'p') next = items.map((x, i) => (i === first ? { key: x.key, b: { t: 'p', text: pre + (blocks[0] as { text: string }).text + after } } : x));
        else next = [...items.slice(0, first), ...toItems([...(pre.trim() ? [{ t: 'p' as const, text: pre.trim() }] : []), ...blocks, ...(after.trim() ? [{ t: 'p' as const, text: after.trim() }] : [])]), ...items.slice(first + 1)];
      } else {
        if (b.t === 'h' && blocks[0]?.t !== 'h') blocks = [b, ...blocks];
        next = [...items.slice(0, first), ...toItems(blocks), ...items.slice(first + t.keys.length)];
      }
    }
    s.commitDoc({ ...doc, items: next, touched: true });
    setApplied(s.current());
    addChecks(sug.checks);
  }
  const canUndoApply = !!applied && s.current() === applied;

  /* ------------------------------------------------------------- Viết theo dàn ý */
  const parts = brief.outline.split('\n').filter(l => /^##\s+\S/.test(l)).map(l => l.replace(/^##\s+/, '').trim());
  async function writePart(heading: string) {
    setSug(null); setApplied(null);
    const r = await call<AiBody>(`Viết phần “${heading}”`, 'viet-phan', { heading });
    if (!r) return;
    const items = s.current()!.items, at = items.find(x => x.b.t === 'h' && fold(x.b.text) === fold(heading));
    const keys = at ? sectionKeys(items, at.key) : [];
    setSug({ title: `Phần “${heading}”`, body: r.body, checks: r.checks, target: at ? { keys, sel: null, text: textOf(items, { keys, sel: null }) } : null, mode: at ? 'thay' : 'cuoi' });
    top.current?.scrollIntoView({ block: 'nearest' });
  }
  async function writeAll() {
    setSug(null); setApplied(null);
    const r = await call<AiBody>('Viết nháp cả bài', 'viet-bai');
    if (!r) return;
    const items = s.current()!.items, empty = items.every(x => x.b.t === 'p' && !x.b.text.trim()), keys = items.map(x => x.key);
    setSug({ title: 'Bản nháp cả bài', body: r.body, checks: r.checks, target: empty ? null : { keys, sel: null, text: textOf(items, { keys, sel: null }) }, mode: empty ? 'cuoi' : 'thay' });
    top.current?.scrollIntoView({ block: 'nearest' });
  }
  async function readSource() {
    const url = src.trim();
    if (!url) return;
    const r = await call<AiSource>('Đọc nguồn', 'nguon', { url });
    if (!r) return;
    setBrief({ sources: [...s.brief.sources.filter(x => x.url !== r.url), r].slice(-10) }); setSrc('');
  }
  function applyTitle(title: string, angle: string) {
    s.edit({ title, ...(!live && /^bai-viet-[0-9a-f]{6,}$/.test(post.slug) ? { slug: slugOf(title) } : {}) });
    setBrief({ angle });
    setInfo('Đã dùng tiêu đề này. Bấm Hoàn tác (Ctrl + Z) để quay lại.');
  }
  async function askOutline() {
    const r = await call<AiOutline>('Lập dàn ý', 'dan-y');
    if (!r) return;
    setOutline(r); setMissing(r.missing);
  }
  /** Dàn ý mới: thay hẳn hoặc chỉ bổ sung phần chưa có. Nút Hoàn tác lấy lại dàn ý cũ. */
  function takeOutline(mode: 'thay' | 'bo-sung') {
    if (!outline) return;
    const old = s.brief.outline, next = mergeOutline(old, outline.outline, mode);
    setPrevOutline(old); setBrief({ outline: next }); setOutline(null);
    setInfo(next === old.trim() ? 'Dàn ý mới không có phần nào chưa có trong dàn ý cũ.' : outline.gain ? `Bài này giúp người đọc: ${outline.gain}` : '');
  }

  /* ------------------------------------------------- Gợi ý chỗ đặt ảnh */
  async function askSpots() {
    setSpots([]);
    const asked = s.current()!.items; // khóa đề mục lấy theo bài lúc hỏi; lúc chèn kiểm tra lại
    const r = await call<AiImageSpots>('Tìm chỗ nên đặt ảnh', 'cho-anh');
    if (!r) return;
    const list = resolveSpots(asked, r.spots).map((x): Spot => ({ ...x, state: x.key ? '' : 'doi' }));
    setSpots(list);
    setInfo(list.length ? '' : 'AI không thấy chỗ nào cần thêm ảnh (các phần đã có ảnh hoặc chỗ đặt ảnh được bỏ qua).');
  }
  /** Chèn chỗ đặt ảnh ngay dưới đề mục (một bước hoàn tác cho cả lượt). Đề mục đã đổi → báo, không chèn chỗ khác. */
  function addSpots(which: Spot[]) {
    const doc = s.current();
    if (!doc || !which.length) return;
    const r = insertSlots(doc.items, which, b => toItems([b])[0]);
    if (r.results.includes('ok')) s.commitDoc({ ...doc, items: r.items, touched: true });
    setSpots(list => list.map(x => { const i = which.indexOf(x); return i < 0 ? x : { ...x, state: r.results[i] }; }));
    const ok = r.results.filter(x => x === 'ok').length, bad = r.results.filter(x => x === 'doi').length;
    setInfo(`${ok ? `Đã thêm ${ok} chỗ đặt ảnh (khung nét đứt trong bài). Bấm Hoàn tác (Ctrl + Z) nếu không cần.` : 'Không thêm chỗ ảnh nào.'}${bad ? ` ${bad} mục đã đổi nên không chèn.` : ''}`);
  }
  const headCount = (s.doc?.items || []).filter(x => x.b.t === 'h').length;

  /* ------------------------------------------------- Hoàn thiện thông tin bài (một bộ đề xuất) */
  const topicName = (id: string) => topics.find(t => t.id === id)?.name || id;
  async function polish() {
    setPol(null);
    const r = await call<AiMeta>('AI đang đọc bài để hoàn thiện thông tin', 'seo');
    if (!r) return;
    const p: Polish = { meta: r, seo: null, fixes: [], picked: new Set(), links: new Set(), fixOn: new Set(), applied: null };
    p.picked = new Set(defaultPicks(fieldOffers(s.current()!.post, incomingOf(p), { live, topicName })));
    setPol(p);
    top.current?.scrollIntoView({ block: 'nearest' });
  }
  /** Bổ sung vào CÙNG bộ đề xuất: sửa chữ đoạn / đề mục theo các gợi ý của mục Kiểm tra. */
  async function polishFixes() {
    if (!pol) return;
    const asked = s.current()!.items;
    const r = await call<AiSeoFix>('AI đang sửa theo mục Kiểm tra', 'sua-seo');
    if (!r) return;
    const taken = new Set<string>();
    const fixes = r.fixes.map((f): Fix => {
      const at = asked.find(x => !taken.has(x.key) && x.b.t === f.kind && x.b.text === f.before);
      if (at) taken.add(at.key);
      return { ...f, key: at?.key || '', state: at ? '' : 'doi' };
    });
    setPol(p => {
      if (!p) return p;
      const next: Polish = { ...p, seo: r, fixes };
      const old = new Set(fieldOffers(s.current()!.post, incomingOf(p), { live, topicName }).map(o => o.key));
      const fresh = fieldOffers(s.current()!.post, incomingOf(next), { live, topicName }).filter(o => !old.has(o.key) && o.checked).map(o => o.key);
      return { ...next, picked: new Set([...p.picked, ...fresh]) };
    });
    if (!r.findings.length) setInfo('Mục Kiểm tra không còn gợi ý nào để sửa.');
    else if (!fixes.length && !r.seoTitle && !r.seoDescription && !r.excerpt && !r.slug) setInfo('AI không có đề xuất sửa chữ. Các gợi ý còn lại cần bạn bổ sung dữ liệu thật (ảnh, nguồn, nội dung).');
  }
  const polOffers = useMemo(() => (pol && s.post ? fieldOffers(s.post, incomingOf(pol), { live, topicName }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pol, s.post, live]);
  const polCount = pol ? polOffers.filter(o => pol.picked.has(o.key)).length + pol.links.size + [...pol.fixOn].filter(i => pol.fixes[i]?.state === '').length : 0;
  /** Áp dụng mục đã chọn trong MỘT bước hoàn tác. Đoạn đã đổi từ lúc hỏi thì bỏ qua; cụm chữ không còn thì không gắn liên kết. */
  function applyPolish() {
    const doc = s.current();
    if (!doc || !pol) return;
    const patch = applyFieldOffers(doc.post, incomingOf(pol), [...pol.picked].filter(k => polOffers.some(o => o.key === k)), live);
    const res = new Map<number, 'ok' | 'doi'>();
    let items = doc.items.map(x => {
      const i = pol.fixes.findIndex((f, j) => pol.fixOn.has(j) && f.state === '' && f.key === x.key);
      if (i < 0) return x;
      const f = pol.fixes[i];
      if (x.b.t !== f.kind || x.b.text !== f.before) { res.set(i, 'doi'); return x; }
      res.set(i, 'ok');
      return { key: x.key, b: x.b.t === 'h' ? { ...x.b, text: f.text } : { t: 'p' as const, text: f.text } };
    });
    for (const i of pol.fixOn) if (pol.fixes[i]?.state === '' && !res.has(i)) res.set(i, 'doi');
    let linked = 0, missed = 0;
    for (const j of pol.links) { const l = pol.meta.links[j], next = l && linkItems(items, l.anchor, l.path); if (next) { items = next; linked++; } else missed++; }
    const fixed = [...res.values()].filter(v => v === 'ok').length, bad = res.size - fixed;
    if (!Object.keys(patch).length && !fixed && !linked) { setInfo(`Không áp dụng được mục nào.${bad || missed ? ' Các đoạn liên quan đã đổi từ lúc hỏi AI.' : ''}`); return; }
    const changedBody = fixed > 0 || linked > 0;
    s.commitDoc({ ...doc, post: { ...doc.post, ...patch }, items: changedBody ? items : doc.items, touched: doc.touched || changedBody });
    setPol({ ...pol, applied: s.current(), fixes: pol.fixes.map((f, i) => (res.has(i) ? { ...f, state: res.get(i)! } : f)), links: new Set(), fixOn: new Set() });
    setInfo(`Đã áp dụng. Bấm Hoàn tác (Ctrl + Z) để quay lại.${bad ? ` ${bad} đoạn đã đổi nên không thay.` : ''}${missed ? ` ${missed} liên kết không tìm thấy cụm chữ.` : ''}`);
  }

  const short = plainBody(post).trim().length < 80;
  const off = !canEdit || !ready || !!run;
  const askAi = onAskAi || (data ? () => setOwn(true) : undefined);
  if (ready === null) return <p className="field-note" role="status">Đang kiểm tra trợ lý AI…</p>;
  return (
    <div className="pe-panel pe-ai pe-ai2" ref={top}>
      {!ready && <div className="pe-banner is-info"><span>{AI_OFF}</span></div>}
      <div aria-live="polite">
        {run && <div className="pe-run"><Sparkles size={16} aria-hidden="true" /><span>{run.what}… {Math.round((Date.now() - run.since) / 1000)} giây. Bạn vẫn viết tiếp được.</span><button type="button" className="pe-link" onClick={() => { ctl.current?.abort(); ctl.current = null; setRun(null); }}>Hủy</button></div>}
        {error && <p className="pe-err" role="alert">{error}</p>}
        {info && <p className="pe-info">{info}</p>}
      </div>

      {sug && (
        <section className="pe-sug" aria-label={`Đề xuất: ${sug.title}`}>
          <header><b>Đề xuất: {sug.title}</b><button type="button" className="pe-mini" aria-label="Bỏ đề xuất" onClick={() => { setSug(null); setApplied(null); }}><X size={14} /></button></header>
          <div className="pe-render"><ArticleBlocks blocks={parseBlocks(sug.body)} /></div>
          {sug.checks.length > 0 && <div className="pe-findings"><b>Cần bạn kiểm chứng</b><ul>{sug.checks.map(c => <li key={c}>{c}</li>)}</ul></div>}
          {stale && sug.mode === 'thay' && <p className="pe-err" role="status">Đoạn gốc đã thay đổi từ lúc hỏi AI nên không thay thế được. Bạn có thể chèn bên dưới hoặc chép lại.</p>}
          <footer>
            {applied ? <>
              <span className="pe-info"><Check size={14} /> Đã áp dụng.</span>
              {canUndoApply ? <Button size="sm" variant="secondary" onClick={() => { s.undo(); setApplied(null); }}><Undo2 size={14} /> Hoàn tác</Button> : <small>Bài đã được sửa tiếp; dùng Ctrl + Z để lùi từng bước.</small>}
            </> : <>
              {sug.mode === 'thay' && <Button size="sm" variant="primary" disabled={stale} onClick={() => apply('thay')}>Thay đoạn gốc</Button>}
              {sug.mode !== 'cuoi' && sug.target && <Button size="sm" variant={sug.mode === 'them' ? 'primary' : 'secondary'} onClick={() => apply('them')}>Chèn bên dưới</Button>}
              {sug.mode === 'cuoi' && <Button size="sm" variant="primary" onClick={() => apply('cuoi')}>Đưa vào cuối bài</Button>}
              <button type="button" className="pe-link" onClick={() => void navigator.clipboard?.writeText(sug.body).then(() => setInfo('Đã chép.'), () => setInfo('Trình duyệt không cho chép tự động.'))}><Copy size={14} /> Chép</button>
            </>}
          </footer>
        </section>
      )}

      <section className="pe-quick pe-ai2__top" aria-label="Việc chính của trợ lý AI">
        <div className="pe-row">
          <Button variant="primary" disabled={!canEdit || !askAi} title={askAi ? undefined : 'Mở từ nút “Nhờ AI viết” của trình soạn'} onClick={() => askAi?.()}><Sparkles size={16} /> Nhờ AI viết</Button>
          <Button disabled={off || short} onClick={() => void polish()}><Wand2 size={16} /> Hoàn thiện thông tin bài</Button>
        </div>
        <small>{ready && short ? 'Viết vài câu (khoảng 80 ký tự) để AI hoàn thiện thông tin bài.' : 'Nhờ AI viết: từ thông tin gốc, link, ảnh, chủ đề hoặc bài ChatGPT.'}</small>
        <button type="button" className="pe-link pe-guide-btn" aria-expanded={guide} aria-controls="pe-ai-guide" onClick={toggleGuide}>Hướng dẫn dùng <ChevronDown size={14} className={guide ? 'is-open' : ''} aria-hidden="true" /></button>
        <div id="pe-ai-guide" hidden={!guide}>
          <ol className="pe-guide">
            <li><b>Nhờ AI viết</b> hoặc tự viết nội dung; chèn ảnh tại chỗ con trỏ.</li>
            <li><b>Hoàn thiện thông tin bài</b>: chọn mục muốn dùng rồi áp dụng.</li>
            <li>Xem mục <b>Kiểm tra</b>, chọn ảnh bìa, rồi <b>Xuất bản</b>.</li>
          </ol>
          <p className="field-note">Sửa một đoạn: bấm vào đoạn (hoặc đề mục để lấy cả phần) → nút <b>AI</b> trên thanh công cụ.</p>
        </div>
      </section>

      {pol && (
        <section className="pe-sug pe-ai2__polish" aria-label="Hoàn thiện thông tin bài">
          <header><b>Hoàn thiện thông tin bài</b><button type="button" className="pe-mini" aria-label="Bỏ đề xuất" onClick={() => setPol(null)}><X size={14} /></button></header>
          <div className="pe-ai2__rows">
            {!polOffers.length && !pol.meta.links.length && !pol.fixes.length && <p className="field-note">Không có đề xuất mới cho các trường thông tin.</p>}
            {polOffers.length > 0 && <small>Chỉ tích sẵn ô còn trống.{live ? ' Bài đang công khai: không đổi đường dẫn.' : ''}</small>}
            {polOffers.map(o => (
              <label key={o.key} className="pe-aw__field">
                <input type="checkbox" disabled={!canEdit} checked={pol.picked.has(o.key)} onChange={e => setPol({ ...pol, picked: toggle(pol.picked, o.key, e.target.checked) })} />
                <span><b>{o.label}</b>{o.now && <s>{o.now}</s>}<span>{o.next}</span></span>
              </label>
            ))}
            {pol.meta.links.map((l, j) => (
              <label key={l.path + l.anchor} className="pe-aw__field">
                <input type="checkbox" disabled={!canEdit} checked={pol.links.has(j)} onChange={e => setPol({ ...pol, links: toggle(pol.links, j, e.target.checked) })} />
                <span><b>Liên kết tới {l.label}</b><span>Gắn vào “{l.anchor}”. {l.why}</span></span>
              </label>
            ))}
            {pol.fixes.map((f, i) => (
              <label key={i + f.key} className="pe-aw__field">
                <input type="checkbox" disabled={!canEdit || f.state !== ''} checked={pol.fixOn.has(i)} onChange={e => setPol({ ...pol, fixOn: toggle(pol.fixOn, i, e.target.checked) })} />
                <span><b>{f.kind === 'h' ? 'Sửa đề mục' : 'Sửa đoạn'}{f.why ? ` — ${f.why}` : ''}</b><s>{f.before}</s><span>{f.text}</span>
                  {f.state === 'ok' && <small className="pe-info">Đã áp dụng</small>}{f.state === 'doi' && <small className="pe-err">Đoạn này đã đổi, không áp dụng được</small>}</span>
              </label>
            ))}
            {!pol.seo && <button type="button" className="pe-link" disabled={off || !findings.length} onClick={() => void polishFixes()}><Plus size={14} /> Thêm gợi ý sửa chữ theo mục Kiểm tra</button>}
          </div>
          <footer>
            <Button size="sm" variant="primary" disabled={!canEdit || !polCount} onClick={applyPolish}><Check size={14} /> Áp dụng mục đã chọn{polCount ? ` (${polCount})` : ''}</Button>
            {pol.applied && (s.current() === pol.applied
              ? <Button size="sm" variant="secondary" onClick={() => { s.undo(); setPol({ ...pol, applied: null }); setInfo('Đã hoàn tác phần vừa áp dụng.'); }}><Undo2 size={14} /> Hoàn tác</Button>
              : <small>Bài đã được sửa tiếp; dùng Ctrl + Z để lùi từng bước.</small>)}
          </footer>
        </section>
      )}

      <p className="field-note pe-ai2__check">Lỗi và gợi ý SEO nằm ở mục Kiểm tra.{onOpenCheck && <> <button type="button" className="pe-link" onClick={onOpenCheck}>Xem mục Kiểm tra</button></>}</p>

      <Step title="Viết theo dàn ý">
        <p className="field-note">Cho bài cần viết kỹ: điền thông tin, chọn góc viết, lập dàn ý rồi viết từng phần. Chỉ bắt buộc ô <b>Chủ đề</b>.</p>
        <label>Khung bài<select value={brief.template} onChange={e => setBrief({ template: e.target.value })}><option value="">Không theo khung</option>{POST_TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        {FIELDS.map(([k, label, hint, area]) => <label key={k}>{label}{area ? <textarea rows={k === 'facts' ? 5 : 2} maxLength={k === 'facts' ? 8000 : 600} placeholder={hint} value={brief[k] as string} onChange={e => setBrief({ [k]: e.target.value })} /> : <input maxLength={300} placeholder={hint} value={brief[k] as string} onChange={e => setBrief({ [k]: e.target.value })} />}</label>)}
        <label>Nhu cầu tìm kiếm<select value={brief.intent} onChange={e => setBrief({ intent: e.target.value })}>{INTENTS.map(x => <option key={x} value={x}>{x || 'Chưa xác định'}</option>)}</select></label>
        <div className="pe-sources">
          <label htmlFor="pe-src">Nguồn tham khảo</label>
          <div className="pe-row"><input id="pe-src" value={src} maxLength={500} placeholder="https://…" onChange={e => setSrc(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void readSource(); } }} /><Button size="sm" disabled={!canEdit || !!run || !src.trim()} onClick={() => void readSource()}><Plus size={14} /> Đọc</Button></div>
          <ul>{brief.sources.map(x => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title || x.url}</a><small>{x.readAt ? `Đã đọc ${new Date(x.readAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}, ${(x.excerpt || '').length.toLocaleString('vi-VN')} ký tự` : 'Chưa đọc'}</small><button type="button" className="pe-mini" aria-label={`Bỏ nguồn ${x.title}`} onClick={() => setBrief({ sources: brief.sources.filter(y => y.url !== x.url) })}><X size={13} /></button></li>)}</ul>
        </div>

        <b className="pe-ai2__sub">Góc viết và tiêu đề</b>
        <Button size="sm" disabled={off || !brief.topic.trim()} onClick={() => void call<AiAngles>('Tìm góc viết', 'goc').then(r => r && setAngles(r.angles))}><Sparkles size={14} /> Gợi ý 3 góc viết</Button>
        {angles.map(a => (
          <div key={a.angle} className={`pe-angle${brief.angle === a.angle ? ' is-on' : ''}`}>
            <b>{a.angle}</b><p>{a.adds}</p>
            <ul>{a.titles.map(t => <li key={t}><button type="button" className="pe-link" onClick={() => applyTitle(t, a.angle)}>{t}</button></li>)}</ul>
          </div>
        ))}
        <label>Góc viết đã chọn<textarea rows={2} maxLength={500} value={brief.angle} onChange={e => setBrief({ angle: e.target.value })} /></label>

        <b className="pe-ai2__sub">Dàn ý</b>
        <div className="pe-row">
          <Button size="sm" disabled={off || !brief.topic.trim()} onClick={() => void askOutline()}><Sparkles size={14} /> Lập dàn ý</Button>
          {prevOutline !== null && <Button size="sm" variant="ghost" onClick={() => { setBrief({ outline: prevOutline }); setPrevOutline(null); setInfo('Đã lấy lại dàn ý cũ.'); }}><Undo2 size={14} /> Hoàn tác dàn ý</Button>}
        </div>
        {outline && <div className="pe-sug pe-ai2__outline">
          <header><b>Dàn ý đề xuất</b><button type="button" className="pe-mini" aria-label="Bỏ dàn ý đề xuất" onClick={() => setOutline(null)}><X size={14} /></button></header>
          <pre>{outline.outline}</pre>
          <footer>
            {brief.outline.trim() ? <>
              <Button size="sm" variant="primary" onClick={() => takeOutline('thay')}>Thay dàn ý</Button>
              <Button size="sm" variant="secondary" onClick={() => takeOutline('bo-sung')}>Bổ sung phần chưa có</Button>
            </> : <Button size="sm" variant="primary" onClick={() => takeOutline('thay')}>Dùng dàn ý này</Button>}
          </footer>
        </div>}
        <label>Sửa dàn ý trước khi viết<textarea rows={8} maxLength={8000} value={brief.outline} placeholder={'## Đề mục\n- ý sẽ viết'} onChange={e => { setBrief({ outline: e.target.value }); setPrevOutline(null); }} /></label>
        {missing.length > 0 && <div className="pe-findings"><b>Còn thiếu dữ liệu</b><ul>{missing.map(m => <li key={m}>{m}</li>)}</ul><small>Bổ sung vào ô “Dữ liệu thật và ghi chú”.</small></div>}

        <b className="pe-ai2__sub">Viết</b>
        {!parts.length && <p className="field-note">Cần dàn ý có ít nhất một dòng “## Đề mục”.</p>}
        <ul className="pe-parts">{parts.map((h, i) => <li key={i + h}><span>{h}</span><Button size="sm" disabled={off} onClick={() => void writePart(h)}>Viết phần này</Button></li>)}</ul>
        {parts.length > 0 && <Button size="sm" disabled={off} onClick={() => void writeAll()}><Sparkles size={14} /> Viết nháp cả bài</Button>}
      </Step>

      <Step title="Công cụ khác">
        <b className="pe-ai2__sub"><ImagePlus size={15} aria-hidden="true" /> Gợi ý chỗ đặt ảnh</b>
        <p className="field-note">AI đọc các đề mục và chèn khung nét đứt ngay dưới đề mục; bạn chọn ảnh thật vào đó. AI không đụng ảnh đã có.</p>
        <div className="pe-row">
          <Button size="sm" disabled={off || !headCount} onClick={() => void askSpots()}><Sparkles size={14} /> Gợi ý chỗ đặt ảnh</Button>
          {spots.some(x => x.state === '') && <Button size="sm" variant="primary" disabled={!canEdit} onClick={() => addSpots(spots.filter(x => x.state === ''))}>Thêm tất cả</Button>}
        </div>
        {ready && !headCount && <small>Thêm ít nhất một đề mục (H2/H3) để AI gợi ý chỗ đặt ảnh.</small>}
        {spots.length > 0 && <ul className="pe-spots__list">{spots.map((x, i) => (
          <li key={i + x.key + x.hint}>
            <div><small>{x.afterHeading ? <>Dưới đề mục “{x.afterHeading}”</> : 'Sau đoạn mở đầu'}</small><p>{x.hint}</p><small>Khung ảnh: {ratioLabel(x.ratio)}</small></div>
            {x.state === '' ? <Button size="sm" disabled={!canEdit} onClick={() => addSpots([x])}><ImagePlus size={14} /> Thêm chỗ ảnh</Button>
              : x.state === 'ok' ? <span className="pe-info"><Check size={14} /> Đã thêm</span>
              : x.state === 'co-roi' ? <span className="pe-info">Đã có chỗ ảnh này</span>
              : <span className="pe-err">Mục này đã đổi, không chèn được</span>}
          </li>
        ))}</ul>}
        <b className="pe-ai2__sub">Rà khẳng định cần kiểm chứng</b>
        <Button size="sm" disabled={off} onClick={() => void call<AiChecks>('Rà khẳng định cần kiểm chứng', 'kiem-chung').then(r => { if (r) setInfo(`Đã thêm ${addChecks(r.checks)} mục cần kiểm chứng.`); })}><Sparkles size={14} /> Rà cả bài</Button>
      </Step>

      <Step title={`Cần kiểm chứng${brief.checks.length ? ` (${brief.checks.filter(c => !c.done).length})` : ''}`} open={brief.checks.some(c => !c.done)}>
        <p className="field-note">AI chỉ ra chỗ cần xem lại, không xác nhận đúng hay sai. Đánh dấu sau khi bạn đã tự đối chiếu.</p>
        {!brief.checks.length && <p className="field-note">Chưa có mục nào.</p>}
        <ul className="pe-checks">{brief.checks.map((c, i) => <li key={c.text}><label><input type="checkbox" checked={c.done} onChange={e => setBrief({ checks: brief.checks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)) })} /> <span>{c.text}</span></label><button type="button" className="pe-mini" aria-label="Bỏ mục này" onClick={() => setBrief({ checks: brief.checks.filter((_, j) => j !== i) })}><X size={13} /></button></li>)}</ul>
      </Step>

      {!onAskAi && data && <AiWriteDialog open={own} onOpenChange={setOwn} s={s} data={data} activeKey={activeKey} />}
    </div>
  );
}

function Step({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return <details className="pe-step" open={open || undefined}><summary>{title}</summary><div>{children}</div></details>;
}
