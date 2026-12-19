'use client';
/**
 * Quản trị → Trợ lý ANNA → Kho tri thức → tab Kho tài liệu.
 * Thả nhiều file một lúc; máy chủ đọc chữ trong file (không gửi file ra ngoài). Mỗi file một nhãn:
 *  - "Công khai · dùng ngay": ANNA tìm trong tài liệu để trả lời khách (cần quyền xuất bản);
 *  - "Cần duyệt": ANNA chưa dùng; bấm "AI soạn bài nháp" để Gemini soạn bài hỏi–đáp, rồi duyệt ở tab Bài trả lời.
 * API: app/api/admin/anna-docs/route.ts, app/api/admin/anna-docs/draft/route.ts.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { FileUp } from 'lucide-react';
import { can } from '@/lib/permissions';
import { csrfToken, timeAgo } from '../adminData';
import { Button, Card, DataTable, EmptyState, ErrorState, FilterBar, LoadingState, Modal, PageHeader, StatusBadge, ask } from './kit';
import { matches, useAdminUser } from './ui';

type DocLabel = 'public' | 'review';
type Doc = {
  id: string; name: string; ext: string; size: number; label: DocLabel; active: boolean; chars: number; truncated: boolean;
  createdAt: number; createdBy: string; updatedAt: number; updatedBy: string; draftedAt: number | null; drafted: number;
};
type Upload = { key: string; name: string; state: 'waiting' | 'reading' | 'done' | 'error'; note: string };

const LABELS: Record<DocLabel, string> = { public: 'Công khai · dùng ngay', review: 'Cần duyệt' };
const ACCEPT = '.pdf,.docx,.xlsx,.pptx,.txt,.md,.csv';
const MAX = 20 * 1024 * 1024;
const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); if (typeof init.body === 'string') headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { cache: 'no-store', ...init, headers });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : r.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : r.status === 413 ? 'File quá lớn (tối đa 20 MB).' : 'Không kết nối được máy chủ.'));
  return v as T;
}

/** Chuyển sang tab Bài trả lời (Admin.tsx nghe sự kiện popstate để đổi tab). */
function openArticlesTab() {
  const url = new URL(location.href);
  url.searchParams.set('tab', 'bai-tra-loi');
  url.searchParams.delete('id');
  history.pushState(history.state, '', url);
  dispatchEvent(new PopStateEvent('popstate'));
}

