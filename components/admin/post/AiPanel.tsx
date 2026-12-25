'use client';
/**
 * Tab Trợ lý AI: thông tin bài → góc viết, tiêu đề → dàn ý → viết từng phần hoặc cả bài → SEO → cần kiểm chứng,
 * và các thao tác trên đoạn đang chọn (menu AI ở thanh công cụ).
 * Mọi kết quả là đề xuất: xem trước, áp dụng, hoàn tác. Đoạn gốc đã đổi trong lúc chờ thì không cho thay thế.
 */
import { Check, CheckCheck, Copy, Link2, Plus, Sparkles, Undo2, Wand2, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { parseBlocks, plainBody, serializeBlocks, type ArticleBlock } from '@/lib/article';
import type { Post, Topic } from '@/lib/content';
import { AI_OPS, type AiAngles, type AiBody, type AiChecks, type AiMeta, type AiOutline, type AiSource, type AiTask } from '@/lib/post-ai-types';
import { fold, slugOf, type Brief } from '@/lib/post-check';
import { POST_TEMPLATES } from '@/lib/post-templates';
import { csrfToken } from '../../adminData';
import { ArticleBlocks } from '../../site/ArticleBlocks';
import { Button } from '../kit';
import { ChatGptBox } from './ChatGptBox';
import { toItems, type Doc, type Item, type PostDoc } from './usePostDoc';
export { AI_OPS };

export type AiAsk = { op: string; key: string; sel: { start: number; end: number } | null; n: number };
type Target = { keys: string[]; sel: { start: number; end: number } | null; text: string };
type Suggestion = { title: string; body: string; checks: string[]; target: Target | null; mode: 'thay' | 'them' | 'cuoi' };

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
  const own = items.filter(x => t.keys.includes(x.key));
  if (own.length !== t.keys.length) return '\u0000';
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

export function AiPanel({ s, ask, canEdit, topics = [], cats = [], tags = [] }: { s: PostDoc; ask: AiAsk | null; canEdit: boolean; topics?: Topic[]; cats?: Topic[]; tags?: string[] }) {
  const [ready, setReady] = useState<boolean | null>(null);
  const [run, setRun] = useState<{ what: string; since: number } | null>(null), [, tick] = useState(0);
  const [error, setError] = useState(''), [info, setInfo] = useState('');
  const [sug, setSug] = useState<Suggestion | null>(null), [applied, setApplied] = useState<Doc | null>(null);
  const [angles, setAngles] = useState<AiAngles['angles']>([]), [meta, setMeta] = useState<AiMeta | null>(null), [missing, setMissing] = useState<string[]>([]);
  const [src, setSrc] = useState(''), [filled, setFilled] = useState<Doc | null>(null);
  const ctl = useRef<AbortController | null>(null), top = useRef<HTMLDivElement>(null), lastMeta = useRef<AiMeta | null>(null);
  const { brief, setBrief } = s, post = s.post!;

  useEffect(() => { fetch('/api/admin/post-ai/', { cache: 'no-store' }).then(r => r.json()).then(v => setReady(!!v.ready)).catch(() => setReady(false)); return () => ctl.current?.abort(); }, []);
  useEffect(() => { if (!run) return; const t = setInterval(() => tick(v => v + 1), 1000); return () => clearInterval(t); }, [run]);

  async function call<T>(what: string, task: AiTask, extra: Record<string, unknown> = {}): Promise<T | null> {
    ctl.current?.abort();
    const me = new AbortController(); ctl.current = me;
    setRun({ what, since: Date.now() }); setError(''); setInfo('');
    try {
      const r = await fetch('/api/admin/post-ai/', { method: 'POST', signal: me.signal, headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ task, post, brief, ...extra }) });
      const v = await r.json().catch(() => ({}));
      if (me.signal.aborted) return null;
      if (!r.ok) throw Error(v.error || 'Trợ lý AI chưa trả lời được. Bài của bạn không bị ảnh hưởng.');
      return v as T;
    } catch (e) {
      if (!me.signal.aborted) setError(e instanceof TypeError ? 'Mất kết nối khi gọi AI. Bài của bạn không bị ảnh hưởng.' : (e as Error).message);
      return null;
    } finally { if (ctl.current === me) { ctl.current = null; setRun(null); } }
  }
  const addChecks = (list: string[]) => {
    const old = s.brief.checks, fresh = list.filter(t => t && !old.some(c => fold(c.text) === fold(t)));
    if (fresh.length) setBrief({ checks: [...old, ...fresh.map(text => ({ text, done: false }))].slice(0, 40) });
    return fresh.length;
  };

  /* ----------------------------------------------- Thao tác trên đoạn chọn */
  useEffect(() => {
    if (!ask || !ready) return;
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
      next = [...items.slice(0, last + 1), ...toItems(blocks), ...items.slice(last + 1)];
    } else {
      if (textOf(items, t) !== t.text) return; // đoạn đã đổi: không ghi đè chữ mới
      const first = items.findIndex(x => x.key === t.keys[0]), b = items[first].b;
      if (t.sel && b.t === 'p') {
        const pre = b.text.slice(0, t.sel.start), post = b.text.slice(t.sel.end);
        if (blocks.length === 1 && blocks[0].t === 'p') next = items.map((x, i) => (i === first ? { key: x.key, b: { t: 'p', text: pre + (blocks[0] as { text: string }).text + post } } : x));
        else next = [...items.slice(0, first), ...toItems([...(pre.trim() ? [{ t: 'p' as const, text: pre.trim() }] : []), ...blocks, ...(post.trim() ? [{ t: 'p' as const, text: post.trim() }] : [])]), ...items.slice(first + 1)];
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

  /* ------------------------------------------------------------- Các bước */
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
    s.edit({ title, ...(!s.live && /^bai-viet-[0-9a-f]{6,}$/.test(post.slug) ? { slug: slugOf(title) } : {}) });
    setBrief({ angle });
    setInfo('Đã dùng tiêu đề này. Bấm Hoàn tác (Ctrl + Z) để quay lại.');
  }
  function putLink(l: AiMeta['links'][number]) {
    const next = linkItems(s.current()!.items, l.anchor, l.path);
    if (next) s.setItems(() => next);
    setInfo(next ? `Đã gắn liên kết tới ${l.path}.` : 'Không tìm thấy đúng cụm chữ này trong bài. Bôi đen chữ muốn gắn rồi bấm nút liên kết.');
    if (next) setMeta(m => m && { ...m, links: m.links.filter(x => x !== l) });
  }
  /**
   * Áp dụng mọi gợi ý trong MỘT bước hoàn tác. keep = giữ ô người viết đã tự điền (nút "AI điền giúp");
   * không keep = thay bằng gợi ý (nút "Dùng tất cả"). Danh mục và tiêu đề đã có luôn được giữ khi keep.
   */
  function applyMeta(m: AiMeta, keep: boolean) {
    const doc = s.current();
    if (!doc) return;
    const p = doc.post, patch: Partial<Post> = {}, done: string[] = [];
    const put = (k: 'title' | 'topicId' | 'excerpt' | 'seoTitle' | 'seoDescription', label: string) => {
      const v = m[k];
      if (!v || p[k] === v || (keep && String(p[k] || '').trim())) return;
      patch[k] = v; done.push(label);
    };
    put('title', 'tiêu đề'); put('topicId', 'danh mục'); put('excerpt', 'tóm tắt'); put('seoTitle', 'tiêu đề tìm kiếm'); put('seoDescription', 'mô tả tìm kiếm');
    if (patch.title && !s.live && /^bai-viet-[0-9a-f]{6,}$/.test(p.slug)) patch.slug = slugOf(patch.title);
    const tags = [...new Set([...(p.tags || []), ...m.tags])].slice(0, 20);
    if (tags.length > (p.tags || []).length) { patch.tags = tags; done.push('thẻ'); }
    let items = doc.items, links = 0;
    const left: AiMeta['links'] = [];
    for (const l of m.links) { const next = linkItems(items, l.anchor, l.path); if (next) { items = next; links++; } else left.push(l); }
    if (links) done.push(`${links} liên kết`);
    lastMeta.current = m;
    setMeta({ ...m, links: left });
    if (!done.length) { setFilled(null); setInfo('Các ô đã có nội dung nên không thay đổi gì. Muốn thay bằng gợi ý, mở bước 5 và bấm “Dùng tất cả”.'); return; }
    s.commitDoc({ ...doc, post: { ...p, ...patch }, items, touched: doc.touched || items !== doc.items });
    setFilled(s.current());
    setInfo(`Đã điền: ${done.join(', ')}. Xem lại ở tab SEO và Thiết lập rồi bấm Xuất bản.`);
  }
  const fillAll = () => void call<AiMeta>('AI đang đọc bài và điền thông tin', 'seo').then(r => r && applyMeta(r, true));
  const short = plainBody(post).trim().length < 80;
  const topicName = (id: string) => topics.find(t => t.id === id)?.name || id;

  const off = !canEdit || !ready || !!run;
  if (ready === null) return <p className="field-note" role="status">Đang kiểm tra trợ lý AI…</p>;
  return (
    <div className="pe-panel pe-ai" ref={top}>
      {!ready && <div className="pe-banner is-info"><span><b>Trợ lý AI: chưa cấu hình.</b> Máy chủ chưa có khóa Gemini (GEMINI_API_KEY). Bạn vẫn soạn, lưu và đăng bài bình thường.</span></div>}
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
              {sug.mode !== 'cuoi' && sug.target && <Button size="sm" variant={sug.mode === 'them' ? 'primary' : 'secondary'} onClick={() => apply(sug.target!.keys.every(k => s.doc!.items.some(x => x.key === k)) ? 'them' : 'cuoi')}>Chèn bên dưới</Button>}
              {sug.mode === 'cuoi' && <Button size="sm" variant="primary" onClick={() => apply('cuoi')}>Đưa vào cuối bài</Button>}
              <button type="button" className="pe-link" onClick={() => void navigator.clipboard?.writeText(sug.body).then(() => setInfo('Đã chép.'), () => setInfo('Trình duyệt không cho chép tự động.'))}><Copy size={14} /> Chép</button>
            </>}
          </footer>
        </section>
      )}

      {/* Không cần khóa Gemini: người viết dùng ChatGPT của họ rồi dán bài về */}
      <ChatGptBox s={s} canEdit={canEdit} topics={cats} tags={tags} />

      <section className="pe-quick" aria-label="Điền nhanh bằng AI">
        <b><Wand2 size={16} aria-hidden="true" /> Đăng bài trong 4 bước</b>
        <ol className="pe-guide">
          <li><b>Viết nội dung</b> ở khung bên trái. Bấm <b>“Thêm nội dung”</b> để chèn đề mục, ảnh, danh sách. Bài tự lưu khi bạn gõ.</li>
          <li><b>Bấm “AI điền giúp”</b> bên dưới. AI đọc bài rồi điền tiêu đề (nếu trống), danh mục, tóm tắt, SEO, thẻ và liên kết. Ô bạn đã tự điền được giữ nguyên.</li>
          <li><b>Chọn ảnh bìa</b> ở tab <b>Thiết lập</b> (AI không chọn ảnh). Tab <b>SEO</b> nhắc những gì còn thiếu.</li>
          <li>Bấm <b>Xem trước</b> để đọc lại, rồi <b>Xuất bản</b>. Chưa muốn đăng thì bấm <b>Lưu nháp</b>.</li>
        </ol>
        <div className="pe-row">
          <Button variant="primary" disabled={off || short} onClick={fillAll}><Sparkles size={16} /> AI điền giúp</Button>
          {filled && s.current() === filled && <Button size="sm" variant="secondary" onClick={() => { s.undo(); setFilled(null); if (lastMeta.current) setMeta(lastMeta.current); setInfo('Đã hoàn tác phần AI vừa điền. Các gợi ý vẫn còn ở bước 5.'); }}><Undo2 size={14} /> Hoàn tác</Button>}
        </div>
        {ready && short && <small>Viết ít nhất vài câu (khoảng 80 ký tự) để AI hiểu bài.</small>}
      </section>

      <p className="field-note"><b>Mẹo:</b> muốn AI viết lại, rút gọn hay mở rộng một đoạn: bấm vào đoạn đó (hoặc vào đề mục để lấy cả phần) rồi bấm nút <b>AI</b> trên thanh công cụ. Kết quả hiện ở đây để bạn chọn thay hay chèn.</p>

      <p className="field-note"><b>Chưa có nội dung, muốn AI viết nháp?</b> Làm lần lượt các bước 1 → 4 bên dưới. Nếu bạn tự viết bài thì bỏ qua, chỉ cần nút “AI điền giúp” ở trên.</p>
      <Step n={1} title="Thông tin bài">
        <p className="field-note">Chỉ bắt buộc ô <b>Chủ đề</b>. Điền càng nhiều dữ liệu thật, AI càng viết sát. Có link bài tham khảo thì dán vào ô Nguồn rồi bấm Đọc.</p>
        <label>Khung bài<select value={brief.template} onChange={e => setBrief({ template: e.target.value })}><option value="">Không theo khung</option>{POST_TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
        {FIELDS.map(([k, label, hint, area]) => <label key={k}>{label}{area ? <textarea rows={k === 'facts' ? 5 : 2} maxLength={k === 'facts' ? 8000 : 600} placeholder={hint} value={brief[k] as string} onChange={e => setBrief({ [k]: e.target.value })} /> : <input maxLength={300} placeholder={hint} value={brief[k] as string} onChange={e => setBrief({ [k]: e.target.value })} />}</label>)}
        <label>Nhu cầu tìm kiếm<select value={brief.intent} onChange={e => setBrief({ intent: e.target.value })}>{INTENTS.map(x => <option key={x} value={x}>{x || 'Chưa xác định'}</option>)}</select></label>
        <div className="pe-sources">
          <label htmlFor="pe-src">Nguồn tham khảo</label>
          <div className="pe-row"><input id="pe-src" value={src} maxLength={500} placeholder="https://…" onChange={e => setSrc(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void readSource(); } }} /><Button size="sm" disabled={!canEdit || !!run || !src.trim()} onClick={() => void readSource()}><Plus size={14} /> Đọc</Button></div>
          <ul>{brief.sources.map(x => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title || x.url}</a><small>{x.readAt ? `Đã đọc ${new Date(x.readAt).toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' })}, ${(x.excerpt || '').length.toLocaleString('vi-VN')} ký tự` : 'Chưa đọc'}</small><button type="button" className="pe-mini" aria-label={`Bỏ nguồn ${x.title}`} onClick={() => setBrief({ sources: brief.sources.filter(y => y.url !== x.url) })}><X size={13} /></button></li>)}</ul>
        </div>
      </Step>

      <Step n={2} title="Góc viết và tiêu đề">
        <p className="field-note">AI đề xuất 3 hướng viết. Bấm vào một tiêu đề để dùng luôn cho bài.</p>
        <Button size="sm" disabled={off || !brief.topic.trim()} onClick={() => void call<AiAngles>('Tìm góc viết', 'goc').then(r => r && setAngles(r.angles))}><Sparkles size={14} /> Gợi ý 3 góc viết</Button>
        {angles.map(a => (
          <div key={a.angle} className={`pe-angle${brief.angle === a.angle ? ' is-on' : ''}`}>
            <b>{a.angle}</b><p>{a.adds}</p>
            <ul>{a.titles.map(t => <li key={t}><button type="button" className="pe-link" onClick={() => applyTitle(t, a.angle)}>{t}</button></li>)}</ul>
          </div>
        ))}
        <label>Góc viết đã chọn<textarea rows={2} maxLength={500} value={brief.angle} onChange={e => setBrief({ angle: e.target.value })} /></label>
      </Step>

      <Step n={3} title="Dàn ý">
        <p className="field-note">AI lập khung các phần. Bạn sửa, xóa, thêm ý trong ô bên dưới trước khi cho AI viết.</p>
        <Button size="sm" disabled={off || !brief.topic.trim()} onClick={() => void call<AiOutline>('Lập dàn ý', 'dan-y').then(r => { if (!r) return; setBrief({ outline: s.brief.outline.trim() ? `${s.brief.outline.trim()}\n\n${r.outline}` : r.outline }); setMissing(r.missing); setInfo(r.gain ? `Bài này giúp người đọc: ${r.gain}` : ''); })}><Sparkles size={14} /> Lập dàn ý</Button>
        <label>Sửa dàn ý trước khi viết<textarea rows={10} maxLength={8000} value={brief.outline} placeholder={'## Đề mục\n- ý sẽ viết'} onChange={e => setBrief({ outline: e.target.value })} /></label>
        {missing.length > 0 && <div className="pe-findings"><b>Còn thiếu dữ liệu</b><ul>{missing.map(m => <li key={m}>{m}</li>)}</ul><small>Bổ sung vào ô “Dữ liệu thật và ghi chú”.</small></div>}
      </Step>

      <Step n={4} title="Viết">
        <p className="field-note">Viết từng phần để dễ kiểm soát, hoặc viết nháp cả bài. Kết quả hiện ở đầu khung này, bấm để đưa vào bài.</p>
        {!parts.length && <p className="field-note">Cần dàn ý có ít nhất một dòng “## Đề mục”.</p>}
        <ul className="pe-parts">{parts.map((h, i) => <li key={i + h}><span>{h}</span><Button size="sm" disabled={off} onClick={() => void writePart(h)}>Viết phần này</Button></li>)}</ul>
        {parts.length > 0 && <Button size="sm" disabled={off} onClick={() => void writeAll()}><Sparkles size={14} /> Viết nháp cả bài</Button>}
      </Step>

      <Step n={5} title="Tóm tắt, SEO, thẻ, liên kết">
        <p className="field-note">Giống nút “AI điền giúp” nhưng cho bạn xem trước từng gợi ý. Bấm <b>Dùng</b> từng mục, hoặc <b>Dùng tất cả</b> (thay cả ô đã điền).</p>
        <Button size="sm" disabled={off} onClick={() => void call<AiMeta>('Gợi ý SEO', 'seo').then(r => r && setMeta(r))}><Sparkles size={14} /> Gợi ý từ nội dung bài</Button>
        {meta && <div className="pe-meta">
          <Button size="sm" variant="primary" disabled={!canEdit} onClick={() => applyMeta(meta, false)}><CheckCheck size={14} /> Dùng tất cả</Button>
          {meta.title && <div><small>Tiêu đề bài</small><p>{meta.title}</p><Button size="sm" disabled={post.title === meta.title} onClick={() => applyTitle(meta.title, brief.angle)}>{post.title === meta.title ? 'Đã dùng' : 'Dùng'}</Button></div>}
          {meta.topicId && <div><small>Danh mục</small><p>{topicName(meta.topicId)}</p><Button size="sm" disabled={post.topicId === meta.topicId} onClick={() => s.edit({ topicId: meta.topicId })}>{post.topicId === meta.topicId ? 'Đã dùng' : 'Dùng'}</Button></div>}
          {([['excerpt', 'Tóm tắt'], ['seoTitle', 'Tiêu đề tìm kiếm'], ['seoDescription', 'Mô tả tìm kiếm']] as const).filter(([k]) => meta[k]).map(([k, label]) => <div key={k}><small>{label}</small><p>{meta[k]}</p><Button size="sm" disabled={post[k] === meta[k]} onClick={() => s.edit({ [k]: meta[k] })}>{post[k] === meta[k] ? 'Đã dùng' : 'Dùng'}</Button></div>)}
          {meta.tags.length > 0 && <div><small>Thẻ</small><p>{meta.tags.join(', ')}</p><Button size="sm" disabled={meta.tags.every(t => post.tags?.includes(t))} onClick={() => s.edit({ tags: [...new Set([...(post.tags || []), ...meta.tags])].slice(0, 20) })}>Thêm thẻ</Button></div>}
          {meta.links.map(l => <div key={l.path + l.anchor}><small>Liên kết tới {l.label}</small><p>Gắn vào “{l.anchor}”. {l.why}</p><Button size="sm" onClick={() => putLink(l)}><Link2 size={14} /> Gắn</Button></div>)}
        </div>}
      </Step>

      <Step n={6} title={`Cần kiểm chứng${brief.checks.length ? ` (${brief.checks.filter(c => !c.done).length})` : ''}`} open={brief.checks.some(c => !c.done)}>
        <Button size="sm" disabled={off} onClick={() => void call<AiChecks>('Rà khẳng định cần kiểm chứng', 'kiem-chung').then(r => { if (r) setInfo(`Đã thêm ${addChecks(r.checks)} mục cần kiểm chứng.`); })}><Sparkles size={14} /> Rà cả bài</Button>
        <p className="field-note">AI chỉ ra chỗ cần xem lại, không xác nhận đúng hay sai. Đánh dấu sau khi bạn đã tự đối chiếu.</p>
        <ul className="pe-checks">{brief.checks.map((c, i) => <li key={c.text}><label><input type="checkbox" checked={c.done} onChange={e => setBrief({ checks: brief.checks.map((x, j) => (j === i ? { ...x, done: e.target.checked } : x)) })} /> <span>{c.text}</span></label><button type="button" className="pe-mini" aria-label="Bỏ mục này" onClick={() => setBrief({ checks: brief.checks.filter((_, j) => j !== i) })}><X size={13} /></button></li>)}</ul>
      </Step>
    </div>
  );
}

function Step({ n, title, children, open = false }: { n: number; title: string; children: ReactNode; open?: boolean }) {
  return <details className="pe-step" open={open || undefined}><summary><span>{n}</span>{title}</summary><div>{children}</div></details>;
}
