'use client';
/**
 * Tài nguyên → Landing LadiPage: sổ quản lý mọi landing làm trên LadiPage (link + mật khẩu xem trước).
 *  - Thẻ từng landing: mở link, sao chép link / mật khẩu, "Sao chép để gửi" (link + mật khẩu một lần), hạn chạy.
 *  - Dán nhanh: dán cả đoạn chat Zalo/Messenger → tự tách link và mật khẩu, xem lại rồi lưu một lần.
 *  - Lọc theo trạng thái, khách hàng, người phụ trách; tìm không dấu.
 * Dữ liệu ở API /api/admin/ladi-sites/ (bảng ladi_sites), không nằm trong nội dung website công khai.
 */
import { Check, ClipboardPaste, Copy, ExternalLink, Eye, EyeOff, KeyRound, Pencil, Plus, Send, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { LADI_STATUS, daysLeft, emptyLadi, nameFromUrl, normalizeUrl, parsePasted, shareText, type LadiInput, type LadiSite, type LadiStatus } from '@/lib/ladi-sites';
import { csrfToken, timeAgo } from '../adminData';
import { ActionMenu, Button, Modal, StatusBadge, ask } from './kit';
import { Empty, ErrorBox, Loading, SearchBar, matches, useCan, usePaged } from './ui';

async function call<T>(method: string, body?: unknown, query = ''): Promise<T> {
  const r = await fetch('/api/admin/ladi-sites/' + query, {
    method, cache: 'no-store',
    headers: method === 'GET' ? {} : { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || (r.status === 403 ? 'Bạn không có quyền thao tác này.' : 'Không kết nối được máy chủ.'));
  return out as T;
}

/** Nút sao chép: đổi thành dấu tích 1,5 giây sau khi chép. */
function CopyBtn({ text, label, children, variant = 'ghost' }: { text: string; label: string; children?: ReactNode; variant?: 'ghost' | 'primary' | 'secondary' }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1500);
  };
  return children
    ? <Button size="sm" variant={variant} onClick={copy} aria-label={label}>{done ? <Check size={15} /> : <Send size={15} />}{done ? 'Đã chép' : children}</Button>
    : <button type="button" className={`ldp-copy${done ? ' is-done' : ''}`} onClick={copy} aria-label={label} title={label}>{done ? <Check size={15} /> : <Copy size={15} />}</button>;
}

const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };

function ExpiryChip({ expires }: { expires: string }) {
  const d = daysLeft(expires);
  if (d === null) return null;
  const tone = d < 0 ? 'is-over' : d <= 7 ? 'is-soon' : '';
  const date = expires.split('-').reverse().join('/');
  return <span className={`ldp-chip ${tone}`} title={`Hạn: ${date}`}>{d < 0 ? `Quá hạn ${-d} ngày` : d === 0 ? 'Hết hạn hôm nay' : `Còn ${d} ngày`} · {date}</span>;
}

