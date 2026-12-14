'use client';
/**
 * Quản trị → Trợ lý ANNA → Kho tri thức.
 * Bài nháp chỉ ANNA thấy sau khi được duyệt; sửa bài đã duyệt tạo bản chờ duyệt, ANNA vẫn dùng bản cũ tới khi duyệt lại.
 * API: app/api/admin/anna-kb/route.ts. Dữ liệu và tìm kiếm: lib/anna-kb.ts.
 */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { can } from '@/lib/permissions';
import { KB_AUDIENCES, KB_STATUS, inEffect, type KbArticle, type KbAudience, type KbRecord, type KbStatus } from '@/lib/anna-kb';
import { csrfToken, timeAgo } from '../adminData';
import { Button, Card, DataTable, EmptyState, ErrorState, FilterBar, LoadingState, PageHeader, StatusBadge, ask, type Tone } from './kit';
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

const blank = (): KbArticle => ({
  id: '', title: '', product: '', language: 'vi', audience: 'public', ownerRole: '', questions: [], answer: '',
  conditions: '', handoff: '', sourceRef: '', effectiveFrom: '', expiresAt: '', tags: []
});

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
    return v.added ? `Đã nhập ${v.added} bài mẫu ở trạng thái nháp. Kiểm tra nguồn, sửa nội dung rồi bấm Duyệt.` : 'Các bài mẫu đã có sẵn trong kho.';
  });
  const approve = (id: string) => run(async () => {
    await call('/api/admin/anna-kb/', { method: 'PATCH', body: JSON.stringify({ id, action: 'approve' }) });
    return `Đã duyệt ${id}. ANNA dùng bài này trong vòng 30 giây.`;
  });
  const withdraw = async (id: string) => {
    if (!(await ask(`Thu hồi ${id}?`, { body: 'ANNA sẽ ngừng dùng bài này. Bản đang soạn vẫn được giữ để duyệt lại sau.', confirmLabel: 'Thu hồi' }))) return;
    run(async () => { await call('/api/admin/anna-kb/', { method: 'PATCH', body: JSON.stringify({ id, action: 'withdraw' }) }); return `Đã thu hồi ${id}.`; });
  };
  const remove = async (id: string) => {
    if (!(await ask(`Xóa hẳn ${id}?`, { body: 'Xóa cả bản đang soạn và bản đã duyệt. Không hoàn tác được.', confirmLabel: 'Xóa bài' }))) return;
    run(async () => { await call(`/api/admin/anna-kb/?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); if (open === id) setOpen(''); return `Đã xóa ${id}.`; });
  };

  const shown = useMemo(() => (rows || []).filter(r =>
    (!status || r.status === status) && (!audience || r.draft.audience === audience) &&
    matches(search, r.draft.id, r.draft.title, r.draft.product, r.draft.tags.join(' '), r.draft.questions.join(' '))
  ), [rows, status, audience, search]);

  if (open && rows) {
    const record = open === NEW ? null : rows.find(r => r.draft.id === open) || null;
    if (open !== NEW && !record) return <EmptyState title="Không tìm thấy bài" action={<Button onClick={() => setOpen('')}>Về danh sách</Button>}>Bài {open} không còn trong kho.</EmptyState>;
    return (
      <ArticleEditor key={`${open}:${record?.updatedAt || 0}`} record={record} canDraft={canDraft} canPublish={canPublish} busy={busy}
        onBack={() => { setOpen(''); setMsg(''); }}
        onApprove={approve} onWithdraw={withdraw} onDelete={remove}
        onSaved={(r, note) => { setRows(list => [...(list || []).filter(x => x.draft.id !== r.draft.id && x.draft.id !== open), r]); setMsg(note); if (r.draft.id !== open) setOpen(r.draft.id); }}
        msg={msg} />
    );
  }

  const counts = (rows || []).reduce((n, r) => ({ ...n, [r.status]: (n[r.status] || 0) + 1 }), {} as Record<string, number>);
  return (
    <div className="blk-stack">
      <PageHeader title="Kho tri thức ANNA"
        description="Mỗi bài là một câu trả lời chuẩn. Sửa bài đã duyệt không ảnh hưởng ANNA cho tới khi duyệt lại."
        actions={canDraft && <Button variant="primary" onClick={() => show(NEW)}><Plus size={16} /> Thêm bài</Button>} />
      {msg && <p className="adm-inline-msg" role="status">{msg}</p>}
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !rows ? <LoadingState /> : (
        <>
          <FilterBar search={search} onSearch={setSearch} placeholder="Tìm theo mã, tiêu đề, câu hỏi, thẻ…">
            <select aria-label="Lọc theo trạng thái" value={status} onChange={e => setStatus(e.target.value as KbStatus | '')}>
              <option value="">Mọi trạng thái ({rows.length})</option>
              {(Object.keys(KB_STATUS) as KbStatus[]).map(s => <option key={s} value={s}>{KB_STATUS[s].label} ({counts[s] || 0})</option>)}
            </select>
            <select aria-label="Lọc theo phạm vi" value={audience} onChange={e => setAudience(e.target.value as KbAudience | '')}>
              <option value="">Mọi phạm vi</option>
              {(Object.keys(KB_AUDIENCES) as KbAudience[]).map(a => <option key={a} value={a}>{a === 'public' ? 'Công khai' : 'Nội bộ'}</option>)}
            </select>
          </FilterBar>
          <DataTable caption="Bài trong kho tri thức" rows={shown} rowKey={r => r.draft.id} onRowClick={r => show(r.draft.id)}
            empty={rows.length ? <EmptyState title="Không có bài khớp bộ lọc" /> : (
              <EmptyState title="Kho chưa có bài nào"
                action={canDraft && <Button variant="primary" loading={busy} onClick={seed}>Nhập 8 bài mẫu</Button>}>
                Nhập 8 bài mẫu theo tài liệu &ldquo;Kho tri thức DANAVA&rdquo; (ở trạng thái nháp), rồi sửa nguồn và duyệt từng bài.
              </EmptyState>
            )}
            columns={[
              { key: 'title', header: 'Bài', primary: true, cell: r => <><b>{r.draft.title || '(chưa có tiêu đề)'}</b><small>{r.draft.id}{r.draft.product ? ` · ${r.draft.product}` : ''}</small></> },
              { key: 'aud', header: 'Phạm vi', cell: r => r.draft.audience === 'public' ? 'Công khai' : <StatusBadge tone="accent">Nội bộ</StatusBadge> },
              { key: 'status', header: 'Trạng thái', cell: r => <StatusBadge tone={TONE[r.status]}>{KB_STATUS[r.status].label}</StatusBadge> },
              { key: 'effect', header: 'Hiệu lực', hideOnMobile: true, cell: r => r.live ? (inEffect(r.live) ? (r.live.expiresAt ? `đến ${r.live.expiresAt}` : 'Đang hiệu lực') : <StatusBadge tone="danger">Ngoài hiệu lực</StatusBadge>) : '—' },
              { key: 'ver', header: 'Phiên bản', hideOnMobile: true, cell: r => r.live ? `v${r.live.version} · ${r.live.reviewedBy}` : '—' },
              { key: 'upd', header: 'Sửa gần nhất', hideOnMobile: true, cell: r => <>{timeAgo(r.updatedAt)}<small>{r.updatedBy}</small></> }
            ]}
            actions={r => [
              { label: 'Mở bài', onSelect: () => show(r.draft.id) },
              { label: r.status === 'changed' ? 'Duyệt bản sửa' : 'Duyệt', onSelect: () => approve(r.draft.id), hidden: !canPublish || r.status === 'approved' },
              { label: 'Thu hồi', onSelect: () => withdraw(r.draft.id), hidden: !canPublish || !r.live },
              { label: 'Xóa', danger: true, onSelect: () => remove(r.draft.id), hidden: !canPublish }
            ]} />
          {rows.length > 0 && rows.length < 8 && canDraft && <p className="field-note">Thiếu bài mẫu? <Button variant="ghost" size="sm" disabled={busy} onClick={seed}>Nhập các bài mẫu còn thiếu</Button> (bài đã có mã sẽ được giữ nguyên).</p>}
          <TryQuestion rows={rows} />
        </>
      )}
    </div>
  );
}

type TryResult = { mode: 'semantic' | 'keyword'; articles: { id: string; title: string; score: number }[]; passages: { doc: string; name: string; text: string; score: number }[]; site: { title: string; score: number }[] };

/** Gõ thử câu hỏi của khách → xem ANNA sẽ đọc tài liệu nào (máy chủ tìm đúng như khi ANNA trả lời khách). */
function TryQuestion({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState('');
  const [r, setR] = useState<TryResult | null>(null);
  const [loading, setLoading] = useState(false);
  const approved = rows.filter(x => x.live).length;
  useEffect(() => {
    const text = q.trim();
    if (!text) { setR(null); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      setLoading(true);
      call<TryResult>(`/api/admin/anna-kb/try/?q=${encodeURIComponent(text)}`, { signal: ctl.signal })
        .then(setR).catch(() => {}).finally(() => setLoading(false));
    }, 450);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q, approved]);
  const pct = (n: number) => `${Math.round(n * 100)}% gần nghĩa`;
  return (
    <Card title="Thử câu hỏi của khách" description="Gõ câu hỏi như khách thật (không dấu, viết tắt, nói vòng đều được) để xem ANNA sẽ đọc bài và tài liệu nào trước khi trả lời. Chỉ bài công khai đã duyệt và tài liệu công khai đang bật được dùng.">
      <label className="ax-search"><span className="ax-sr">Câu hỏi thử</span>
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Ví dụ: phòng tập của em có 2 chi nhánh thì xài gói nào?" />
      </label>
      {q.trim() && (loading && !r ? <p className="field-note">Đang tìm…</p> : r && (
        <>
          <p className="field-note">{r.mode === 'semantic' ? 'Gemini tìm theo nghĩa của câu hỏi.' : 'Đang tìm theo chữ (máy chủ chưa có khóa Gemini hoặc Gemini tạm lỗi / hết lượt miễn phí).'}</p>
          {r.articles.length + r.passages.length + r.site.length ? (
            <ol className="ax-kb-hits">
              {r.articles.map(h => <li key={h.id}><b>{h.title}</b> <small>Bài {h.id}{r.mode === 'semantic' && h.score > 0 ? ` · ${pct(h.score)}` : ''}</small></li>)}
              {r.site.map((h, i) => <li key={`s-${i}`}><b>Trang website: {h.title}</b> <small>{r.mode === 'semantic' && h.score > 0 ? pct(h.score) : ''}</small></li>)}
              {r.passages.map((h, i) => <li key={`${h.doc}-${i}`}><b>Tài liệu: {h.name}</b> <small>{r.mode === 'semantic' && h.score > 0 ? pct(h.score) : ''}</small><br /><small>{h.text}…</small></li>)}
            </ol>
          ) : <p className="field-note">Không có bài hay tài liệu nào liên quan: ANNA sẽ trả lời theo dữ liệu website và mời khách để lại thông tin. Nên viết thêm bài cho câu hỏi này.</p>}
        </>
      ))}
    </Card>
  );
}

function Field({ label, hint, wide, children }: { label: string; hint?: string; wide?: boolean; children: ReactNode }) {
  return <label className={`ldp-field${wide ? ' ldp-field--wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function ArticleEditor({ record, canDraft, canPublish, busy, msg, onBack, onSaved, onApprove, onWithdraw, onDelete }: {
  record: Row | null; canDraft: boolean; canPublish: boolean; busy: boolean; msg: string;
  onBack: () => void; onSaved: (r: Row, note: string) => void;
  onApprove: (id: string) => void; onWithdraw: (id: string) => void; onDelete: (id: string) => void;
}) {
  const [a, setA] = useState<KbArticle>(() => record ? { ...record.draft } : blank());
  const [questions, setQuestions] = useState(() => a.questions.join('\n'));
  const [tags, setTags] = useState(() => a.tags.join(', '));
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');
  const set = <K extends keyof KbArticle>(k: K, v: KbArticle[K]) => setA(x => ({ ...x, [k]: v }));
  const full = { ...a, questions: questions.split('\n'), tags: tags.split(',') };
  const dirty = !record || JSON.stringify({ ...record.draft }) !== JSON.stringify({ ...a, questions: questions.split('\n').map(s => s.trim()).filter(Boolean), tags: tags.split(',').map(s => s.trim()).filter(Boolean) });
  const readOnly = !canDraft;

  async function save() {
    setSaving(true); setErr('');
    try {
      const v = await call<{ record: Row }>('/api/admin/anna-kb/', { method: 'POST', body: JSON.stringify({ article: { ...full, id: full.id.trim().toUpperCase() }, previousId: record?.draft.id }) });
      onSaved(v.record, record?.live ? 'Đã lưu bản sửa. ANNA vẫn dùng bản đã duyệt cho tới khi bạn bấm Duyệt.' : 'Đã lưu bài (nháp). Bấm Duyệt để ANNA bắt đầu dùng bài này.');
    } catch (e) { setErr((e as Error).message); }
    setSaving(false);
  }

  const st = record?.status;
  return (
    <div className="blk-stack">
      <PageHeader title={record ? record.draft.title || record.draft.id : 'Bài mới'}
        back={<Button variant="ghost" size="sm" onClick={onBack}>← Kho tri thức</Button>}
        description={record ? <>{record.draft.id} · {st && <StatusBadge tone={TONE[st]}>{KB_STATUS[st].label}</StatusBadge>}{record.live && <> · đang dùng v{record.live.version}, duyệt bởi {record.live.reviewedBy} {timeAgo(record.live.reviewedAt)}</>}</> : 'Điền câu trả lời chuẩn rồi bấm Lưu bài; người có quyền xuất bản duyệt trước khi ANNA dùng.'}
        actions={<>
          {canDraft && <Button variant="primary" loading={saving} disabled={busy || !dirty} onClick={save}>Lưu bài</Button>}
          {record && canPublish && st !== 'approved' && <Button variant="navy" disabled={busy || saving || dirty} title={dirty ? 'Lưu bài trước khi duyệt' : undefined} onClick={() => onApprove(record.draft.id)}>{st === 'changed' ? 'Duyệt bản sửa' : 'Duyệt'}</Button>}
          {record?.live && canPublish && <Button disabled={busy} onClick={() => onWithdraw(record.draft.id)}>Thu hồi</Button>}
          {record && canPublish && <Button variant="danger" disabled={busy} onClick={() => onDelete(record.draft.id)}>Xóa</Button>}
        </>} />
      {(err || msg) && <p className={`adm-inline-msg${err ? ' is-error' : ''}`} role={err ? 'alert' : 'status'}>{err || msg}</p>}
      <Card>
        <fieldset disabled={readOnly} className="ldp-form" style={{ border: 0, padding: 0, margin: 0 }}>
          <Field label="Mã bài" hint="Chữ in hoa, số và gạch ngang, ví dụ STUDIO-003. Đổi mã sẽ cần duyệt lại."><input value={a.id} maxLength={40} onChange={e => set('id', e.target.value.toUpperCase())} placeholder="STUDIO-003" /></Field>
          <Field label="Tiêu đề"><input value={a.title} maxLength={200} onChange={e => set('title', e.target.value)} /></Field>
          <Field label="Phạm vi" hint="Bài nội bộ chỉ dành cho nhân viên đăng nhập, không bao giờ hiện cho khách.">
            <select value={a.audience} onChange={e => set('audience', e.target.value as KbAudience)}>{(Object.keys(KB_AUDIENCES) as KbAudience[]).map(k => <option key={k} value={k}>{KB_AUDIENCES[k]}</option>)}</select>
          </Field>
          <Field label="Sản phẩm / dịch vụ" hint="Ví dụ danava-studio, website, su-kien, danava-go, cong-ty"><input value={a.product} maxLength={60} onChange={e => set('product', e.target.value.toLowerCase())} /></Field>
          <Field label="Người phụ trách bài" hint="Vai trò chịu trách nhiệm nội dung, ví dụ chu-san-pham-studio"><input value={a.ownerRole} maxLength={60} onChange={e => set('ownerRole', e.target.value.toLowerCase())} /></Field>
          <Field label="Thẻ" hint="Cách nhau bằng dấu phẩy"><input value={tags} onChange={e => setTags(e.target.value)} placeholder="pilates, đa cơ sở" /></Field>
          <Field wide label="Câu hỏi thường gặp" hint="Mỗi dòng một cách khách hay hỏi. Càng nhiều cách hỏi, ANNA càng dễ tìm đúng bài."><textarea rows={4} value={questions} onChange={e => setQuestions(e.target.value)} /></Field>
          <Field wide label="Câu trả lời chuẩn" hint="Viết đúng như muốn ANNA nói. Không ghi giá nếu chưa có nguồn công bố."><textarea rows={7} value={a.answer} maxLength={6000} onChange={e => set('answer', e.target.value)} /></Field>
          <Field wide label="Điều kiện áp dụng"><textarea rows={2} value={a.conditions} onChange={e => set('conditions', e.target.value)} /></Field>
          <Field wide label="Khi nào chuyển người phụ trách"><textarea rows={2} value={a.handoff} onChange={e => set('handoff', e.target.value)} /></Field>
          <Field wide label="Nguồn" hint="Đường dẫn trên website (bắt đầu bằng /) để ANNA gắn link cho khách, hoặc tên tài liệu gốc kèm phiên bản."><input value={a.sourceRef} maxLength={500} onChange={e => set('sourceRef', e.target.value)} placeholder="/giai-phap/danava-studio/" /></Field>
          <Field label="Hiệu lực từ" hint="Để trống: có hiệu lực ngay khi duyệt"><input type="date" value={a.effectiveFrom} onChange={e => set('effectiveFrom', e.target.value)} /></Field>
          <Field label="Hết hiệu lực" hint="Để trống: không hết hạn. Nên đặt cho bài có giá hoặc ưu đãi."><input type="date" value={a.expiresAt} onChange={e => set('expiresAt', e.target.value)} /></Field>
        </fieldset>
      </Card>
      {record?.live && st === 'changed' && (
        <Card title={`Bản ANNA đang dùng (v${record.live.version})`} description="Sẽ được thay khi bạn duyệt bản sửa.">
          <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{record.live.answer}</p>
        </Card>
      )}
    </div>
  );
}
