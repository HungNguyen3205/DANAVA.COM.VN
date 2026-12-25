'use client';
/**
 * Quản trị → Nội dung website → Bình luận: bình luận khách gửi ở cuối bài blog.
 * Bình luận mới ở "Chờ duyệt", chỉ hiện trên website sau khi duyệt. Duyệt / ẩn / sửa / trả lời (tên DANAVA) / xoá.
 * Email khách chỉ hiện ở đây, không bao giờ hiện trên website. API: app/api/admin/blog-comments/route.ts.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, EyeOff, MessageSquareReply, Pencil, Trash2, Undo2 } from 'lucide-react';
import { can } from '@/lib/permissions';
import { COMMENT_LIMITS, COMMENT_STATUS_LABEL, type CommentCounts, type CommentRecord, type CommentStatus } from '@/lib/blog-comments';
import { csrfToken, timeAgo } from '../adminData';
import { ActionMenu, Button, EmptyState, ErrorState, FilterBar, LoadingState, Modal, PageHeader, StatusBadge, TabBar, ask, type Tone } from './kit';
import { useAdminUser } from './ui';

type Row = CommentRecord & { postTitle: string; postSlug: string; postPublished: boolean };
type Tab = CommentStatus | 'all';
const TONE: Record<CommentStatus, Tone> = { pending: 'warning', approved: 'success', hidden: 'neutral' };
const EMPTY: CommentCounts = { pending: 0, approved: 0, hidden: 0, all: 0 };

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); if (init.body) headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { cache: 'no-store', ...init, headers });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : r.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : 'Không kết nối được máy chủ.'));
  return v as T;
}
const API = '/api/admin/blog-comments/';
const fullTime = (ms: number) => new Date(ms).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export function CommentsScreen({ onPendingChange }: { onPendingChange?: (n: number) => void }) {
  const user = useAdminUser();
  const canModerate = can(user.role, 'content.publish');
  const [tab, setTab] = useState<Tab>('pending');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [counts, setCounts] = useState<CommentCounts>(EMPTY);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ text: string; error?: boolean } | null>(null);
  const [busy, setBusy] = useState('');
  const [dialog, setDialog] = useState<{ kind: 'edit' | 'reply'; row: Row } | null>(null);

  // Tìm kiếm trên máy chủ (cả email, nội dung): chờ gõ xong 300ms
  useEffect(() => { const t = setTimeout(() => setQuery(search.trim()), 300); return () => clearTimeout(t); }, [search]);

  const load = useCallback(() => {
    setError('');
    const qs = new URLSearchParams();
    if (tab !== 'all') qs.set('status', tab);
    if (query) qs.set('q', query);
    call<{ comments: Row[]; counts: CommentCounts }>(`${API}?${qs}`)
      .then(v => { setRows(v.comments); setCounts(v.counts); onPendingChange?.(v.counts.pending); })
      .catch(e => setError(e.message));
  }, [tab, query, onPendingChange]);
  useEffect(load, [load]);

  async function run(id: string, fn: () => Promise<unknown>, ok: string) {
    setBusy(id); setMsg(null);
    try { await fn(); setMsg({ text: ok }); load(); }
    catch (e) { setMsg({ text: (e as Error).message, error: true }); }
    setBusy('');
  }
  const setStatus = (r: Row, status: CommentStatus, ok: string) =>
    run(r.id, () => call(API, { method: 'PATCH', body: JSON.stringify({ id: r.id, status }) }), ok);
  async function remove(r: Row) {
    if (!(await ask('Xoá bình luận này?', { body: `Bình luận bị xoá hẳn, không khôi phục được${r.parentId ? '' : ' (kèm các câu trả lời của DANAVA nếu có)'}. Muốn tạm ẩn thì chọn “Ẩn”.`, confirmLabel: 'Xoá' }))) return;
    run(r.id, () => call(API, { method: 'DELETE', body: JSON.stringify({ id: r.id }) }), 'Đã xoá bình luận.');
  }

  const byId = useMemo(() => new Map((rows || []).map(r => [r.id, r])), [rows]);
  const tabs = [
    { id: 'pending', label: 'Chờ duyệt', count: counts.pending },
    { id: 'approved', label: 'Đã duyệt', count: counts.approved },
    { id: 'hidden', label: 'Đã ẩn', count: counts.hidden },
    { id: 'all', label: 'Tất cả', count: counts.all }
  ];

  return (
    <div className="blk-stack">
      <PageHeader title="Bình luận"
        description="Bình luận khách gửi ở cuối bài blog. Bình luận mới chỉ hiện trên website sau khi được duyệt. Email của khách chỉ hiện ở đây, không bao giờ hiện trên website." />
      {!canModerate && <p className="adm-inline-msg" role="note">Bạn chỉ xem được. Duyệt, ẩn, sửa, trả lời và xoá cần quyền xuất bản nội dung.</p>}
      {msg && <p className={`adm-inline-msg${msg.error ? ' is-error' : ''}`} role={msg.error ? 'alert' : 'status'}>{msg.text}</p>}
      <TabBar tabs={tabs} value={tab} onChange={id => { setTab(id as Tab); setRows(null); }} label="Lọc bình luận theo trạng thái" />
      <FilterBar search={search} onSearch={setSearch} placeholder="Tìm theo tên, email hoặc nội dung…" />
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !rows ? <LoadingState /> : !rows.length ? (
        <EmptyState title={query ? 'Không có bình luận khớp tìm kiếm' : tab === 'pending' ? 'Không có bình luận chờ duyệt' : 'Chưa có bình luận'}>
          {!query && tab === 'pending' && 'Khi khách gửi bình luận ở cuối bài blog, bình luận sẽ hiện ở đây để bạn duyệt.'}
        </EmptyState>
      ) : (
        <ul className="acm-list" aria-label="Danh sách bình luận">
          {rows.map(r => {
            const parent = r.parentId ? byId.get(r.parentId) : undefined;
            return (
              <li key={r.id} className={`acm-item is-${r.status}${r.isStaff ? ' is-staff' : ''}`} aria-busy={busy === r.id || undefined}>
                <div className="acm-item__head">
                  <span className="acm-avatar" aria-hidden="true">{r.isStaff ? 'D' : (r.name.trim()[0] || '?').toUpperCase()}</span>
                  <div className="acm-who">
                    <b>{r.isStaff ? 'DANAVA' : r.name}</b>
                    {r.isStaff ? <small>Trả lời bởi {r.approvedBy || 'quản trị viên'}</small> : r.email ? <a href={`mailto:${r.email}`}>{r.email}</a> : <small>Không để lại email</small>}
                  </div>
                  <StatusBadge tone={TONE[r.status]}>{COMMENT_STATUS_LABEL[r.status]}</StatusBadge>
                  <time className="acm-time" dateTime={new Date(r.createdAt).toISOString()} title={fullTime(r.createdAt)}>{timeAgo(r.createdAt)}</time>
                </div>
                <p className="acm-post">
                  {r.parentId ? 'Trả lời bình luận' : 'Bình luận'} ở bài{' '}
                  {r.postSlug && r.postPublished
                    ? <a href={`/blogs/${r.postSlug}/`} target="_blank" rel="noopener noreferrer">{r.postTitle}</a>
                    : <span>{r.postTitle}{r.postSlug && ' (chưa đăng)'}</span>}
                </p>
                {parent && <blockquote className="acm-quote"><b>{parent.name}:</b> {parent.body.slice(0, 200)}{parent.body.length > 200 ? '…' : ''}</blockquote>}
                <p className="acm-body">{r.body}</p>
                {r.updatedAt - r.createdAt > 60_000 && <small className="acm-edited">Cập nhật {timeAgo(r.updatedAt)}{r.status === 'approved' && r.approvedBy && !r.isStaff ? ` · duyệt bởi ${r.approvedBy}` : ''}</small>}
                {canModerate && (
                  <div className="acm-actions">
                    {r.status !== 'approved' && <Button size="sm" variant="primary" disabled={!!busy} onClick={() => setStatus(r, 'approved', 'Đã duyệt — bình luận đã hiện trên website.')}><CheckCircle2 size={15} /> Duyệt</Button>}
                    {!r.parentId && <Button size="sm" disabled={!!busy} onClick={() => setDialog({ kind: 'reply', row: r })}><MessageSquareReply size={15} /> Trả lời</Button>}
                    {r.status === 'approved' && <Button size="sm" disabled={!!busy} onClick={() => setStatus(r, 'hidden', 'Đã ẩn bình luận khỏi website.')}><EyeOff size={15} /> Ẩn</Button>}
                    <ActionMenu actions={[
                      { label: 'Sửa nội dung', icon: <Pencil size={15} />, onSelect: () => setDialog({ kind: 'edit', row: r }) },
                      { label: 'Ẩn', icon: <EyeOff size={15} />, onSelect: () => setStatus(r, 'hidden', 'Đã ẩn bình luận.'), hidden: r.status !== 'pending' },
                      { label: 'Đưa về chờ duyệt', icon: <Undo2 size={15} />, onSelect: () => setStatus(r, 'pending', 'Đã đưa về chờ duyệt.'), hidden: r.status === 'pending' || r.isStaff },
                      { label: 'Xoá', icon: <Trash2 size={15} />, danger: true, onSelect: () => remove(r) }
                    ]} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {dialog && <BodyDialog kind={dialog.kind} row={dialog.row} onClose={() => setDialog(null)}
        onDone={text => { setDialog(null); setMsg({ text }); load(); }} />}
    </div>
  );
}

/** Hộp sửa nội dung / trả lời với tên DANAVA */
function BodyDialog({ kind, row, onClose, onDone }: { kind: 'edit' | 'reply'; row: Row; onClose: () => void; onDone: (text: string) => void }) {
  const [body, setBody] = useState(kind === 'edit' ? row.body : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const len = body.trim().length;

  async function submit() {
    setBusy(true); setErr('');
    try {
      if (kind === 'edit') {
        await call(API, { method: 'PATCH', body: JSON.stringify({ id: row.id, body }) });
        onDone('Đã lưu nội dung bình luận.');
      } else {
        const v = await call<{ approvedParent: boolean }>(API, { method: 'POST', body: JSON.stringify({ parentId: row.id, body }) });
        onDone(v.approvedParent ? 'Đã trả lời và duyệt bình luận — cả hai đã hiện trên website.' : row.status === 'approved' ? 'Đã trả lời — câu trả lời đã hiện trên website.' : 'Đã lưu câu trả lời. Bình luận gốc đang ẩn nên câu trả lời cũng chưa hiện.');
      }
    } catch (e) { setErr((e as Error).message); setBusy(false); }
  }

  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} size="md"
      title={kind === 'edit' ? 'Sửa nội dung bình luận' : 'Trả lời với tên DANAVA'}
      description={kind === 'reply' ? (row.status === 'pending' ? 'Bình luận này đang chờ duyệt: gửi trả lời sẽ duyệt luôn bình luận để cả hai cùng hiện trên website.' : 'Câu trả lời hiện ngay dưới bình luận của khách, tên hiển thị là DANAVA.') : 'Chỉ sửa khi cần (lỗi chính tả, che thông tin cá nhân…). Trạng thái giữ nguyên.'}
      footer={<>
        <Button onClick={onClose}>Huỷ</Button>
        <Button variant="primary" loading={busy} disabled={len < COMMENT_LIMITS.bodyMin || len > COMMENT_LIMITS.bodyMax || (kind === 'edit' && body.trim() === row.body)} onClick={submit}>
          {kind === 'edit' ? 'Lưu' : row.status === 'pending' ? 'Trả lời & duyệt' : 'Gửi trả lời'}
        </Button>
      </>}>
      <div className="acm-dialog">
        {kind === 'reply' && <blockquote className="acm-quote"><b>{row.name}:</b> {row.body}</blockquote>}
        <label className="ldp-field ldp-field--wide">
          <span>{kind === 'edit' ? 'Nội dung' : 'Câu trả lời'}</span>
          <textarea rows={6} value={body} maxLength={COMMENT_LIMITS.bodyMax} autoFocus onChange={e => setBody(e.target.value)}
            placeholder={kind === 'reply' ? 'Cảm ơn anh/chị đã quan tâm…' : undefined} />
          <small>{len}/{COMMENT_LIMITS.bodyMax} ký tự</small>
        </label>
        {err && <p className="adm-inline-msg is-error" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}