function SiteCard({ x, canEdit, onEdit, onDelete }: { x: LadiSite; canEdit: boolean; onEdit: () => void; onDelete: () => void }) {
  const [show, setShow] = useState(false);
  const st = LADI_STATUS[x.status];
  return (
    <article className={`ldp-card ldp-card--${x.status}`}>
      <div className="ldp-card__head">
        <span className="ldp-card__mark" aria-hidden="true">{(x.client || x.name).trim().charAt(0).toUpperCase() || 'L'}</span>
        <div className="ldp-card__title">
          <b title={x.name}>{x.name}</b>
          <small>{x.client || 'Chưa gắn khách hàng'}{x.owner ? ` · ${x.owner}` : ''}</small>
        </div>
        <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
        {canEdit && <ActionMenu actions={[
          { label: 'Sửa thông tin', icon: <Pencil size={15} />, onSelect: onEdit },
          { label: 'Xoá khỏi sổ', icon: <Trash2 size={15} />, onSelect: onDelete, danger: true }
        ]} />}
      </div>

      <div className="ldp-row">
        <span className="ldp-row__label">Link</span>
        <a className="ldp-row__value ldp-link" href={x.url} target="_blank" rel="noopener noreferrer" title={x.url}>{host(x.url)}<ExternalLink size={13} aria-hidden="true" /></a>
        <CopyBtn text={x.url} label="Sao chép link" />
      </div>
      <div className="ldp-row">
        <span className="ldp-row__label">Mật khẩu</span>
        {x.password ? (
          <>
            <code className="ldp-row__value ldp-pass">{show ? x.password : '•'.repeat(Math.min(10, Math.max(6, x.password.length)))}</code>
            <button type="button" className="ldp-copy" onClick={() => setShow(s => !s)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} title={show ? 'Ẩn' : 'Hiện'}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
            <CopyBtn text={x.password} label="Sao chép mật khẩu" />
          </>
        ) : <span className="ldp-row__value ldp-muted">Không đặt mật khẩu</span>}
      </div>

      {x.note && <p className="ldp-card__note">{x.note}</p>}

      <div className="ldp-card__foot">
        <span className="ldp-card__meta">
          <ExpiryChip expires={x.expires} />
          <small>Cập nhật {timeAgo(x.updatedAt)}{x.updatedBy ? ` · ${x.updatedBy}` : ''}</small>
        </span>
        <CopyBtn text={shareText(x)} label="Sao chép tên, link và mật khẩu để gửi" variant="secondary">Sao chép để gửi</CopyBtn>
      </div>
    </article>
  );
}