export function AnnaDocsScreen() {
  const user = useAdminUser();
  const canDraft = can(user.role, 'content.draft');
  const canPublish = can(user.role, 'content.publish');
  const [docs, setDocs] = useState<Doc[] | null>(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState<{ text: string; drafted?: boolean } | null>(null);
  const [busy, setBusy] = useState('');
  const [label, setLabel] = useState<DocLabel>('review');
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [over, setOver] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'' | DocLabel>('');
  const [preview, setPreview] = useState<{ doc: Doc; text: string; more: boolean } | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    setError('');
    call<{ docs: Doc[] }>('/api/admin/anna-docs/').then(v => setDocs(v.docs)).catch(e => setError(e.message));
  }, []);
  useEffect(load, [load]);

  async function upload(files: File[]) {
    if (!files.length) return;
    setMsg(null);
    const list: Upload[] = files.map((f, i) => ({ key: `${Date.now()}-${i}`, name: f.name, state: 'waiting', note: '' }));
    setUploads(u => [...list, ...u].slice(0, 30));
    const set = (key: string, change: Partial<Upload>) => setUploads(u => u.map(x => (x.key === key ? { ...x, ...change } : x)));
    for (let i = 0; i < files.length; i++) {
      const f = files[i], key = list[i].key;
      if (f.size > MAX) { set(key, { state: 'error', note: 'File quá 20 MB.' }); continue; }
      set(key, { state: 'reading', note: 'Đang tải lên và đọc chữ…' });
      try {
        const v = await call<{ doc: Doc }>('/api/admin/anna-docs/', { method: 'POST', body: f, headers: { 'x-file-name': encodeURIComponent(f.name), 'x-doc-label': label } });
        set(key, { state: 'done', note: `Đọc được ${v.doc.chars.toLocaleString('vi-VN')} ký tự${v.doc.truncated ? ' (tài liệu quá dài, chỉ giữ phần đầu)' : ''}.` });
        setDocs(d => [v.doc, ...(d || [])]);
      } catch (e) { set(key, { state: 'error', note: (e as Error).message }); }
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault(); setOver(false);
    if (canDraft) upload([...e.dataTransfer.files]);
  }

  async function run(id: string, job: () => Promise<{ text: string; drafted?: boolean }>) {
    setBusy(id); setMsg(null);
    try { setMsg(await job()); load(); } catch (e) { setMsg({ text: (e as Error).message }); }
    setBusy('');
  }
  const patch = (d: Doc, change: { label?: DocLabel; active?: boolean }, text: string) =>
    run(d.id, async () => { await call('/api/admin/anna-docs/', { method: 'PATCH', body: JSON.stringify({ id: d.id, ...change }) }); return { text }; });
  async function makePublic(d: Doc) {
    if (!(await ask(`Cho ANNA dùng ngay "${d.name}"?`, { body: 'ANNA sẽ trích nội dung tài liệu này để trả lời khách trên website mà không qua duyệt từng câu. Chỉ chọn cho tài liệu đã phát hành công khai, không có giá vốn, chiết khấu hay thông tin nội bộ.', confirmLabel: 'Dùng ngay' }))) return;
    patch(d, { label: 'public', active: true }, `ANNA bắt đầu dùng "${d.name}" trong vòng 30 giây.`);
  }
  async function remove(d: Doc) {
    if (!(await ask(`Xóa "${d.name}"?`, { body: 'Xóa file gốc và chữ đã đọc. Bài nháp AI đã soạn từ tài liệu này vẫn giữ trong tab Bài trả lời.', confirmLabel: 'Xóa tài liệu' }))) return;
    run(d.id, async () => { await call(`/api/admin/anna-docs/?id=${d.id}`, { method: 'DELETE' }); return { text: `Đã xóa "${d.name}".` }; });
  }
  async function draft(d: Doc) {
    if (!(await ask(`AI soạn bài nháp từ "${d.name}"?`, {
      body: `Chữ của tài liệu${d.chars > 80_000 ? ' (80.000 ký tự đầu)' : ''} được gửi cho Gemini (bản miễn phí của Google) để soạn bài hỏi–đáp. Google có thể dùng dữ liệu này để cải thiện dịch vụ, nên đừng dùng với tài liệu có thông tin mật. Bài soạn ra ở trạng thái nháp, ANNA chỉ dùng sau khi được duyệt.`,
      confirmLabel: 'Soạn bài nháp'
    }))) return;
    run(d.id, async () => {
      const v = await call<{ added: number }>('/api/admin/anna-docs/draft/', { method: 'POST', body: JSON.stringify({ id: d.id }) });
      return { text: `AI đã soạn ${v.added} bài nháp từ "${d.name}". Kiểm tra, sửa nếu cần rồi bấm Lưu & dạy ANNA ở tab Bài trả lời.`, drafted: true };
    });
  }
  async function view(d: Doc) {
    try { const v = await call<{ text: string; more: boolean }>(`/api/admin/anna-docs/?id=${d.id}&view=text`); setPreview({ doc: d, ...v }); }
    catch (e) { setMsg({ text: (e as Error).message }); }
  }

  const shown = useMemo(() => (docs || []).filter(d => (!filter || d.label === filter) && matches(search, d.name, d.createdBy)), [docs, filter, search]);
  const live = (docs || []).filter(d => d.label === 'public' && d.active).length;

  return (
    <div className="blk-stack">
      <PageHeader title="Kho tài liệu"
        description={<>Thả tài liệu của DANAVA vào đây (PDF, Word, Excel, PowerPoint, TXT/CSV, tối đa 20 MB mỗi file). Máy chủ tự đọc chữ trong file. ANNA đang dùng <b>{live}</b> tài liệu công khai.</>} />
      {canDraft && (
        <Card>
          <div className={`ax-drop${over ? ' is-over' : ''}`} onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={onDrop}>
            <FileUp size={28} aria-hidden="true" />
            <b>Kéo thả nhiều file vào đây</b>
            <span>hoặc <Button size="sm" onClick={() => input.current?.click()}>Chọn file</Button></span>
            <input ref={input} type="file" multiple accept={ACCEPT} hidden onChange={e => { upload([...(e.target.files || [])]); e.target.value = ''; }} />
          </div>
          <fieldset className="ax-drop__label">
            <legend>Nhãn cho các file sắp tải lên</legend>
            <label><input type="radio" name="doc-label" checked={label === 'review'} onChange={() => setLabel('review')} /> <b>Cần duyệt</b> <small>ANNA chưa dùng. AI soạn bài hỏi–đáp, người phụ trách duyệt từng bài. Dùng cho tài liệu nội bộ, bảng giá chưa công bố, tài liệu cũ.</small></label>
            <label className={canPublish ? '' : 'is-disabled'}><input type="radio" name="doc-label" disabled={!canPublish} checked={label === 'public'} onChange={() => setLabel('public')} /> <b>Công khai · dùng ngay</b> <small>ANNA trích tài liệu để trả lời khách ngay. Chỉ cho tài liệu đã phát hành (hồ sơ năng lực, brochure…).{!canPublish && ' Cần quyền xuất bản.'}</small></label>
          </fieldset>
          {uploads.length > 0 && (
            <ul className="ax-uploads">
              {uploads.map(u => (
                <li key={u.key} className={`is-${u.state}`}><b>{u.name}</b> <small>{u.state === 'waiting' ? 'Đang chờ…' : u.note}</small></li>
              ))}
            </ul>
          )}
        </Card>
      )}
      {msg && (
        <p className="adm-inline-msg" role="status">
          {msg.text} {msg.drafted && <Button size="sm" variant="ghost" onClick={openArticlesTab}>Mở tab Bài trả lời →</Button>}
        </p>
      )}
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !docs ? <LoadingState /> : (
        <>
          <FilterBar search={search} onSearch={setSearch} placeholder="Tìm theo tên tài liệu…">
            <select aria-label="Lọc theo nhãn" value={filter} onChange={e => setFilter(e.target.value as DocLabel | '')}>
              <option value="">Mọi nhãn ({docs.length})</option>
              <option value="public">{LABELS.public}</option>
              <option value="review">{LABELS.review}</option>
            </select>
          </FilterBar>
          <DataTable caption="Tài liệu trong kho" rows={shown} rowKey={d => d.id} onRowClick={view}
            empty={<EmptyState title={docs.length ? 'Không có tài liệu khớp bộ lọc' : 'Chưa có tài liệu nào'}>{!docs.length && 'Thả file vào khung phía trên để bắt đầu.'}</EmptyState>}
            columns={[
              { key: 'name', header: 'Tài liệu', primary: true, cell: d => <><b>{d.name}</b><small>{d.ext.toUpperCase()} · {kb(d.size)} · {d.chars.toLocaleString('vi-VN')} ký tự{d.truncated ? ' (đã cắt bớt)' : ''}</small></> },
              { key: 'label', header: 'Nhãn', cell: d => d.label === 'public'
                ? <StatusBadge tone={d.active ? 'success' : 'neutral'}>{d.active ? 'ANNA đang dùng' : 'Công khai · đang tắt'}</StatusBadge>
                : <StatusBadge tone="warning">Cần duyệt</StatusBadge> },
              { key: 'ai', header: 'Bài AI đã soạn', hideOnMobile: true, cell: d => d.draftedAt ? <>{d.drafted} bài<small>{timeAgo(d.draftedAt)}</small></> : '—' },
              { key: 'up', header: 'Tải lên', hideOnMobile: true, cell: d => <>{timeAgo(d.createdAt)}<small>{d.createdBy}</small></> }
            ]}
            actions={d => [
              { label: 'Xem chữ đã đọc', onSelect: () => view(d) },
              { label: 'Tải file gốc', onSelect: () => { location.href = `/api/admin/anna-docs/?id=${d.id}&download=1`; } },
              { label: busy === d.id ? 'AI đang soạn…' : 'AI soạn bài nháp', onSelect: () => draft(d), hidden: !canDraft, disabled: !!busy },
              { label: 'Cho ANNA dùng ngay (công khai)', onSelect: () => makePublic(d), hidden: !canPublish || (d.label === 'public' && d.active) },
              { label: 'Tạm tắt', onSelect: () => patch(d, { active: false }, `ANNA thôi dùng "${d.name}".`), hidden: !canPublish || d.label !== 'public' || !d.active },
              { label: 'Chuyển về Cần duyệt', onSelect: () => patch(d, { label: 'review' }, `"${d.name}" đã chuyển về Cần duyệt, ANNA thôi dùng.`), hidden: !canPublish || d.label !== 'public' },
              { label: 'Xóa', danger: true, onSelect: () => remove(d), hidden: !canPublish }
            ]} />
          {busy && <p className="field-note" role="status">Đang xử lý… AI soạn bài có thể mất 20–60 giây.</p>}
        </>
      )}
      <Modal open={!!preview} onOpenChange={o => { if (!o) setPreview(null); }} title={preview?.doc.name || ''} description="Chữ máy chủ đọc được từ file. Đây là nội dung ANNA / AI sẽ đọc." size="lg">
        <pre className="ax-doc-text">{preview?.text}{preview?.more ? '\n\n… (còn tiếp, chỉ hiện 50.000 ký tự đầu)' : ''}</pre>
      </Modal>
    </div>
  );
}
