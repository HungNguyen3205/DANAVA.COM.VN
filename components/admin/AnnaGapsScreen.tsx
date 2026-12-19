'use client';
/**
 * Quản trị → Trợ lý ANNA → Kho tri thức → tab Câu hỏi chưa có bài (vòng học của ANNA).
 * Câu khách hỏi mà ANNA chưa có thông tin (AI tự báo) hoặc khách bấm "Chưa đúng ý". Đã xóa số điện thoại, email; tự xóa sau 90 ngày.
 * Người phụ trách: viết tiêu đề + nội dung (người có quyền xuất bản dạy ANNA luôn) hoặc thêm câu hỏi vào bài có sẵn.
 * API: app/api/admin/anna-gaps/route.ts.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { can } from '@/lib/permissions';
import { GAP_STATUS, type GapRecord, type GapStatus } from '@/lib/anna-gaps';
import { type KbAudience, type KbRecord } from '@/lib/anna-kb';
import { csrfToken, timeAgo } from '../adminData';
import { Button, DataTable, EmptyState, ErrorState, FilterBar, LoadingState, Modal, PageHeader, StatusBadge, ask, type Tone } from './kit';
import { matches, useAdminUser } from './ui';

const TONE: Record<GapStatus, Tone> = { open: 'warning', done: 'success', ignored: 'neutral' };

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); if (init.body) headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { cache: 'no-store', ...init, headers });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : r.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : 'Không kết nối được máy chủ.'));
  return v as T;
}

/** Mở bài ở tab Bài trả lời (Admin.tsx nghe popstate để đổi tab). */
function openArticle(id: string) {
  const url = new URL(location.href);
  url.searchParams.set('tab', 'bai-tra-loi');
  url.searchParams.set('id', id);
  history.pushState(history.state, '', url);
  dispatchEvent(new PopStateEvent('popstate'));
}