/** Ô nhập dùng chung trong hộp thoại. */
function Field({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return <label className={`ldp-field${wide ? ' ldp-field--wide' : ''}`}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

function SiteForm({ value, set, clients, owners }: { value: LadiInput; set: (p: Partial<LadiInput>) => void; clients: string[]; owners: string[] }) {
  return (
    <div className="ldp-form">
      <datalist id="ldp-clients">{clients.map(c => <option key={c} value={c} />)}</datalist>
      <datalist id="ldp-owners">{owners.map(c => <option key={c} value={c} />)}</datalist>
      <Field label="Link landing *" wide>
        <input value={value.url} maxLength={300} required placeholder="https://tenlanding.ladi.site/" autoFocus inputMode="url"
          onChange={e => set({ url: e.target.value })}
          onBlur={e => { const u = normalizeUrl(e.target.value); if (u) set({ url: u, ...(value.name ? {} : { name: nameFromUrl(u) }) }); }} />
      </Field>
      <Field label="Mật khẩu xem">
        <input value={value.password} maxLength={60} placeholder="vd. 500447" autoComplete="off" spellCheck={false} onChange={e => set({ password: e.target.value })} />
      </Field>
      <Field label="Tên landing">
        <input value={value.name} maxLength={120} placeholder="vd. Khai trương CN Hải Châu" onChange={e => set({ name: e.target.value })} />
      </Field>
      <Field label="Khách hàng / dự án">
        <input value={value.client} maxLength={120} list="ldp-clients" placeholder="vd. Gym Thành Công" onChange={e => set({ client: e.target.value })} />
      </Field>
      <Field label="Người phụ trách">
        <input value={value.owner} maxLength={80} list="ldp-owners" placeholder="vd. Lê Tấn Thành" onChange={e => set({ owner: e.target.value })} />
      </Field>
      <Field label="Trạng thái">
        <select value={value.status} onChange={e => set({ status: e.target.value as LadiStatus })}>
          {(Object.keys(LADI_STATUS) as LadiStatus[]).map(k => <option key={k} value={k}>{LADI_STATUS[k].label}</option>)}
        </select>
      </Field>
      <Field label="Hạn chạy / hạn gói" hint="Trống = không có hạn. Sắp hết hạn (≤ 7 ngày) sẽ được nhắc.">
        <input type="date" value={value.expires} onChange={e => set({ expires: e.target.value })} />
      </Field>
      <Field label="Ghi chú" wide>
        <textarea rows={3} value={value.note} maxLength={1000} placeholder="Mục đích, kênh quảng cáo, form nối về đâu…" onChange={e => set({ note: e.target.value })} />
      </Field>
    </div>
  );
}

type PasteRow = { url: string; password: string; name: string; keep: boolean };

function PasteDialog({ open, onOpenChange, existing, clients, owners, onSaved }: {
  open: boolean; onOpenChange: (o: boolean) => void; existing: Set<string>; clients: string[]; owners: string[]; onSaved: (items: LadiSite[]) => void;
}) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState<PasteRow[] | null>(null);
  const [common, setCommon] = useState({ client: '', owner: '', status: 'live' as LadiStatus });
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  useEffect(() => { if (!open) { setText(''); setRows(null); setErr(''); setCommon({ client: '', owner: '', status: 'live' }); } }, [open]);
  const read = () => {
    const found = parsePasted(text).map(r => ({ ...r, keep: !existing.has(r.url) }));
    setErr(found.length ? '' : 'Không tìm thấy link nào trong đoạn đã dán.');
    setRows(found.length ? found : null);
  };
  const setRow = (i: number, p: Partial<PasteRow>) => setRows(rs => rs && rs.map((r, j) => j === i ? { ...r, ...p } : r));
  const chosen = rows?.filter(r => r.keep) || [];
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const { items } = await call<{ items: LadiSite[] }>('POST', { items: chosen.map(r => ({ ...emptyLadi(), ...common, url: r.url, password: r.password, name: r.name })) });
      onSaved(items); onOpenChange(false);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Không lưu được.'); }
    setBusy(false);
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="lg" title="Dán nhanh từ tin nhắn"
      description="Dán nguyên đoạn chat có link LadiPage và mật khẩu. Hệ thống ghép link thứ 1 với mật khẩu thứ 1, link thứ 2 với mật khẩu thứ 2… Bạn xem lại và sửa trước khi lưu."
      footer={rows
        ? <><Button variant="ghost" onClick={() => setRows(null)}>Dán lại</Button><Button variant="primary" loading={busy} disabled={!chosen.length} onClick={save}>Lưu {chosen.length} landing</Button></>
        : <><Button variant="ghost" onClick={() => onOpenChange(false)}>Huỷ</Button><Button variant="primary" disabled={!text.trim()} onClick={read}>Đọc link & mật khẩu</Button></>}>
      {!rows ? (
        <textarea className="ldp-paste" rows={9} value={text} onChange={e => setText(e.target.value)} autoFocus
          placeholder={'https://danava23fc1e49e4.ladi.site/\n500447\nhttps://danava8e16ab1ffe.ladi.site/\n843714'} />
      ) : (
        <div className="ldp-preview">
          <div className="ldp-preview__common">
            <datalist id="ldp-clients-p">{clients.map(c => <option key={c} value={c} />)}</datalist>
            <datalist id="ldp-owners-p">{owners.map(c => <option key={c} value={c} />)}</datalist>
            <Field label="Khách hàng (áp dụng cho tất cả)"><input value={common.client} list="ldp-clients-p" maxLength={120} onChange={e => setCommon(c => ({ ...c, client: e.target.value }))} /></Field>
            <Field label="Người phụ trách"><input value={common.owner} list="ldp-owners-p" maxLength={80} onChange={e => setCommon(c => ({ ...c, owner: e.target.value }))} /></Field>
            <Field label="Trạng thái">
              <select value={common.status} onChange={e => setCommon(c => ({ ...c, status: e.target.value as LadiStatus }))}>
                {(Object.keys(LADI_STATUS) as LadiStatus[]).map(k => <option key={k} value={k}>{LADI_STATUS[k].label}</option>)}
              </select>
            </Field>
          </div>
          <ul className="ldp-preview__list">
            {rows.map((r, i) => (
              <li key={r.url} className={r.keep ? '' : 'is-off'}>
                <input type="checkbox" checked={r.keep} onChange={e => setRow(i, { keep: e.target.checked })} aria-label={`Lưu ${r.url}`} />
                <div className="ldp-preview__main">
                  <input value={r.name} maxLength={120} onChange={e => setRow(i, { name: e.target.value })} aria-label="Tên landing" />
                  <small>{r.url}{existing.has(r.url) && <em> · đã có trong sổ</em>}</small>
                </div>
                <label className="ldp-preview__pass"><KeyRound size={14} aria-hidden="true" />
                  <input value={r.password} maxLength={60} placeholder="mật khẩu" onChange={e => setRow(i, { password: e.target.value })} aria-label="Mật khẩu" spellCheck={false} />
                </label>
              </li>
            ))}
          </ul>
        </div>
      )}
      {err && <p className="ldp-err" role="alert">{err}</p>}
    </Modal>
  );
}

