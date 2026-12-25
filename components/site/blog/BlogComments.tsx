'use client';
/**
 * Bình luận cuối bài blog: danh sách bình luận ĐÃ DUYỆT (trả lời của quản trị viên đánh dấu "DANAVA") + biểu mẫu gửi bình luận.
 * - Bình luận gửi lên luôn ở trạng thái Chờ duyệt; chỉ báo "Cảm ơn…" khi máy chủ đã lưu xong (201 { ok, pending }).
 * - Nội dung hiển thị dạng chữ thường (React tự thoát ký tự), giữ xuống dòng bằng CSS white-space — không chèn HTML.
 * - Email không bắt buộc, không bao giờ hiện công khai. Ô "website" là bẫy chống spam (ẩn với người dùng).
 * API: app/api/blog/comments/route.ts. CSS: app/(site)/site-blog.css (tiền tố bcm-). Neo #binh-luan để thanh tương tác nhảy tới.
 */
import { useEffect, useId, useState, type FormEvent } from 'react';
import { COMMENT_LIMITS, publicCount, type PublicComment, type PublicReply } from '@/lib/blog-comments';

export type BlogCommentLabels = {
  title: string; empty: string; name: string; email: string; emailHint: string; body: string; bodyHint: string;
  submit: string; sending: string; thanks: string; error: string; loadError: string; staff: string; reply: string;
};
export const BLOG_COMMENT_LABELS_VI: BlogCommentLabels = {
  title: 'Bình luận', empty: 'Chưa có bình luận nào. Hãy là người đầu tiên chia sẻ ý kiến!',
  name: 'Tên', email: 'Email', emailHint: 'Không bắt buộc, không hiển thị công khai',
  body: 'Nội dung', bodyHint: 'Bình luận sẽ hiện sau khi được duyệt.',
  submit: 'Gửi bình luận', sending: 'Đang gửi…', thanks: 'Cảm ơn bạn! Bình luận sẽ hiện sau khi được duyệt.',
  error: 'Chưa gửi được bình luận. Hãy thử lại sau ít phút.', loadError: 'Chưa tải được bình luận.',
  staff: 'Quản trị viên', reply: 'trả lời'
};

const API = '/api/blog/comments/';
export const COMMENTS_ANCHOR = 'binh-luan';

/** Số bình luận đang hiện của một bài (dùng phía trình duyệt; phía máy chủ dùng approvedCount() trong lib/blog-comments-db.ts). */
export async function fetchCommentCount(slug: string): Promise<number | null> {
  try {
    const r = await fetch(`${API}?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
    if (!r.ok) return null;
    return Number((await r.json()).count) || 0;
  } catch { return null; }
}

const dateText = (ms: number, locale: string) => new Date(ms).toLocaleString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function Item({ c, locale, L }: { c: PublicReply; locale: string; L: BlogCommentLabels }) {
  return (
    <div className={`bcm-item${c.isStaff ? ' bcm-item--staff' : ''}`}>
      <span className="bcm-avatar" aria-hidden="true">{c.isStaff ? 'D' : (c.name.trim()[0] || '?').toUpperCase()}</span>
      <div className="bcm-item__main">
        <div className="bcm-item__head">
          <b className="bcm-name">{c.name}</b>
          {c.isStaff && <span className="bcm-staff">{L.staff}</span>}
          <time className="bcm-date" dateTime={new Date(c.createdAt).toISOString()}>{dateText(c.createdAt, locale)}</time>
        </div>
        <p className="bcm-body">{c.body}</p>
      </div>
    </div>
  );
}

export function BlogComments({ slug, initialComments, locale = 'vi-VN', labels }: {
  /** Đường dẫn bài (post.slug) */
  slug: string;
  /** Bình luận đã duyệt lấy sẵn ở máy chủ (publicComments(post.id)); bỏ trống thì tự tải khi mở trang */
  initialComments?: PublicComment[];
  /** Định dạng ngày giờ */
  locale?: string;
  labels?: Partial<BlogCommentLabels>;
}) {
  const L = { ...BLOG_COMMENT_LABELS_VI, ...labels };
  const id = useId();
  const [comments, setComments] = useState<PublicComment[] | null>(initialComments ?? null);
  const [loadError, setLoadError] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [body, setBody] = useState('');
  const [trap, setTrap] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialComments) return;
    let live = true;
    fetch(`${API}?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(v => { if (live) setComments(Array.isArray(v.comments) ? v.comments : []); })
      .catch(() => { if (live) { setLoadError(true); setComments([]); } });
    return () => { live = false; };
  }, [slug, initialComments]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (state === 'sending') return;
    setState('sending'); setError('');
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, name, email, body, website: trap }) });
      const v = await r.json().catch(() => ({}));
      if (!r.ok || !v.ok) throw Error(typeof v.error === 'string' ? v.error : L.error);
      setState('done'); setBody('');
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : L.error);
      setState('idle');
    }
  }

  const count = comments ? publicCount(comments) : 0;
  const bodyLen = body.trim().length;

  return (
    <section className="bcm" id={COMMENTS_ANCHOR} aria-labelledby={`${id}-t`}>
      <h2 className="bcm-title" id={`${id}-t`}>{L.title}{comments && <span className="bcm-count">{count}</span>}</h2>

      {comments === null ? <p className="bcm-muted" role="status">…</p>
        : loadError ? <p className="bcm-muted">{L.loadError}</p>
        : !comments.length ? <p className="bcm-muted">{L.empty}</p>
        : (
          <ol className="bcm-list">
            {comments.map(c => (
              <li key={c.id} className="bcm-thread">
                <Item c={c} locale={locale} L={L} />
                {c.replies.length > 0 && (
                  <ol className="bcm-replies" aria-label={`${c.replies.length} ${L.reply}`}>
                    {c.replies.map(r => <li key={r.id}><Item c={r} locale={locale} L={L} /></li>)}
                  </ol>
                )}
              </li>
            ))}
          </ol>
        )}

      {state === 'done' ? (
        <p className="bcm-thanks" role="status">{L.thanks}</p>
      ) : (
        <form className="bcm-form" onSubmit={submit}>
          <div className="bcm-row">
            <label className="bcm-field"><span>{L.name} <i aria-hidden="true">*</i></span>
              <input name="name" required minLength={COMMENT_LIMITS.nameMin} maxLength={COMMENT_LIMITS.nameMax} autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
            </label>
            <label className="bcm-field"><span>{L.email} <small>({L.emailHint})</small></span>
              <input name="email" type="email" maxLength={COMMENT_LIMITS.emailMax} autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
            </label>
          </div>
          <label className="bcm-field"><span>{L.body} <i aria-hidden="true">*</i></span>
            <textarea name="body" required rows={4} minLength={COMMENT_LIMITS.bodyMin} maxLength={COMMENT_LIMITS.bodyMax} value={body} onChange={e => setBody(e.target.value)} aria-describedby={`${id}-h`} />
            <small id={`${id}-h`} className="bcm-hint">{L.bodyHint} <span>{bodyLen}/{COMMENT_LIMITS.bodyMax}</span></small>
          </label>
          {/* Bẫy chống spam: người dùng không thấy, bot hay điền */}
          <label className="bcm-trap" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label>
          {error && <p className="bcm-error" role="alert">{error}</p>}
          <button type="submit" className="bcm-submit" disabled={state === 'sending'}>{state === 'sending' ? L.sending : L.submit}</button>
        </form>
      )}
    </section>
  );
}
