'use client';
/**
 * Khung "Viết bài bằng ChatGPT" (tab Trợ lý AI): chép prompt → dán vào ChatGPT kèm ảnh / bài Facebook → dán câu trả lời về.
 * Không gọi máy chủ, không gửi chữ dán vào đi đâu. Nhập bài = MỘT bước hoàn tác; bài tự lưu như khi gõ tay (usePostDoc).
 * Phần thuần (prompt, đọc câu trả lời, Markdown → khối): lib/post-chatgpt.ts.
 *
 * Kèm "Tạo bài từ link Facebook": dán link → máy chủ đọc bài công khai (bị chặn thì dán chữ) → AI viết bài có chỗ đặt ảnh ghi kích thước
 * → xem trước + chấm SEO → "Đưa vào bài" (thay toàn bộ hoặc thêm vào cuối, một bước hoàn tác). Máy chủ: app/api/admin/post-import.
 */
import { Check, ChevronDown, ClipboardPaste, Copy, ImageIcon, Link2, Loader2, MessageSquareText, RotateCcw, Undo2 } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { isEmptyBlock, ratioLabel, type ArticleBlock } from '@/lib/article';
import type { Post, Topic } from '@/lib/content';
import { buildChatgptPrompt, parseChatgptArticle } from '@/lib/post-chatgpt';
import { slugOf } from '@/lib/post-check';
import { csrfToken } from '../../adminData';
import { Button, Modal, ask } from '../kit';
import { toItems, type Doc, type PostDoc } from './usePostDoc';

type Done = { filled: string[]; kept: string[]; images: string[]; doc: Doc | null };
/** Bài nhập vào trình soạn (từ ChatGPT hoặc từ Facebook). */
type Incoming = { title: string; excerpt: string; seoTitle: string; seoDescription: string; topicId: string; tags: string[]; blocks: ArticleBlock[]; sourceName: string; sourceUrl: string };

/**
 * Đưa bài vào trình soạn như MỘT bước (hoàn tác được). Tiêu đề, tóm tắt, SEO, danh mục, nguồn chỉ điền ô còn trống; thẻ được gộp.
 * mode 'them': giữ nội dung đang có, nối bài mới vào cuối.
 */
function applyArticle(s: PostDoc, a: Incoming, mode: 'thay' | 'them'): { filled: string[]; kept: string[]; doc: Doc | null } | null {
  const doc = s.current();
  if (!doc) return null;
  const p = doc.post, patch: Partial<Post> = {}, filled: string[] = [], kept: string[] = [];
  const put = (k: 'title' | 'excerpt' | 'seoTitle' | 'seoDescription' | 'topicId', v: string, label: string) => {
    if (!v || p[k] === v) return;
    if (String(p[k] || '').trim() && !(k === 'title' && p.title === 'Bài viết mới')) { kept.push(label); return; }
    patch[k] = v; filled.push(label);
  };
  put('title', a.title, 'tiêu đề'); put('excerpt', a.excerpt, 'tóm tắt'); put('seoTitle', a.seoTitle, 'tiêu đề SEO'); put('seoDescription', a.seoDescription, 'mô tả SEO');
  put('topicId', a.topicId, 'danh mục');
  // Nguồn: chỉ điền khi bài chưa có nguồn (tên và link đi cùng nhau)
  if (a.sourceName && !p.sourceName?.trim() && !p.sourceUrl?.trim()) { patch.sourceName = a.sourceName; if (a.sourceUrl) patch.sourceUrl = a.sourceUrl; filled.push('nguồn'); }
  else if (a.sourceName && a.sourceName !== p.sourceName) kept.push('nguồn');
  if (patch.title && !s.live && /^bai-viet-[0-9a-f]{6,}$/.test(p.slug)) patch.slug = slugOf(patch.title);
  const merged = [...new Set([...(p.tags || []), ...a.tags])].slice(0, 20);
  if (merged.length > (p.tags || []).length) { patch.tags = merged; filled.push('thẻ'); }
  const keep = mode === 'them' ? doc.items.filter(x => !isEmptyBlock(x.b)) : [];
  s.commitDoc({ ...doc, post: { ...p, ...patch }, items: [...keep, ...toItems(a.blocks)], touched: true });
  return { filled, kept, doc: s.current() };
}