export function AnnaGapsScreen() {
  const user = useAdminUser();
  const canDraft = can(user.role, 'content.draft');
  const canPublish = can(user.role, 'content.publish');
  const [gaps, setGaps] = useState<GapRecord[] | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ text: string; article?: string } | null>(null);
  const [status, setStatus] = useState<'' | GapStatus>('open');
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState<GapRecord | null>(null);

  const load = useCallback(() => {
    setError('');
    call<{ gaps: GapRecord[] }>('/api/admin/anna-gaps/').then(v => setGaps(v.gaps)).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function patch(g: GapRecord, next: GapStatus, text: string) {
    try { await call('/api/admin/anna-gaps/', { method: 'PATCH', body: JSON.stringify({ key: g.key, status: next }) }); setMsg({ text }); load(); }
    catch (e) { setMsg({ text: (e as Error).message }); }
  }
  async function remove(g: GapRecord) {
    if (!(await ask('Xóa câu hỏi này?', { body: 'Câu hỏi sẽ quay lại hộp nếu khách hỏi lại mà ANNA vẫn chưa trả lời được.', confirmLabel: 'Xóa' }))) return;
    try { await call(`/api/admin/anna-gaps/?key=${g.key}`, { method: 'DELETE' }); setMsg({ text: 'Đã xóa câu hỏi.' }); load(); }
    catch (e) { setMsg({ text: (e as Error).message }); }
  }

  const counts = useMemo(() => (gaps || []).reduce((n, g) => ({ ...n, [g.status]: (n[g.status] || 0) + 1 }), {} as Record<string, number>), [gaps]);
  const shown = useMemo(() => (gaps || [])
    .filter(g => (!status || g.status === status) && matches(search, g.question, g.context))
    .sort((a, b) => (b.gaps + b.unhelpful) - (a.gaps + a.unhelpful) || b.lastAt - a.lastAt), [gaps, status, search]);

  return (
    <div className="blk-stack">
      <PageHeader title="Câu hỏi chưa có bài"
        description="Câu khách hỏi mà ANNA chưa có thông tin để trả lời, hoặc khách bấm “Chưa đúng ý”. Viết câu trả lời là ANNA trả lời được từ lần sau. Số điện thoại, email đã được xóa; câu hỏi tự xóa sau 90 ngày." />
      {msg && <p className="adm-inline-msg" role="status">{msg.text} {msg.article && <Button size="sm" variant="ghost" onClick={() => openArticle(msg.article!)}>Mở bài →</Button>}</p>}
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !gaps ? <LoadingState /> : (
        <>
          <FilterBar search={search} onSearch={setSearch} placeholder="Tìm trong câu hỏi…">
            <select aria-label="Lọc theo trạng thái" value={status} onChange={e => setStatus(e.target.value as GapStatus | '')}>
              {(Object.keys(GAP_STATUS) as GapStatus[]).map(s => <option key={s} value={s}>{GAP_STATUS[s]} ({counts[s] || 0})</option>)}
              <option value="">Tất cả ({gaps.length})</option>
            </select>
          </FilterBar>
          <DataTable caption="Câu hỏi ANNA chưa trả lời được" rows={shown} rowKey={g => g.key} onRowClick={g => setOpen(g)}
            empty={<EmptyState title={gaps.length ? 'Không có câu hỏi khớp bộ lọc' : 'Chưa có câu hỏi nào'}>{!gaps.length && 'Khi ANNA gặp câu chưa trả lời được hoặc khách bấm “Chưa đúng ý”, câu hỏi sẽ hiện ở đây.'}</EmptyState>}
            columns={[
              { key: 'q', header: 'Câu hỏi của khách', primary: true, cell: g => <><b>{g.question}</b>{g.context && <small>Câu trước: {g.context}</small>}</> },
              { key: 'why', header: 'Lý do', cell: g => <span className="ax-badges">
                {g.gaps > 0 && <StatusBadge tone="info">ANNA thiếu thông tin ×{g.gaps}</StatusBadge>}
                {g.unhelpful > 0 && <StatusBadge tone="danger">Khách chê ×{g.unhelpful}</StatusBadge>}
              </span> },
              { key: 'st', header: 'Trạng thái', cell: g => <><StatusBadge tone={TONE[g.status]}>{GAP_STATUS[g.status]}</StatusBadge>{g.articleId && <small>{g.articleId}</small>}</> },
              { key: 'at', header: 'Gần nhất', hideOnMobile: true, cell: g => timeAgo(g.lastAt) }
            ]}
            actions={g => [
              { label: 'Viết câu trả lời', onSelect: () => setOpen(g), hidden: !canDraft },
              { label: 'Mở bài đã viết', onSelect: () => openArticle(g.articleId), hidden: !g.articleId },
              { label: 'Bỏ qua', onSelect: () => patch(g, 'ignored', 'Đã bỏ qua câu hỏi.'), hidden: !canDraft || g.status === 'ignored' },
              { label: 'Mở lại', onSelect: () => patch(g, 'open', 'Đã mở lại câu hỏi.'), hidden: !canDraft || g.status === 'open' },
              { label: 'Xóa', danger: true, onSelect: () => remove(g), hidden: !canPublish }
            ]} />
        </>
      )}
      {open && <AnswerDialog gap={open} canDraft={canDraft} canPublish={canPublish} onClose={() => setOpen(null)}
        onDone={(text, article) => { setOpen(null); setMsg({ text, article }); load(); }} />}
    </div>
  );
}

