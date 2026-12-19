'use client';
/**
 * Quản trị → Trợ lý ANNA → Kho tri thức.
 * Người dùng chỉ nhập tiêu đề + nội dung; mã bài, câu hỏi gợi nhớ và thẻ do máy chủ + Gemini tự tạo (lib/anna-enrich.ts).
 * ANNA chỉ dùng bài sau khi "Lưu & dạy ANNA"; lưu nháp bài đang dùng không đổi câu trả lời của ANNA.
 * API: app/api/admin/anna-kb/route.ts. Dữ liệu và tìm kiếm: lib/anna-kb.ts.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { Plus, Send, Sparkles } from 'lucide-react';
import { can } from '@/lib/permissions';
import { KB_LIMITS, KB_STATUS, inEffect, type KbArticle, type KbAudience, type KbRecord, type KbStatus } from '@/lib/anna-kb';
import { csrfToken, timeAgo } from '../adminData';
import { Button, Card, DataTable, EmptyState, ErrorState, FilterBar, LoadingState, PageHeader, StatusBadge, ask, type Tone } from './kit';
import { AnswerText } from '../site/anna/AnswerText';
import { matches, useAdminUser, useQueryParam } from './ui';

type Row = KbRecord & { status: KbStatus };
const TONE: Record<KbStatus, Tone> = { draft: 'warning', approved: 'success', changed: 'info' };
const NEW = '__new';

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); if (init.body) headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { cache: 'no-store', ...init, headers });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : r.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : 'Không kết nối được máy chủ.'));
  return v as T;
}

export function AnnaKbScreen() {
  const user = useAdminUser();
  const canDraft = can(user.role, 'content.draft');
  const canPublish = can(user.role, 'content.publish');
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useQueryParam('id');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<'' | KbStatus>('');
  const [audience, setAudience] = useState<'' | KbAudience>('');

  const show = (id: string) => { setMsg(''); setOpen(id); };
  const load = useCallback(() => {
    setError('');
    call<{ records: Row[] }>('/api/admin/anna-kb/').then(v => setRows(v.records)).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function run(job: () => Promise<string>) {
    setBusy(true); setMsg('');
    try { setMsg(await job()); load(); } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  const seed = () => run(async () => {
    const v = await call<{ added: number }>('/api/admin/anna-kb/', { method: 'POST', body: JSON.stringify({ action: 'seed' }) });
    return v.added ? `Đã nhập ${v.added} bài mẫu ở trạng thái nháp. Mở từng bài, sửa nội dung cho đúng rồi bấm Lưu & dạy ANNA.` : 'Các bài mẫu đã có sẵn trong kho.';
  });
  const titleOf = (id: string) => `“${rows?.find(r => r.draft.id === id)?.draft.title || id}”`;
  const approve = (id: string) => run(async () => {
    await call('/api/admin/anna-kb/', { method: 'PATCH', body: JSON.stringify({ id, action: 'approve' }) });
    return 'ANNA dùng bài này trong vòng 30 giây.';
  });
  const withdraw = async (id: string) => {
    if (!(await ask(`Ngừng dùng ${titleOf(id)}?`, { body: 'ANNA thôi trả lời theo bài này. Bài vẫn còn trong kho để dùng lại sau.', confirmLabel: 'Ngừng dùng' }))) return;
    run(async () => { await call('/api/admin/anna-kb/', { method: 'PATCH', body: JSON.stringify({ id, action: 'withdraw' }) }); return 'ANNA đã ngừng dùng bài này.'; });
  };
  const remove = async (id: string) => {
    if (!(await ask(`Xóa hẳn ${titleOf(id)}?`, { body: 'Bài bị xóa khỏi kho và ANNA thôi dùng. Không hoàn tác được.', confirmLabel: 'Xóa bài' }))) return;
    run(async () => { await call(`/api/admin/anna-kb/?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); if (open === id) setOpen(''); return 'Đã xóa bài.'; });
  };

  const shown = useMemo(() => (rows || []).filter(r =>
    (!status || r.status === status) && (!audience || r.draft.audience === audience) &&
    matches(search, r.draft.id, r.draft.title, r.draft.answer, r.draft.tags.join(' '), r.draft.questions.join(' '))
  ), [rows, status, audience, search]);

  if (open && rows) {
    const record = open === NEW ? null : rows.find(r => r.draft.id === open) || null;
    if (open !== NEW && !record) return <EmptyState title="Không tìm thấy bài" action={<Button onClick={() => setOpen('')}>Về danh sách</Button>}>Bài {open} không còn trong kho.</EmptyState>;
    return (
      <ArticleEditor key={`${open}:${record?.updatedAt || 0}`} record={record} canDraft={canDraft} canPublish={canPublish} busy={busy}
        onBack={() => { setOpen(''); setMsg(''); }}
        onWithdraw={withdraw} onDelete={remove} onOpen={show}
        onSaved={(r, note) => { setRows(list => [...(list || []).filter(x => x.draft.id !== r.draft.id && x.draft.id !== open), r]); setMsg(note); if (r.draft.id !== open) setOpen(r.draft.id); }}
        msg={msg} />
    );
  }

  const counts = (rows || []).reduce((n, r) => ({ ...n, [r.status]: (n[r.status] || 0) + 1 }), {} as Record<string, number>);
  return (
    <div className="blk-stack">
      <PageHeader title="Kho tri thức ANNA"
        description="Chỉ cần viết tiêu đề và nội dung. ANNA tự đọc, tự ghi nhớ và trả lời khách bằng lời của mình."
        actions={canDraft && <Button variant="primary" onClick={() => show(NEW)}><Plus size={16} /> Thêm bài</Button>} />
      {msg && <p className="adm-inline-msg" role="status">{msg}</p>}
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !rows ? <LoadingState /> : (
        <>
          <FilterBar search={search} onSearch={setSearch} placeholder="Tìm theo tiêu đề, nội dung…">
            <select aria-label="Lọc theo trạng thái" value={status} onChange={e => setStatus(e.target.value as KbStatus | '')}>
              <option value="">Mọi trạng thái ({rows.length})</option>
              {(Object.keys(KB_STATUS) as KbStatus[]).map(s => <option key={s} value={s}>{KB_STATUS[s].label} ({counts[s] || 0})</option>)}
            </select>
            <select aria-label="Lọc theo phạm vi" value={audience} onChange={e => setAudience(e.target.value as KbAudience | '')}>
              <option value="">Mọi phạm vi</option>
              <option value="public">Trả lời khách</option><option value="internal">Nội bộ</option>
            </select>
          </FilterBar>
          <div className="kb-list"><DataTable caption="Bài trong kho tri thức" rows={shown} rowKey={r => r.draft.id} onRowClick={r => show(r.draft.id)}
            empty={rows.length ? <EmptyState title="Không có bài khớp bộ lọc" /> : (
              <EmptyState title="Kho chưa có bài nào"
                action={canDraft && <Button variant="primary" loading={busy} onClick={seed}>Nhập 8 bài mẫu</Button>}>
                Nhập 8 bài mẫu theo tài liệu &ldquo;Kho tri thức DANAVA&rdquo; (ở trạng thái nháp) để sửa dần, hoặc bấm Thêm bài để viết bài đầu tiên.
              </EmptyState>
            )}
            columns={[
              { key: 'title', header: 'Bài', primary: true, cell: r => <><b>{r.draft.title || '(chưa có tiêu đề)'}</b><small className="kb-snip">{r.draft.answer}</small></> },
              { key: 'status', header: 'Trạng thái', cell: r => <span className="ax-badges">
                <StatusBadge tone={TONE[r.status]}>{KB_STATUS[r.status].label}</StatusBadge>
                {r.draft.audience === 'internal' && <StatusBadge tone="accent">Nội bộ</StatusBadge>}
                {r.live && !inEffect(r.live) && <StatusBadge tone="danger">Ngoài hiệu lực</StatusBadge>}
              </span> },
              { key: 'upd', header: 'Sửa gần nhất', hideOnMobile: true, cell: r => <>{timeAgo(r.updatedAt)}<small>{r.updatedBy}</small></> }
            ]}
            actions={r => [
              { label: 'Mở bài', onSelect: () => show(r.draft.id) },
              { label: r.status === 'changed' ? 'Dùng bản sửa' : 'Cho ANNA dùng', onSelect: () => approve(r.draft.id), hidden: !canPublish || r.status === 'approved' },
              { label: 'Ngừng dùng', onSelect: () => withdraw(r.draft.id), hidden: !canPublish || !r.live },
              { label: 'Xóa', danger: true, onSelect: () => remove(r.draft.id), hidden: !canPublish }
            ]} /></div>
          {rows.length > 0 && rows.length < 8 && canDraft && <p className="field-note">Thiếu bài mẫu? <Button variant="ghost" size="sm" disabled={busy} onClick={seed}>Nhập các bài mẫu còn thiếu</Button> (bài đã có mã sẽ được giữ nguyên).</p>}
          <TryQuestion onOpen={show} />
        </>
      )}
    </div>
  );
}

type Source = { kind: 'article' | 'doc' | 'site'; id?: string; title: string };
type TryResult = { answer: string; error?: string; mode: 'semantic' | 'keyword'; sources: Source[] };
const SOURCE_KIND: Record<Source['kind'], string> = { article: 'Bài', doc: 'Tài liệu', site: 'Trang web' };

/** Hỏi thử như khách: câu trả lời thật của ANNA, kèm các bài ANNA đã đọc. */
function TryQuestion({ onOpen }: { onOpen?: (id: string) => void }) {
  const [q, setQ] = useState('');
  const [r, setR] = useState<(TryResult & { q: string }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    const text = q.trim();
    if (!text || loading) return;
    setLoading(true); setErr(''); setR(null);
    try { setR({ ...await call<TryResult>('/api/admin/anna-kb/try/', { method: 'POST', body: JSON.stringify({ q: text }) }), q: text }); }
    catch (x) { setErr((x as Error).message); }
    setLoading(false);
  }
  return (
    <Card title="Hỏi thử ANNA" description="Nhắn như khách thật: không dấu, viết tắt, nói vòng đều được. Đây là câu trả lời khách sẽ nhận.">
      <form className="kb-ask" onSubmit={submit}>
        <input aria-label="Câu hỏi thử" value={q} maxLength={500} onChange={e => setQ(e.target.value)} placeholder="Ví dụ: phòng tập của em có 2 chi nhánh thì xài gói nào?" />
        <Button type="submit" variant="navy" loading={loading} disabled={!q.trim()}><Send size={15} /> Hỏi</Button>
      </form>
      <div aria-live="polite">
        {err && <p className="adm-inline-msg is-error">{err}</p>}
        {loading && <p className="field-note">ANNA đang trả lời…</p>}
        {r && (
          <div className="kb-chat">
            <p className="kb-chat__q">{r.q}</p>
            {r.answer && <div className="kb-chat__a"><AnswerText text={r.answer} /></div>}
            {r.error && <p className="adm-inline-msg is-error">{r.error}</p>}
            {r.sources.length > 0
              ? <div className="kb-chat__src"><small>Nội dung liên quan ANNA đã đọc</small>{r.sources.map((s, i) => s.id && onOpen
                ? <button key={i} type="button" onClick={() => onOpen(s.id!)}>{SOURCE_KIND[s.kind]}: {s.title}</button>
                : <span key={i}>{SOURCE_KIND[s.kind]}: {s.title}</span>)}</div>
              : <p className="field-note">Kho chưa có nội dung liên quan. Viết thêm một bài cho câu hỏi này để ANNA trả lời được.</p>}
          </div>
        )}
      </div>
    </Card>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="ldp-field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

type Form = Pick<KbArticle, 'title' | 'answer' | 'audience' | 'conditions' | 'handoff' | 'sourceRef' | 'effectiveFrom' | 'expiresAt'>;
const formOf = (a?: KbArticle): Form => ({
  title: a?.title || '', answer: a?.answer || '', audience: a?.audience || 'public', conditions: a?.conditions || '',
  handoff: a?.handoff || '', sourceRef: a?.sourceRef || '', effectiveFrom: a?.effectiveFrom || '', expiresAt: a?.expiresAt || ''
});

function ArticleEditor({ record, canDraft, canPublish, busy, msg, onBack, onSaved, onWithdraw, onDelete, onOpen }: {
  record: Row | null; canDraft: boolean; canPublish: boolean; busy: boolean; msg: string;
  onBack: () => void; onSaved: (r: Row, note: string) => void;
  onWithdraw: (id: string) => void; onDelete: (id: string) => void; onOpen: (id: string) => void;
}) {
  const [first] = useState(() => formOf(record?.draft));
  const [a, setA] = useState<Form>(first);
  const [saving, setSaving] = useState<'' | 'draft' | 'publish'>('');
  const [err, setErr] = useState('');
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setA(x => ({ ...x, [k]: v }));
  const dirty = !record || JSON.stringify(first) !== JSON.stringify(a);
  const filled = !!a.title.trim() && !!a.answer.trim();
  const st = record?.status;
  const internal = a.audience === 'internal';
  const questions = record?.draft.questions || [], tags = record?.draft.tags || [];

  async function save(publish: boolean) {
    setSaving(publish ? 'publish' : 'draft'); setErr('');
    try {
      const v = await call<{ record: Row; learned: boolean }>('/api/admin/anna-kb/', { method: 'POST', body: JSON.stringify({ article: a, id: record?.draft.id, publish }) });
      const done = !publish ? 'Đã lưu nháp. ANNA chưa dùng nội dung này.'
        : v.record.draft.audience === 'internal' ? 'Đã lưu bài nội bộ. ANNA không dùng bài này để trả lời khách.'
          : 'Đã dạy ANNA. Bài có hiệu lực trong vòng 30 giây, bạn có thể hỏi thử bên dưới.';
      onSaved(v.record, v.learned ? done : `${done} AI chưa ghi nhớ được từ khóa (Gemini bận hoặc chưa có khóa); bài vẫn được lưu, mở lại và lưu sau để AI ghi nhớ.`);
    } catch (e) { setErr((e as Error).message); }
    setSaving('');
  }

  return (
    <div className="blk-stack">
      <PageHeader title={record ? record.draft.title || record.draft.id : 'Dạy ANNA điều mới'}
        back={<Button variant="ghost" size="sm" onClick={onBack}>← Kho tri thức</Button>}
        description={record && st ? <><StatusBadge tone={TONE[st]}>{KB_STATUS[st].label}</StatusBadge> Sửa {timeAgo(record.updatedAt)} bởi {record.updatedBy}</> : undefined}
        actions={<>
          {record && canPublish && <Button variant="ghost" disabled={busy || !!saving} onClick={() => onDelete(record.draft.id)}>Xóa</Button>}
          {record?.live && canPublish && <Button variant="ghost" disabled={busy || !!saving} onClick={() => onWithdraw(record.draft.id)}>Ngừng dùng</Button>}
          {canDraft && <Button variant={canPublish ? 'secondary' : 'primary'} loading={saving === 'draft'} disabled={busy || !!saving || !dirty || !filled} onClick={() => save(false)}>Lưu nháp</Button>}
          {canPublish && <Button variant="primary" loading={saving === 'publish'} disabled={busy || !!saving || !filled || (!dirty && st === 'approved')} onClick={() => save(true)}>{internal ? 'Lưu bài nội bộ' : <><Sparkles size={15} /> Lưu &amp; dạy ANNA</>}</Button>}
        </>} />
      {(err || msg) && <p className={`adm-inline-msg${err ? ' is-error' : ''}`} role={err ? 'alert' : 'status'}>{err || msg}</p>}
      <div className="kb-edit">
        <Card>
          <fieldset disabled={!canDraft || !!saving} className="kb-form">
            <Field label="Tiêu đề"><input value={a.title} maxLength={KB_LIMITS.title} onChange={e => set('title', e.target.value)} placeholder="Ví dụ: App hội viên giúp khách làm gì?" /></Field>
            <Field label="Nội dung" hint={`Viết như đang giải thích cho nhân viên mới, hoặc dán thông tin có sẵn. ${a.answer.length.toLocaleString('vi-VN')}/${KB_LIMITS.answer.toLocaleString('vi-VN')} ký tự`}>
              <textarea className="kb-body" rows={13} value={a.answer} maxLength={KB_LIMITS.answer} onChange={e => set('answer', e.target.value)} placeholder="Những điều ANNA cần biết về chủ đề này…" />
            </Field>
            <label className="kb-check"><input type="checkbox" checked={internal} onChange={e => set('audience', e.target.checked ? 'internal' : 'public')} />
              <span>Chỉ dành cho nội bộ<small>ANNA không dùng bài này để trả lời khách.</small></span></label>
            <details className="kb-more">
              <summary>Tùy chọn thêm</summary>
              <div>
                <Field label="Ngày hết hiệu lực" hint="Dành cho giá, ưu đãi. Để trống là không hết hạn."><input type="date" value={a.expiresAt} onChange={e => set('expiresAt', e.target.value)} /></Field>
                {first.effectiveFrom && <Field label="Hiệu lực từ"><input type="date" value={a.effectiveFrom} onChange={e => set('effectiveFrom', e.target.value)} /></Field>}
                {first.conditions && <Field label="Điều kiện áp dụng"><textarea rows={2} value={a.conditions} onChange={e => set('conditions', e.target.value)} /></Field>}
                {first.handoff && <Field label="Khi nào chuyển nhân viên"><textarea rows={2} value={a.handoff} onChange={e => set('handoff', e.target.value)} /></Field>}
                {first.sourceRef && <Field label="Nguồn"><input value={a.sourceRef} maxLength={500} onChange={e => set('sourceRef', e.target.value)} /></Field>}
              </div>
            </details>
          </fieldset>
        </Card>
        <Card className="kb-mem" title="ANNA ghi nhớ" description="AI tự tạo khi lưu, bạn không cần nhập.">
          {questions.length + tags.length ? <>
            {questions.length > 0 && <><h4>Khách có thể hỏi</h4><ul>{questions.map(q => <li key={q}>{q}</li>)}</ul></>}
            {tags.length > 0 && <><h4>Từ khóa</h4><p className="kb-tags">{tags.map(t => <span key={t}>{t}</span>)}</p></>}
          </> : <p className="field-note">Sau khi lưu, các cách khách hay hỏi và từ khóa sẽ hiện ở đây.</p>}
        </Card>
      </div>
      {record?.live && st === 'changed' && (
        <Card title="Bản ANNA đang dùng" description="Được thay khi bạn bấm Lưu & dạy ANNA.">
          <p className="kb-live"><b>{record.live.title}</b>{record.live.answer}</p>
        </Card>
      )}
      {record?.live && !internal && <TryQuestion onOpen={id => { if (id !== record.draft.id) onOpen(id); }} />}
    </div>
  );
}