export function ChatGptBox({ s, canEdit, topics, tags }: { s: PostDoc; canEdit: boolean; topics: Topic[]; tags: string[] }) {
  const [show, setShow] = useState(false), [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false), [text, setText] = useState(''), [error, setError] = useState(''), [done, setDone] = useState<Done | null>(null);
  const { brief } = s;
  const prompt = useMemo(() => buildChatgptPrompt({ topics, tags, topic: brief.topic, keyword: brief.keyword }), [topics, tags, brief.topic, brief.keyword]);

  async function copy() {
    try { await navigator.clipboard.writeText(prompt); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { window.prompt('Trình duyệt không cho chép tự động. Bấm Ctrl + C để chép prompt:', prompt); }
  }
  function openPaste() { setText(''); setError(''); setDone(null); setOpen(true); }

  async function importIt() {
    const r = parseChatgptArticle(text, topics);
    if (!r.ok) { setError(r.error); return; }
    const a = r.article;
    if (!s.current()) return;
    const hasBody = s.current()!.items.some(x => !isEmptyBlock(x.b));
    if (hasBody && !(await ask('Thay nội dung đang có bằng bài từ ChatGPT?', { body: 'Toàn bộ nội dung hiện tại của bài sẽ được thay. Bấm Hoàn tác (Ctrl + Z) nếu muốn lấy lại.', confirmLabel: 'Thay nội dung' }))) return;
    const res = applyArticle(s, a, 'thay');
    if (!res) return;
    if (a.keyword && !s.brief.keyword.trim()) s.setBrief({ keyword: a.keyword });
    if (a.category && !a.topicId) res.kept.push(`danh mục (ChatGPT ghi “${a.category}”, không khớp danh mục nào, hãy chọn ở tab Thiết lập)`);
    setDone({ filled: ['nội dung bài', ...res.filled], kept: res.kept, images: a.images, doc: res.doc });
    setText('');
  }
  const canUndo = !!done?.doc && s.current() === done.doc;

  return (
    <section className="pe-quick pe-gpt" aria-label="Viết bài bằng ChatGPT">
      <b><MessageSquareText size={16} aria-hidden="true" /> Viết bài bằng ChatGPT</b>
      <ol className="pe-guide">
        <li>Bấm <b>“Sao chép prompt”</b>.</li>
        <li>Mở ChatGPT, dán prompt, gửi kèm <b>ảnh</b>, <b>bài Facebook</b> hoặc <b>thông tin sự kiện</b>.</li>
        <li>Bấm nút <b>Sao chép</b> dưới câu trả lời của ChatGPT (đừng bôi đen), rồi bấm <b>“Dán bài từ ChatGPT”</b>.</li>
      </ol>
      <div className="pe-row">
        <Button variant="primary" onClick={() => void copy()}>{copied ? <><Check size={16} /> Đã chép</> : <><Copy size={16} /> Sao chép prompt</>}</Button>
        <Button disabled={!canEdit} onClick={openPaste}><ClipboardPaste size={16} /> Dán bài từ ChatGPT</Button>
      </div>
      <FacebookImport s={s} canEdit={canEdit} topics={topics} />
      <button type="button" className="pe-link pe-gpt__toggle" aria-expanded={show} onClick={() => setShow(v => !v)}>
        <ChevronDown size={14} className={show ? 'is-open' : undefined} aria-hidden="true" /> {show ? 'Ẩn prompt' : 'Xem prompt'}
      </button>
      {show && <textarea className="pe-gpt__prompt" readOnly rows={12} value={prompt} aria-label="Prompt cho ChatGPT" onFocus={e => e.currentTarget.select()} />}

      <Modal open={open} onOpenChange={setOpen} size="lg" title={done ? 'Đã nhập bài từ ChatGPT' : 'Dán bài từ ChatGPT'}
        description={done ? 'Bài chưa đăng lên website. Đọc lại, chọn ảnh rồi bấm Lưu nháp hoặc Xuất bản.' : <>Dán <b>toàn bộ</b> câu trả lời của ChatGPT. Nội dung bài được thay bằng bài mới (có hỏi lại nếu bài đã có chữ). Tiêu đề, tóm tắt, SEO, danh mục và nguồn chỉ điền vào ô còn trống; ô bạn đã điền được giữ nguyên. Thẻ được thêm vào thẻ đang có.</>}
        footer={done ? <>
          {canUndo && <Button variant="ghost" onClick={() => { s.undo(); setDone(null); }}><Undo2 size={16} /> Hoàn tác</Button>}
          <Button variant="primary" onClick={() => setOpen(false)}>Xong</Button>
        </> : <>
          <Button variant="ghost" onClick={() => setOpen(false)}>Hủy</Button>
          <Button variant="primary" disabled={!text.trim() || !canEdit} onClick={() => void importIt()}>Nhập vào bài</Button>
        </>}>
        {done ? (
          <div className="pe-gpt__done">
            <p className="pe-info"><Check size={14} /> Đã điền: {done.filled.join(', ')}.</p>
            {done.kept.length > 0 && <p className="field-note">Giữ nguyên: {done.kept.join(', ')}.</p>}
            {done.images.length > 0 && <div className="pe-findings"><b>Gợi ý chèn ảnh</b><ul>{done.images.map((x, i) => <li key={i}>{x}</li>)}</ul><small>Bấm vào chỗ muốn chèn trong bài rồi dùng “Thêm nội dung” → Ảnh. Gợi ý này không được đưa vào bài.</small></div>}
            <p className="field-note"><b>Nhớ:</b> chọn ảnh bìa ở tab <b>Thiết lập</b>, tìm các chỗ “[cần xác minh: …]” để điền thông tin thật. Bài tự lưu bản làm việc như khi bạn gõ.</p>
          </div>
        ) : (
          <div className="pe-gpt__paste">
            <textarea rows={16} value={text} autoFocus placeholder={'TIÊU ĐỀ: …\nTÓM TẮT: …\n…\n---NỘI DUNG---\n…\n---GỢI Ý ẢNH---\n…'} aria-label="Câu trả lời của ChatGPT" onChange={e => { setText(e.target.value); setError(''); }} />
            {error && <p className="pe-err" role="alert">{error}</p>}
          </div>
        )}
      </Modal>
    </section>
  );
}

/* ================================================================ Tạo bài từ link Facebook */
type FbFinding = { level: 'chan' | 'goi-y'; text: string };
type FbDraft = Incoming & { keyword: string; checks: string[]; findings: FbFinding[] };
type Step = 'link' | 'dang-doc' | 'dan-chu' | 'xem' | 'xong';

/** Kết quả máy chủ → bản nháp. Chỉ nhận khi đủ trường và khối là mảng; sai → null (không hiện "thành công"). */
function readDraft(v: Record<string, unknown>): FbDraft | null {
  const str = (k: string) => (typeof v[k] === 'string' ? (v[k] as string) : '');
  const list = (k: string) => (Array.isArray(v[k]) ? (v[k] as unknown[]) : []);
  if (v.ok !== true || !str('title') || !Array.isArray(v.blocks) || !v.blocks.length) return null;
  return {
    title: str('title'), excerpt: str('excerpt'), seoTitle: str('seoTitle'), seoDescription: str('seoDescription'), topicId: str('topicId'), keyword: str('keyword'),
    tags: list('tags').filter((x): x is string => typeof x === 'string'), blocks: v.blocks as ArticleBlock[],
    sourceName: str('sourceName'), sourceUrl: str('sourceUrl'),
    checks: list('checks').filter((x): x is string => typeof x === 'string'),
    findings: list('findings').filter((x): x is FbFinding => !!x && typeof x === 'object' && typeof (x as FbFinding).text === 'string').map(x => ({ level: x.level === 'chan' ? 'chan' : 'goi-y', text: x.text }))
  };
}

function Outline({ blocks }: { blocks: ArticleBlock[] }) {
  return (
    <ol className="pe-fb__outline" aria-label="Dàn bài và chỗ đặt ảnh">
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h': return <li key={i} className={`pe-fb__h${b.level}`}>{b.text}</li>;
          case 'images': return (
            <li key={i} className="pe-fb__slot">
              <ImageIcon size={14} aria-hidden="true" /> <span><b>Chỗ đặt ảnh</b> {b.ratio && <em>{ratioLabel(b.ratio)}</em>}<br /><small>{b.hint}</small></span>
            </li>
          );
          case 'p': return <li key={i} className="pe-fb__p">{b.text.length > 140 ? `${b.text.slice(0, 140)}…` : b.text}</li>;
          case 'ul': case 'ol': return <li key={i} className="pe-fb__p">Danh sách {b.items.length} ý</li>;
          case 'faq': return <li key={i} className="pe-fb__h3">Hỏi đáp ({b.items.length} câu)</li>;
          case 'cta': return <li key={i} className="pe-fb__cta">Kêu gọi hành động: {b.title}</li>;
          default: return null;
        }
      })}
    </ol>
  );
}