function AnswerDialog({ gap, canDraft, canPublish, onClose, onDone }: { gap: GapRecord; canDraft: boolean; canPublish: boolean; onClose: () => void; onDone: (text: string, article?: string) => void }) {
  const [mode, setMode] = useState<'write' | 'attach'>('write');
  const [title, setTitle] = useState(gap.question.slice(0, 200));
  const [answer, setAnswer] = useState('');
  const [audience, setAudience] = useState<KbAudience>('public');
  const [articles, setArticles] = useState<KbRecord[] | null>(null);
  const [target, setTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (mode !== 'attach' || articles) return;
    call<{ records: KbRecord[] }>('/api/admin/anna-kb/').then(v => setArticles(v.records)).catch(e => setErr(e.message));
  }, [mode, articles]);

  async function submit() {
    setBusy(true); setErr('');
    try {
      if (mode === 'write') {
        const v = await call<{ articleId: string; published: boolean }>('/api/admin/anna-gaps/', { method: 'POST', body: JSON.stringify({ key: gap.key, action: 'write', publish: canPublish, article: { title, answer, audience } }) });
        onDone(!v.published ? 'Đã lưu nháp. Người phụ trách duyệt xong thì ANNA bắt đầu trả lời câu này.' : audience === 'internal' ? 'Đã lưu bài nội bộ.' : 'Đã dạy ANNA. Lần sau khách hỏi, ANNA trả lời được câu này.', v.articleId);
      } else {
        const v = await call<{ articleId: string; needsApproval: boolean }>('/api/admin/anna-gaps/', { method: 'POST', body: JSON.stringify({ key: gap.key, action: 'attach', articleId: target }) });
        onDone(`Đã thêm câu hỏi vào bài ${v.articleId}.${v.needsApproval ? ' Mở bài rồi bấm Lưu & dạy ANNA để dùng cách hỏi mới.' : ' Mở bài rồi bấm Lưu & dạy ANNA để ANNA dùng.'}`, v.articleId);
      }
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title="Dạy ANNA trả lời câu này" size="lg"
      footer={canDraft && <>
        <Button onClick={onClose}>Đóng</Button>
        <Button variant="primary" loading={busy} disabled={mode === 'write' ? !title.trim() || !answer.trim() : !target} onClick={submit}>
          {mode === 'attach' ? 'Thêm vào bài' : !canPublish ? 'Lưu nháp' : audience === 'internal' ? 'Lưu bài nội bộ' : 'Lưu & dạy ANNA'}
        </Button>
      </>}>
      <div className="ax-gap">
        <p className="ax-gap__q"><small>Khách hỏi{gap.gaps + gap.unhelpful > 1 ? ` (${gap.gaps + gap.unhelpful} lần)` : ''}</small><b>{gap.question}</b>{gap.context && <small>Câu trước đó: {gap.context}</small>}</p>
        {gap.answer && <details className="ax-gap__a"><summary>ANNA đã trả lời</summary><p>{gap.answer}</p></details>}
        {canDraft && (
          <>
            <fieldset className="ax-gap__mode">
              <legend className="ax-sr">Cách xử lý</legend>
              <label><input type="radio" checked={mode === 'write'} onChange={() => setMode('write')} /> Viết bài trả lời mới</label>
              <label><input type="radio" checked={mode === 'attach'} onChange={() => setMode('attach')} /> Bài có sẵn đã trả lời đúng ý này (ANNA chưa nhận ra)</label>
            </fieldset>
            {mode === 'write' ? (
              <div className="ldp-form">
                <label className="ldp-field ldp-field--wide"><span>Tiêu đề</span><input value={title} maxLength={200} onChange={e => setTitle(e.target.value)} /></label>
                <label className="ldp-field ldp-field--wide"><span>Nội dung</span><textarea rows={6} value={answer} maxLength={6000} onChange={e => setAnswer(e.target.value)} placeholder="Những điều ANNA cần biết để trả lời câu này…" /><small>ANNA đọc hiểu rồi trả lời bằng lời của mình. Từ khóa do AI tự ghi nhớ.</small></label>
                <label className="kb-check ldp-field--wide"><input type="checkbox" checked={audience === 'internal'} onChange={e => setAudience(e.target.checked ? 'internal' : 'public')} />
                  <span>Chỉ dành cho nội bộ<small>ANNA không dùng bài này để trả lời khách.</small></span></label>
              </div>
            ) : (
              <label className="ldp-field"><span>Chọn bài</span>
                <select value={target} onChange={e => setTarget(e.target.value)} disabled={!articles}>
                  <option value="">{articles ? '— Chọn bài —' : 'Đang tải…'}</option>
                  {(articles || []).map(r => <option key={r.draft.id} value={r.draft.id}>{r.draft.title} ({r.draft.id})</option>)}
                </select>
                <small>ANNA ghi nhớ thêm cách hỏi này cho bài bạn chọn.</small>
              </label>
            )}
          </>
        )}
        {err && <p className="adm-inline-msg is-error" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}