export function LadiSitesScreen() {
  const canEdit = useCan('content.draft');
  const [items, setItems] = useState<LadiSite[] | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [client, setClient] = useState(''), [owner, setOwner] = useState('');
  const [editing, setEditing] = useState<{ id: string; value: LadiInput } | null>(null);
  const [saving, setSaving] = useState(false), [formErr, setFormErr] = useState('');
  const [pasting, setPasting] = useState(false);

  const load = useCallback(() => {
    setLoadErr('');
    call<{ items: LadiSite[] }>('GET').then(r => setItems(r.items)).catch(e => setLoadErr(e instanceof Error ? e.message : 'Không tải được.'));
  }, []);
  useEffect(load, [load]);

  const all = useMemo(() => items || [], [items]);
  const uniq = (k: 'client' | 'owner') => [...new Set(all.map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const clients = useMemo(() => uniq('client'), [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const owners = useMemo(() => uniq('owner'), [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const soon = all.filter(x => { const d = daysLeft(x.expires); return x.status === 'live' && d !== null && d <= 7; });
  const counts = Object.fromEntries((Object.keys(LADI_STATUS) as LadiStatus[]).map(k => [k, all.filter(x => x.status === k).length])) as Record<LadiStatus, number>;

  const shown = all.filter(x =>
    (status === 'soon' ? soon.includes(x) : !status || x.status === status) && (!client || x.client === client) && (!owner || x.owner === owner) &&
    matches(q, x.name, x.url, x.client, x.owner, x.note));
  const { slice, pager, reset } = usePaged(shown, 24);
  useEffect(reset, [q, status, client, owner]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    if (!editing) return;
    setSaving(true); setFormErr('');
    try {
      if (editing.id) {
        const { item } = await call<{ item: LadiSite }>('PUT', { id: editing.id, item: editing.value });
        setItems(xs => (xs || []).map(x => x.id === item.id ? item : x));
      } else {
        const { items: added } = await call<{ items: LadiSite[] }>('POST', { items: [editing.value] });
        setItems(xs => [...added, ...(xs || [])]);
      }
      setEditing(null);
    } catch (e) { setFormErr(e instanceof Error ? e.message : 'Không lưu được.'); }
    setSaving(false);
  };
  const remove = async (x: LadiSite) => {
    if (!(await ask(`Xoá "${x.name}" khỏi sổ?`, { body: 'Chỉ xoá khỏi sổ quản lý của DANAVA, landing trên LadiPage vẫn giữ nguyên.', confirmLabel: 'Xoá' }))) return;
    try { await call('DELETE', undefined, `?id=${encodeURIComponent(x.id)}`); setItems(xs => (xs || []).filter(y => y.id !== x.id)); }
    catch (e) { setLoadErr(e instanceof Error ? e.message : 'Không xoá được.'); }
  };

  if (!items && !loadErr) return <Loading label="Đang tải sổ landing…" />;
  if (!items) return <ErrorBox retry={load}>{loadErr}</ErrorBox>;

  const stats: { id: string; label: string; n: number; tone?: string }[] = [
    { id: '', label: 'Tất cả', n: all.length },
    { id: 'live', label: 'Đang chạy', n: counts.live, tone: 'green' },
    { id: 'draft', label: 'Đang làm', n: counts.draft, tone: 'amber' },
    { id: 'paused', label: 'Tạm dừng', n: counts.paused },
    { id: 'ended', label: 'Đã kết thúc', n: counts.ended },
    ...(soon.length ? [{ id: 'soon', label: 'Sắp / đã hết hạn', n: soon.length, tone: 'red' }] : [])
  ];

  return (
    <div className="ldp">
      <div className="ldp-top">
        <div className="ldp-stats" role="tablist" aria-label="Lọc theo trạng thái">
          {stats.map(s => (
            <button key={s.id || 'all'} type="button" role="tab" aria-selected={status === s.id} className={`ldp-stat${status === s.id ? ' is-on' : ''}${s.tone ? ` ldp-stat--${s.tone}` : ''}`} onClick={() => setStatus(s.id)}>
              <b>{s.n}</b><span>{s.label}</span>
            </button>
          ))}
        </div>
        {canEdit && (
          <div className="ldp-top__actions">
            <Button variant="secondary" onClick={() => setPasting(true)}><ClipboardPaste size={16} />Dán nhanh từ tin nhắn</Button>
            <Button variant="primary" onClick={() => { setFormErr(''); setEditing({ id: '', value: emptyLadi() }); }}><Plus size={16} />Thêm landing</Button>
          </div>
        )}
      </div>

      <SearchBar value={q} onChange={setQ} placeholder="Tìm theo tên, link, khách hàng, ghi chú…">
        {clients.length > 0 && <select value={client} onChange={e => setClient(e.target.value)} aria-label="Khách hàng"><option value="">Mọi khách hàng</option>{clients.map(c => <option key={c}>{c}</option>)}</select>}
        {owners.length > 0 && <select value={owner} onChange={e => setOwner(e.target.value)} aria-label="Người phụ trách"><option value="">Mọi người phụ trách</option>{owners.map(c => <option key={c}>{c}</option>)}</select>}
        {(q || status || client || owner) && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setStatus(''); setClient(''); setOwner(''); }}><X size={14} />Bỏ lọc</Button>}
      </SearchBar>

      {!all.length ? (
        <Empty title="Chưa có landing nào trong sổ" action={canEdit ? <Button variant="primary" onClick={() => setPasting(true)}><ClipboardPaste size={16} />Dán link & mật khẩu đầu tiên</Button> : undefined}>
          Gom mọi landing LadiPage về một chỗ: link, mật khẩu xem, khách hàng, người phụ trách và hạn chạy. Dán nguyên đoạn chat có link + mật khẩu là xong.
        </Empty>
      ) : !shown.length ? (
        <Empty title="Không có landing khớp bộ lọc">Thử bỏ bớt bộ lọc hoặc gõ từ khoá khác.</Empty>
      ) : (
        <>
          <div className="ldp-grid">
            {slice.map(x => <SiteCard key={x.id} x={x} canEdit={canEdit} onEdit={() => { setFormErr(''); setEditing({ id: x.id, value: { name: x.name, url: x.url, password: x.password, client: x.client, owner: x.owner, status: x.status, expires: x.expires, note: x.note } }); }} onDelete={() => remove(x)} />)}
          </div>
          {pager}
        </>
      )}

      <Modal open={!!editing} onOpenChange={o => { if (!o) setEditing(null); }} size="lg" title={editing?.id ? 'Sửa landing' : 'Thêm landing'}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Huỷ</Button><Button variant="primary" loading={saving} disabled={!editing?.value.url.trim()} onClick={save}>{editing?.id ? 'Lưu thay đổi' : 'Thêm vào sổ'}</Button></>}>
        {editing && <SiteForm value={editing.value} set={p => setEditing(e => e && { ...e, value: { ...e.value, ...p } })} clients={clients} owners={owners} />}
        {formErr && <p className="ldp-err" role="alert">{formErr}</p>}
      </Modal>

      <PasteDialog open={pasting} onOpenChange={setPasting} existing={new Set(all.map(x => x.url))} clients={clients} owners={owners}
        onSaved={added => setItems(xs => [...added, ...(xs || [])])} />
    </div>
  );
}
