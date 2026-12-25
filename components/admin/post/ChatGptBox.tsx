'use client';
/**
 * Khung "Viết bài bằng ChatGPT" (tab Trợ lý AI): chép prompt → dán vào ChatGPT kèm ảnh / bài Facebook → dán câu trả lời về.
 * Không gọi máy chủ, không gửi chữ dán vào đi đâu. Nhập bài = MỘT bước hoàn tác; bài tự lưu như khi gõ tay (usePostDoc).
 * Phần thuần (prompt, đọc câu trả lời, Markdown → khối): lib/post-chatgpt.ts.
 */
import { Check, ChevronDown, ClipboardPaste, Copy, MessageSquareText, Undo2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { isEmptyBlock } from '@/lib/article';
import type { Post, Topic } from '@/lib/content';
import { buildChatgptPrompt, parseChatgptArticle } from '@/lib/post-chatgpt';
import { slugOf } from '@/lib/post-check';
import { Button, Modal, ask } from '../kit';
import { toItems, type Doc, type PostDoc } from './usePostDoc';

type Done = { filled: string[]; kept: string[]; images: string[]; doc: Doc | null };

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
    const doc = s.current();
    if (!doc) return;
    const p = doc.post, patch: Partial<Post> = {}, filled: string[] = [], kept: string[] = [];
    const put = (k: 'title' | 'excerpt' | 'seoTitle' | 'seoDescription' | 'topicId', v: string, label: string) => {
      if (!v || p[k] === v) return;
      if (String(p[k] || '').trim()) { kept.push(label); return; }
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
    s.commitDoc({ ...doc, post: { ...p, ...patch }, items: toItems(a.blocks), touched: true });
    const next = s.current();
    if (a.keyword && !s.brief.keyword.trim()) s.setBrief({ keyword: a.keyword });
    if (a.category && !a.topicId) kept.push(`danh mục (ChatGPT ghi “${a.category}”, không khớp danh mục nào, hãy chọn ở tab Thiết lập)`);
    setDone({ filled: ['nội dung bài', ...filled], kept, images: a.images, doc: next });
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