function FacebookImport({ s, canEdit, topics }: { s: PostDoc; canEdit: boolean; topics: Topic[] }) {
  const [open, setOpen] = useState(false), [step, setStep] = useState<Step>('link');
  const [url, setUrl] = useState(''), [text, setText] = useState(''), [error, setError] = useState(''), [note, setNote] = useState('');
  const [draft, setDraft] = useState<FbDraft | null>(null), [mode, setMode] = useState<'thay' | 'them'>('thay');
  const [done, setDone] = useState<{ filled: string[]; kept: string[]; doc: Doc | null } | null>(null);
  const ctl = useRef<AbortController | null>(null), back = useRef<Step>('link');

  const hasBody = () => !!s.current()?.items.some(x => !isEmptyBlock(x.b));
  function start() { setStep('link'); setUrl(''); setText(''); setError(''); setNote(''); setDraft(null); setDone(null); setMode('thay'); setOpen(true); }
  function close(o: boolean) { if (!o) { ctl.current?.abort(); ctl.current = null; } setOpen(o); }
  function cancel() { ctl.current?.abort(); ctl.current = null; setStep(back.current); }

  async function run(withText: boolean) {
    back.current = withText ? 'dan-chu' : 'link';
    setError(''); setStep('dang-doc');
    const me = new AbortController();
    ctl.current?.abort(); ctl.current = me;
    try {
      const cur = s.current();
      const body = { url: url.trim(), ...(withText ? { text: text.trim() } : {}), keyword: s.brief.keyword, ...(cur ? { post: cur.post } : {}) };
      const r = await fetch('/api/admin/post-import/', { method: 'POST', cache: 'no-store', signal: me.signal, headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify(body) });
      const v = await r.json().catch(() => ({})) as Record<string, unknown>;
      if (me.signal.aborted) return;
      if (v.needText === true) { setNote(typeof v.message === 'string' ? v.message : ''); setStep('dan-chu'); return; }
      const d = r.ok ? readDraft(v) : null;
      if (!d) {
        setError(r.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại ở tab khác rồi bấm Thử lại.' : r.status === 403 && !v.error ? 'Phiên làm việc không hợp lệ. Tải lại trang rồi thử lại.' : typeof v.error === 'string' ? v.error : `Máy chủ báo lỗi ${r.status}. Bấm Thử lại.`);
        setStep(back.current); return;
      }
      setDraft(d); setMode(hasBody() ? 'them' : 'thay'); setStep('xem');
    } catch {
      if (me.signal.aborted) return;
      setError('Không kết nối được máy chủ. Kiểm tra mạng rồi bấm Thử lại.'); setStep(back.current);
    } finally { if (ctl.current === me) ctl.current = null; }
  }

  function apply() {
    if (!draft) return;
    const res = applyArticle(s, draft, hasBody() ? mode : 'thay');
    if (!res) return;
    if (draft.keyword && !s.brief.keyword.trim()) { s.setBrief({ keyword: draft.keyword }); res.filled.push('từ khóa chính'); }
    if (!draft.topicId) res.kept.push('danh mục (AI không chọn được danh mục khớp, hãy chọn ở tab Thiết lập)');
    setDone(res); setStep('xong');
  }
  const canUndo = !!done?.doc && s.current() === done.doc;
  const stops = draft?.findings.filter(f => f.level === 'chan') || [], tips = draft?.findings.filter(f => f.level === 'goi-y') || [];
  const slots = draft?.blocks.filter(b => b.t === 'images').length || 0;
  const topicName = draft?.topicId ? topics.find(t => t.id === draft.topicId)?.name || draft.topicId : '';

  const title = step === 'xong' ? 'Đã đưa bài vào trình soạn' : step === 'xem' ? 'Xem trước bài từ Facebook' : 'Tạo bài từ link Facebook';
  const footer = step === 'link' ? <>
    <Button variant="ghost" onClick={() => close(false)}>Hủy</Button>
    <Button variant="primary" disabled={!url.trim() || !canEdit} onClick={() => void run(false)}>{error ? <><RotateCcw size={16} /> Thử lại</> : 'Đọc bài'}</Button>
  </> : step === 'dang-doc' ? <Button variant="ghost" onClick={cancel}>Hủy</Button>
    : step === 'dan-chu' ? <>
      <Button variant="ghost" onClick={() => { setError(''); setStep('link'); }}>Quay lại</Button>
      <Button variant="primary" disabled={text.trim().length < 40 || !canEdit} onClick={() => void run(true)}>{error ? <><RotateCcw size={16} /> Thử lại</> : 'Tạo bài'}</Button>
    </> : step === 'xem' ? <>
      <Button variant="ghost" onClick={() => void run(back.current === 'dan-chu')}><RotateCcw size={16} /> Viết lại</Button>
      <Button variant="primary" disabled={!canEdit} onClick={apply}>Đưa vào bài</Button>
    </> : <>
      {canUndo && <Button variant="ghost" onClick={() => { s.undo(); setDone(null); setStep('xem'); }}><Undo2 size={16} /> Hoàn tác</Button>}
      <Button variant="primary" onClick={() => close(false)}>Xong</Button>
    </>;

  return (
    <>
      <div className="pe-row pe-fb__open">
        <Button disabled={!canEdit} onClick={start}><Link2 size={16} /> Tạo bài từ link Facebook</Button>
      </div>
      <Modal open={open} onOpenChange={close} size="lg" title={title} footer={footer}
        description={step === 'xong' ? 'Bài chưa đăng lên website. Đọc lại, thêm ảnh vào các chỗ đặt ảnh rồi bấm Lưu nháp hoặc Xuất bản.'
          : step === 'xem' ? 'AI chỉ dùng thông tin trong bài Facebook. Đọc kỹ trước khi đưa vào bài; chỗ “[cần xác minh: …]” là thông tin bài gốc chưa có.'
          : <>Dán link bài trên trang Facebook của bạn (nút <b>Chia sẻ → Sao chép liên kết</b>). AI viết thành bài blog có đề mục, hỏi đáp, kêu gọi hành động và các <b>chỗ đặt ảnh ghi sẵn kích thước</b>. Không có gì được đăng tự động.</>}>
        {step === 'link' && (
          <div className="pe-fb">
            <label className="pe-fb__label">Link bài Facebook
              <input type="url" inputMode="url" value={url} autoFocus placeholder="https://www.facebook.com/…/posts/…" onChange={e => { setUrl(e.target.value); setError(''); }}
                onKeyDown={e => { if (e.key === 'Enter' && url.trim() && canEdit) void run(false); }} />
            </label>
            <button type="button" className="pe-link" onClick={() => { setError(''); setNote(''); setStep('dan-chu'); }}>Không có link? Dán chữ của bài</button>
            {error && <p className="pe-err" role="alert">{error}</p>}
          </div>
        )}
        {step === 'dang-doc' && (
          <div className="pe-fb pe-fb__busy" role="status" aria-live="polite">
            <Loader2 size={20} className="pe-spin" aria-hidden="true" />
            <span>{back.current === 'dan-chu' ? 'AI đang viết bài…' : 'Đang đọc bài Facebook và viết bài…'} Thường mất 20–60 giây.</span>
          </div>
        )}
        {step === 'dan-chu' && (
          <div className="pe-fb">
            {note && <p className="pe-info" role="status">{note}</p>}
            <label className="pe-fb__label">Nội dung bài Facebook
              <textarea rows={12} value={text} autoFocus placeholder="Mở bài trên Facebook, bấm “Xem thêm”, bôi đen toàn bộ chữ của bài, Ctrl + C rồi dán vào đây." onChange={e => { setText(e.target.value); setError(''); }} />
            </label>
            <small className="field-note">{text.trim().length.toLocaleString('vi-VN')} / 12.000 ký tự. {url.trim() ? 'Link bài vẫn được ghi làm nguồn.' : 'Có link thì quay lại dán để ghi nguồn bài.'}</small>
            {error && <p className="pe-err" role="alert">{error}</p>}
          </div>
        )}
        {step === 'xem' && draft && (
          <div className="pe-fb pe-fb__preview">
            <div className="pe-fb__meta">
              <h3>{draft.title}</h3>
              {draft.excerpt && <p>{draft.excerpt}</p>}
              <dl>
                {draft.keyword && <><dt>Từ khóa chính</dt><dd>{draft.keyword}</dd></>}
                {draft.seoTitle && <><dt>Tiêu đề SEO</dt><dd>{draft.seoTitle} <small>({draft.seoTitle.length} ký tự)</small></dd></>}
                {draft.seoDescription && <><dt>Mô tả SEO</dt><dd>{draft.seoDescription} <small>({draft.seoDescription.length} ký tự)</small></dd></>}
                {topicName && <><dt>Danh mục</dt><dd>{topicName}</dd></>}
                {draft.tags.length > 0 && <><dt>Thẻ</dt><dd>{draft.tags.join(', ')}</dd></>}
                {draft.sourceUrl && <><dt>Nguồn</dt><dd>{draft.sourceName}</dd></>}
              </dl>
            </div>
            <details className="pe-findings" open={stops.length > 0}>
              <summary><b>Kiểm tra SEO: {stops.length} lỗi chặn, {tips.length} gợi ý</b></summary>
              {draft.findings.length ? <ul>{draft.findings.map((f, i) => <li key={i}>{f.level === 'chan' ? 'Chặn: ' : ''}{f.text}</li>)}</ul> : <small>Không có vấn đề nào.</small>}
              <small>Chấm trên bản dự kiến sau khi đưa vào bài; thêm ảnh bìa và ảnh vào chỗ đặt ảnh sẽ hết các gợi ý về ảnh.</small>
            </details>
            {draft.checks.length > 0 && <div className="pe-findings"><b>Cần kiểm tra trước khi đăng</b><ul>{draft.checks.map((c, i) => <li key={i}>{c}</li>)}</ul></div>}
            <b className="pe-fb__sub">Dàn bài ({slots} chỗ đặt ảnh)</b>
            <Outline blocks={draft.blocks} />
            {hasBody() && (
              <fieldset className="pe-fb__mode">
                <legend>Bài đang có nội dung</legend>
                <label><input type="radio" name="pe-fb-mode" checked={mode === 'them'} onChange={() => setMode('them')} /> Thêm vào cuối bài</label>
                <label><input type="radio" name="pe-fb-mode" checked={mode === 'thay'} onChange={() => setMode('thay')} /> Thay toàn bộ nội dung</label>
                <small>Hoàn tác được bằng nút Hoàn tác hoặc Ctrl + Z.</small>
              </fieldset>
            )}
          </div>
        )}
        {step === 'xong' && done && (
          <div className="pe-gpt__done">
            <p className="pe-info"><Check size={14} /> Đã điền: {['nội dung bài', ...done.filled].join(', ')}.</p>
            {done.kept.length > 0 && <p className="field-note">Giữ nguyên: {done.kept.join(', ')}.</p>}
            <p className="field-note"><b>Tiếp theo:</b> bấm vào từng <b>chỗ đặt ảnh</b> trong bài để chọn ảnh đúng kích thước ghi sẵn, chọn ảnh bìa ở tab <b>Thiết lập</b>, và điền các chỗ “[cần xác minh: …]”.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
