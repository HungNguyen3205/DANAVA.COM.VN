'use client';
/**
 * Tài nguyên → Landing LadiPage: sổ quản lý mọi landing làm trên LadiPage (link + mật khẩu xem trước).
 *  - Thẻ từng landing: mở link, sao chép link / mật khẩu, "Sao chép để gửi" (link + mật khẩu một lần), hạn chạy.
 *  - Dán nhanh: dán cả đoạn chat Zalo/Messenger → tự tách link và mật khẩu, xem lại rồi lưu một lần.
 *  - Hai loại (tab): "Landing tự sinh" (hệ thống tạo, chỉ cần link + mật khẩu) và "Web làm cho khách"
 *    (tên miền & hosting, thời gian làm, báo giá, hợp đồng, hoá đơn / công nợ).
 *  - Báo giá, hợp đồng, hoá đơn của web làm cho khách: trạng thái, số tiền, ngày, link Drive và file đính kèm (riêng tư, ./files API).
 *  - Lọc theo trạng thái, khách hàng, người phụ trách, landing chưa ký hợp đồng; tìm không dấu.
 * Dữ liệu ở API /api/admin/ladi-sites/ (bảng ladi_sites), không nằm trong nội dung website công khai.
 */
import { ArrowLeftRight, Banknote, Briefcase, CalendarClock, Check, ClipboardPaste, Copy, Download, ExternalLink, Eye, EyeOff, FileSignature, Globe, KeyRound, Link2, Paperclip, Pencil, Plus, Receipt, Send, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CONTRACT_STATUS, INVOICE_STATUS, LADI_KIND, cleanDomain, LADI_FILE_ACCEPT, LADI_FILE_MAX, LADI_FILES_PER_DOC, LADI_STATUS, QUOTE_STATUS, daysLeft, emptyLadi, formatVnd, nameFromUrl, normalizeUrl, parsePasted, shareText,
  type ContractStatus, type InvoiceStatus, type LadiContract, type LadiDomain, type LadiInvoice, type LadiKind, type LadiTimeline, type LadiFile, type LadiInput, type LadiQuote, type LadiSite, type LadiStatus, type QuoteStatus
} from '@/lib/ladi-sites';
import { csrfToken, timeAgo } from '../adminData';
import { ActionMenu, Button, Modal, StatusBadge, TabBar, ask } from './kit';
import { Empty, ErrorBox, Loading, SearchBar, matches, useCan, usePaged, useQueryParam } from './ui';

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

const fileUrl = (f: LadiFile, download = false) => `/api/admin/ladi-sites/files/?id=${f.id}&name=${encodeURIComponent(f.name)}${download ? '&download=1' : ''}`;
const fileSize = (n: number) => n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const fileExt = (name: string) => (name.split('.').pop() || '').toUpperCase().slice(0, 4);

async function uploadFile(file: File): Promise<LadiFile> {
  if (file.size > LADI_FILE_MAX) throw new Error(`"${file.name}" lớn hơn 15 MB.`);
  const r = await fetch('/api/admin/ladi-sites/files/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'x-csrf-token': await csrfToken(), 'x-file-name': encodeURIComponent(file.name) },
    body: file
  });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`"${file.name}": ${out.error || (r.status === 413 ? 'File tối đa 15 MB.' : 'Không tải lên được.')}`);
  return out.file as LadiFile;
}

type DocTab = 'info' | 'domain' | 'quote' | 'contract' | 'invoice';
const vnDate = (d: string) => d ? d.split('-').reverse().join('/') : '';
/** Còn phải thu của một web: theo hoá đơn, nếu chưa có hoá đơn thì theo giá trị hợp đồng đã ký. */
const owed = (x: LadiSite) => x.invoice.amount ? Math.max(0, x.invoice.amount - x.invoice.paid) : x.contract.status === 'signed' ? x.contract.value : 0;
const collected = (x: LadiSite) => x.invoice.status === 'paid' ? Math.max(x.invoice.paid, x.invoice.amount) : x.invoice.paid;

/** Một dòng Báo giá / Hợp đồng trên thẻ landing. */
function DocLine({ icon, label, status, detail, files, link, onOpen, canEdit }: {
  icon: ReactNode; label: string; status: { label: string; tone: 'neutral' | 'info' | 'success' | 'danger' | 'warning' }; detail: string; files: LadiFile[]; link: string; onOpen: () => void; canEdit: boolean;
}) {
  const empty = status.tone === 'neutral' && !files.length && !link && !detail;
  return (
    <div className={`ldp-doc${empty ? ' is-empty' : ''}`}>
      <span className="ldp-doc__icon" aria-hidden="true">{icon}</span>
      <div className="ldp-doc__main">
        <span className="ldp-doc__top"><b>{label}</b>{!empty && <StatusBadge tone={status.tone}>{status.label}</StatusBadge>}{detail && <em>{detail}</em>}</span>
        {(files.length > 0 || link) && (
          <span className="ldp-doc__files">
            {files.slice(0, 3).map(f => <a key={f.id} href={fileUrl(f)} target="_blank" rel="noopener" title={`${f.name} · ${fileSize(f.size)}`}><Paperclip size={12} aria-hidden="true" />{f.name}</a>)}
            {files.length > 3 && <button type="button" onClick={onOpen}>+{files.length - 3} file</button>}
            {link && <a href={link} target="_blank" rel="noopener noreferrer" title={link}><Link2 size={12} aria-hidden="true" />Link</a>}
          </span>
        )}
      </div>
      {canEdit && <button type="button" className="ldp-doc__add" onClick={onOpen}>{empty ? <><Plus size={13} />Thêm</> : 'Sửa'}</button>}
    </div>
  );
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

function ExpiryChip({ expires, label = '', warn = 7 }: { expires: string; label?: string; warn?: number }) {
  const d = daysLeft(expires);
  if (d === null) return null;
  const tone = d < 0 ? 'is-over' : d <= warn ? 'is-soon' : '';
  const date = vnDate(expires);
  return <span className={`ldp-chip ${tone}`} title={`${label || 'Hạn'}: ${date}`}>{label ? `${label}: ` : ''}{d < 0 ? `quá hạn ${-d} ngày` : d === 0 ? 'hết hạn hôm nay' : `còn ${d} ngày`} · {date}</span>;
}

/** Tên miền + hosting và thời gian làm web (chỉ web làm cho khách). */
function ClientInfo({ x, onOpen, canEdit }: { x: LadiSite; onOpen: () => void; canEdit: boolean }) {
  const { domain: dm, timeline: t } = x;
  const late = !t.delivered && t.deadline ? daysLeft(t.deadline) : null;
  const hasDomain = dm.name || dm.expires || dm.hostingExpires, hasTime = t.start || t.deadline || t.delivered;
  return (
    <div className="ldp-client">
      <div className="ldp-client__row">
        <Globe size={14} aria-hidden="true" />
        {hasDomain ? (
          <span className="ldp-client__val">
            {dm.name ? <a href={`https://${dm.name}`} target="_blank" rel="noopener noreferrer"><b>{dm.name}</b></a> : <b className="ldp-muted">Chưa ghi tên miền</b>}
            {dm.provider && <small>{dm.provider}</small>}
            <ExpiryChip expires={dm.expires} label="Tên miền" warn={30} />
            <ExpiryChip expires={dm.hostingExpires} label="Hosting" warn={30} />
          </span>
        ) : <span className="ldp-client__val ldp-muted">Chưa có thông tin tên miền</span>}
      </div>
      <div className="ldp-client__row">
        <CalendarClock size={14} aria-hidden="true" />
        {hasTime ? (
          <span className="ldp-client__val">
            {t.start && <small>Bắt đầu {vnDate(t.start)}</small>}
            {t.deadline && <small>Hạn bàn giao {vnDate(t.deadline)}</small>}
            {t.delivered ? <span className="ldp-chip is-done">Đã bàn giao {vnDate(t.delivered)}</span>
              : late !== null && <span className={`ldp-chip ${late < 0 ? 'is-over' : late <= 3 ? 'is-soon' : ''}`}>{late < 0 ? `Trễ ${-late} ngày` : late === 0 ? 'Bàn giao hôm nay' : `Còn ${late} ngày`}</span>}
          </span>
        ) : <span className="ldp-client__val ldp-muted">Chưa có thời gian làm</span>}
      </div>
      {canEdit && <button type="button" className="ldp-doc__add ldp-client__edit" onClick={onOpen}>Sửa</button>}
    </div>
  );
}

function SiteCard({ x, canEdit, onEdit, onDelete, onSwitch }: { x: LadiSite; canEdit: boolean; onEdit: (tab?: DocTab) => void; onDelete: () => void; onSwitch: () => void }) {
  const client = x.kind === 'client';
  const [show, setShow] = useState(false);
  const st = LADI_STATUS[x.status];
  return (
    <article className={`ldp-card ldp-card--${x.status} ldp-card--${x.kind}`}>
      <div className="ldp-card__head">
        <span className="ldp-card__mark" aria-hidden="true">{((x.client || x.name).replace(/\[[^\]]*\]/g, '').match(/[\p{L}\d]/u)?.[0] || 'L').toUpperCase()}</span>
        <div className="ldp-card__title">
          <b title={x.name}>{x.name}</b>
          <small>{x.client || 'Chưa gắn khách hàng'}{x.owner ? ` · ${x.owner}` : ''}</small>
        </div>
        <StatusBadge tone={st.tone}>{st.label}</StatusBadge>
        {canEdit && <ActionMenu actions={[
          { label: 'Sửa thông tin', icon: <Pencil size={15} />, onSelect: () => onEdit('info') },
          { label: 'Tên miền & thời gian', icon: <Globe size={15} />, onSelect: () => onEdit('domain'), hidden: !client },
          { label: 'Báo giá', icon: <Receipt size={15} />, onSelect: () => onEdit('quote'), hidden: !client },
          { label: 'Hợp đồng', icon: <FileSignature size={15} />, onSelect: () => onEdit('contract'), hidden: !client },
          { label: 'Hoá đơn', icon: <Banknote size={15} />, onSelect: () => onEdit('invoice'), hidden: !client },
          { label: client ? 'Chuyển sang "Landing tự sinh"' : 'Chuyển sang "Web làm cho khách"', icon: <ArrowLeftRight size={15} />, onSelect: onSwitch },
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

      {client && <ClientInfo x={x} onOpen={() => onEdit('domain')} canEdit={canEdit} />}

      {client && <div className="ldp-docs">
        <DocLine icon={<Receipt size={15} />} label="Báo giá" status={QUOTE_STATUS[x.quote.status]} detail={formatVnd(x.quote.amount)}
          files={x.quote.files} link={x.quote.link} onOpen={() => onEdit('quote')} canEdit={canEdit} />
        <DocLine icon={<FileSignature size={15} />} label="Hợp đồng" status={CONTRACT_STATUS[x.contract.status]} detail={[x.contract.number, formatVnd(x.contract.value)].filter(Boolean).join(' · ')}
          files={x.contract.files} link={x.contract.link} onOpen={() => onEdit('contract')} canEdit={canEdit} />
        <DocLine icon={<Banknote size={15} />} label="Hoá đơn" status={INVOICE_STATUS[x.invoice.status]}
          detail={[x.invoice.number, x.invoice.amount ? (x.invoice.status === 'partial' ? `đã thu ${formatVnd(x.invoice.paid)} / ${formatVnd(x.invoice.amount)}` : formatVnd(x.invoice.amount)) : ''].filter(Boolean).join(' · ')}
          files={x.invoice.files} link={x.invoice.link} onOpen={() => onEdit('invoice')} canEdit={canEdit} />
      </div>}

      {x.note && <p className="ldp-card__note">{x.note}</p>}

      <div className="ldp-card__foot">
        <span className="ldp-card__meta">
          {!client && <ExpiryChip expires={x.expires} label="Hạn chạy" />}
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

/** Ô nhập tiền VNĐ: hiện dấu chấm phân cách, lưu số nguyên. */
function MoneyInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <span className="ldp-money">
      <input inputMode="numeric" value={value ? value.toLocaleString('vi-VN') : ''} placeholder="0"
        onChange={e => { const n = Number(e.target.value.replace(/\D/g, '').slice(0, 13)); onChange(Number.isFinite(n) ? n : 0); }} />
      <span>đ</span>
    </span>
  );
}

/** Khu thả file: kéo thả hoặc bấm chọn; tải lên ngay, hiện danh sách file đã đính kèm. */
function FileDrop({ files, onChange, what }: { files: LadiFile[]; onChange: (f: LadiFile[]) => void; what: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0), [err, setErr] = useState(''), [over, setOver] = useState(false);
  const latest = useRef(files);
  latest.current = files;
  const add = async (list: FileList | null) => {
    if (!list?.length) return;
    const room = LADI_FILES_PER_DOC - latest.current.length;
    const picked = [...list].slice(0, Math.max(0, room));
    setErr(list.length > room ? `Mỗi mục tối đa ${LADI_FILES_PER_DOC} file.` : '');
    for (const f of picked) {
      setBusy(b => b + 1);
      try { const up = await uploadFile(f); onChange([...latest.current, up]); latest.current = [...latest.current, up]; }
      catch (e) { setErr(e instanceof Error ? e.message : 'Không tải lên được.'); }
      setBusy(b => b - 1);
    }
  };
  return (
    <div className="ldp-files">
      <div className={`ldp-drop${over ? ' is-over' : ''}`} role="button" tabIndex={0}
        onClick={() => input.current?.click()} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
        onDragOver={e => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
        <Upload size={20} aria-hidden="true" />
        <b>{busy ? `Đang tải lên ${busy} file…` : `Kéo thả file ${what} vào đây`}</b>
        <small>hoặc bấm để chọn · PDF, Word, Excel, ảnh, ZIP · tối đa 15 MB/file</small>
        <input ref={input} type="file" multiple accept={LADI_FILE_ACCEPT} hidden onChange={e => { add(e.target.files); e.target.value = ''; }} />
      </div>
      {files.length > 0 && (
        <ul className="ldp-filelist">
          {files.map(f => (
            <li key={f.id}>
              <span className="ldp-filelist__ext">{fileExt(f.name)}</span>
              <a href={fileUrl(f)} target="_blank" rel="noopener" className="ldp-filelist__name" title={f.name}>{f.name}</a>
              <small>{fileSize(f.size)}</small>
              <a className="ldp-copy" href={fileUrl(f, true)} aria-label={`Tải ${f.name}`} title="Tải về"><Download size={15} /></a>
              <button type="button" className="ldp-copy" aria-label={`Gỡ ${f.name}`} title="Gỡ file" onClick={() => onChange(files.filter(y => y.id !== f.id))}><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      {err && <p className="ldp-err" role="alert">{err}</p>}
    </div>
  );
}

function QuoteForm({ value, set }: { value: LadiQuote; set: (p: Partial<LadiQuote>) => void }) {
  return (
    <div className="ldp-form">
      <Field label="Trạng thái báo giá">
        <select value={value.status} onChange={e => set({ status: e.target.value as QuoteStatus })}>
          {(Object.keys(QUOTE_STATUS) as QuoteStatus[]).map(k => <option key={k} value={k}>{QUOTE_STATUS[k].label}</option>)}
        </select>
      </Field>
      <Field label="Tổng báo giá"><MoneyInput value={value.amount} onChange={amount => set({ amount })} /></Field>
      <Field label="Ngày gửi báo giá"><input type="date" value={value.date} onChange={e => set({ date: e.target.value })} /></Field>
      <Field label="Link báo giá (Google Drive, Sheet…)">
        <input value={value.link} maxLength={500} inputMode="url" placeholder="https://drive.google.com/…" onChange={e => set({ link: e.target.value })} />
      </Field>
      <div className="ldp-field ldp-field--wide"><span>File báo giá</span><FileDrop files={value.files} onChange={files => set({ files })} what="báo giá" /></div>
    </div>
  );
}

function ContractForm({ value, set }: { value: LadiContract; set: (p: Partial<LadiContract>) => void }) {
  return (
    <div className="ldp-form">
      <Field label="Trạng thái hợp đồng">
        <select value={value.status} onChange={e => set({ status: e.target.value as ContractStatus })}>
          {(Object.keys(CONTRACT_STATUS) as ContractStatus[]).map(k => <option key={k} value={k}>{CONTRACT_STATUS[k].label}</option>)}
        </select>
      </Field>
      <Field label="Số hợp đồng"><input value={value.number} maxLength={60} placeholder="vd. 012/2026/HĐ-DANAVA" onChange={e => set({ number: e.target.value })} /></Field>
      <Field label="Giá trị hợp đồng"><MoneyInput value={value.value} onChange={v => set({ value: v })} /></Field>
      <Field label="Ngày ký"><input type="date" value={value.date} onChange={e => set({ date: e.target.value })} /></Field>
      <Field label="Link hợp đồng (Google Drive…)" wide>
        <input value={value.link} maxLength={500} inputMode="url" placeholder="https://drive.google.com/…" onChange={e => set({ link: e.target.value })} />
      </Field>
      <div className="ldp-field ldp-field--wide"><span>File hợp đồng (bản scan đã ký, phụ lục…)</span><FileDrop files={value.files} onChange={files => set({ files })} what="hợp đồng" /></div>
    </div>
  );
}

function DomainForm({ domain, timeline, setDomain, setTimeline }: { domain: LadiDomain; timeline: LadiTimeline; setDomain: (p: Partial<LadiDomain>) => void; setTimeline: (p: Partial<LadiTimeline>) => void }) {
  return (
    <div className="ldp-form">
      <p className="ldp-form__group ldp-field--wide"><Globe size={15} aria-hidden="true" />Tên miền & hosting</p>
      <Field label="Tên miền">
        <input value={domain.name} maxLength={120} placeholder="vd. gymthanhcong.vn" spellCheck={false} onChange={e => setDomain({ name: e.target.value })} onBlur={e => setDomain({ name: cleanDomain(e.target.value) })} />
      </Field>
      <Field label="Mua ở đâu / tài khoản quản lý">
        <input value={domain.provider} maxLength={80} placeholder="vd. Mắt Bão (tài khoản DANAVA)" onChange={e => setDomain({ provider: e.target.value })} />
      </Field>
      <Field label="Hạn tên miền" hint="Nhắc khi còn ≤ 30 ngày."><input type="date" value={domain.expires} onChange={e => setDomain({ expires: e.target.value })} /></Field>
      <Field label="Hạn hosting / gói LadiPage"><input type="date" value={domain.hostingExpires} onChange={e => setDomain({ hostingExpires: e.target.value })} /></Field>
      <p className="ldp-form__group ldp-field--wide"><CalendarClock size={15} aria-hidden="true" />Thời gian làm web</p>
      <Field label="Ngày bắt đầu"><input type="date" value={timeline.start} onChange={e => setTimeline({ start: e.target.value })} /></Field>
      <Field label="Hạn bàn giao"><input type="date" value={timeline.deadline} onChange={e => setTimeline({ deadline: e.target.value })} /></Field>
      <Field label="Ngày bàn giao thực tế" hint="Trống = chưa bàn giao (sẽ nhắc khi trễ hạn)."><input type="date" value={timeline.delivered} onChange={e => setTimeline({ delivered: e.target.value })} /></Field>
    </div>
  );
}

function InvoiceForm({ value, set }: { value: LadiInvoice; set: (p: Partial<LadiInvoice>) => void }) {
  const left = Math.max(0, value.amount - value.paid);
  return (
    <div className="ldp-form">
      <Field label="Trạng thái thanh toán">
        <select value={value.status} onChange={e => { const status = e.target.value as InvoiceStatus; set(status === 'paid' ? { status, paid: value.amount } : { status }); }}>
          {(Object.keys(INVOICE_STATUS) as InvoiceStatus[]).map(k => <option key={k} value={k}>{INVOICE_STATUS[k].label}</option>)}
        </select>
      </Field>
      <Field label="Số hoá đơn"><input value={value.number} maxLength={60} placeholder="vd. 0000123" onChange={e => set({ number: e.target.value })} /></Field>
      <Field label="Tổng tiền hoá đơn"><MoneyInput value={value.amount} onChange={amount => set({ amount })} /></Field>
      <Field label="Đã thu" hint={value.amount ? (left ? `Còn phải thu ${formatVnd(left)}` : 'Đã thu đủ') : undefined}>
        <MoneyInput value={value.paid} onChange={paid => set({ paid, status: value.amount && paid >= value.amount ? 'paid' : paid > 0 ? 'partial' : value.status === 'paid' || value.status === 'partial' ? 'unpaid' : value.status })} />
      </Field>
      <Field label="Ngày xuất hoá đơn"><input type="date" value={value.date} onChange={e => set({ date: e.target.value })} /></Field>
      <Field label="Link hoá đơn điện tử / tra cứu">
        <input value={value.link} maxLength={500} inputMode="url" placeholder="https://…" onChange={e => set({ link: e.target.value })} />
      </Field>
      <div className="ldp-field ldp-field--wide"><span>File hoá đơn, phiếu thu, chứng từ chuyển khoản</span><FileDrop files={value.files} onChange={files => set({ files })} what="hoá đơn" /></div>
    </div>
  );
}

function SiteForm({ value, set, clients, owners }: { value: LadiInput; set: (p: Partial<LadiInput>) => void; clients: string[]; owners: string[] }) {
  return (
    <div className="ldp-form">
      <div className="ldp-field ldp-field--wide">
        <span>Loại</span>
        <div className="ldp-kindpick" role="radiogroup" aria-label="Loại landing">
          {(Object.keys(LADI_KIND) as LadiKind[]).map(k => (
            <button key={k} type="button" role="radio" aria-checked={value.kind === k} className={value.kind === k ? 'is-on' : ''} onClick={() => set({ kind: k })}>
              {k === 'auto' ? <Sparkles size={16} /> : <Briefcase size={16} />}
              <b>{LADI_KIND[k].label}</b>
              <small>{k === 'auto' ? 'Hệ thống tự tạo, chỉ cần link + mật khẩu' : 'Có tên miền, thời gian, báo giá, hợp đồng, hoá đơn'}</small>
            </button>
          ))}
        </div>
      </div>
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
      {value.kind === 'auto' && (
        <Field label="Hạn chạy / hạn gói" hint="Trống = không có hạn. Sắp hết hạn (≤ 7 ngày) sẽ được nhắc.">
          <input type="date" value={value.expires} onChange={e => set({ expires: e.target.value })} />
        </Field>
      )}
      <Field label="Ghi chú" wide>
        <textarea rows={3} value={value.note} maxLength={1000} placeholder="Mục đích, kênh quảng cáo, form nối về đâu…" onChange={e => set({ note: e.target.value })} />
      </Field>
    </div>
  );
}

type PasteRow = { url: string; password: string; name: string; keep: boolean };

function PasteDialog({ open, onOpenChange, existing, clients, owners, onSaved, kind }: {
  kind: LadiKind; open: boolean; onOpenChange: (o: boolean) => void; existing: Set<string>; clients: string[]; owners: string[]; onSaved: (items: LadiSite[]) => void;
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
      const { items } = await call<{ items: LadiSite[] }>('POST', { items: chosen.map(r => ({ ...emptyLadi(), ...common, kind, url: r.url, password: r.password, name: r.name })) });
      onSaved(items); onOpenChange(false);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Không lưu được.'); }
    setBusy(false);
  };
  return (
    <Modal open={open} onOpenChange={onOpenChange} size="lg" title={`Dán nhanh vào "${LADI_KIND[kind].label}"`}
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

/** Phần sửa được của một landing (bỏ id, thời gian, người sửa). */
function valueOf(x: LadiSite): LadiInput {
  const { id: _id, createdAt: _c, updatedAt: _u, updatedBy: _b, ...value } = x;
  return value;
}

export function LadiSitesScreen() {
  const canEdit = useCan('content.draft');
  const [items, setItems] = useState<LadiSite[] | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [q, setQ] = useState(''), [status, setStatus] = useState(''), [client, setClient] = useState(''), [owner, setOwner] = useState('');
  const [editing, setEditing] = useState<{ id: string; value: LadiInput; tab: DocTab } | null>(null);
  const [saving, setSaving] = useState(false), [formErr, setFormErr] = useState('');
  const [pasting, setPasting] = useState(false);
  const [kindParam, setKindParam] = useQueryParam('loai', 'auto');
  const kind: LadiKind = kindParam === 'client' ? 'client' : 'auto';
  const isClient = kind === 'client';

  const load = useCallback(() => {
    setLoadErr('');
    call<{ items: LadiSite[] }>('GET').then(r => setItems(r.items)).catch(e => setLoadErr(e instanceof Error ? e.message : 'Không tải được.'));
  }, []);
  useEffect(load, [load]);

  const every = useMemo(() => items || [], [items]);
  const all = useMemo(() => every.filter(x => x.kind === kind), [every, kind]);
  const uniq = (k: 'client' | 'owner') => [...new Set(all.map(x => x[k]).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
  const clients = useMemo(() => uniq('client'), [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const owners = useMemo(() => uniq('owner'), [all]); // eslint-disable-line react-hooks/exhaustive-deps
  const noContract = isClient ? all.filter(x => (x.status === 'live' || x.status === 'draft') && x.contract.status !== 'signed') : [];
  const unpaid = isClient ? all.filter(x => owed(x) > 0) : [];
  const signedTotal = all.reduce((n, x) => n + (x.contract.status === 'signed' ? x.contract.value : 0), 0);
  const collectedTotal = all.reduce((n, x) => n + collected(x), 0), owedTotal = unpaid.reduce((n, x) => n + owed(x), 0);
  const soon = all.filter(x => {
    if (x.status === 'ended') return false;
    if (!isClient) { const d = daysLeft(x.expires); return x.status === 'live' && d !== null && d <= 7; }
    return [x.domain.expires, x.domain.hostingExpires].some(e => { const d = daysLeft(e); return d !== null && d <= 30; })
      || (!x.timeline.delivered && (daysLeft(x.timeline.deadline) ?? 99) < 0);
  });
  const counts = Object.fromEntries((Object.keys(LADI_STATUS) as LadiStatus[]).map(k => [k, all.filter(x => x.status === k).length])) as Record<LadiStatus, number>;

  const shown = all.filter(x =>
    (status === 'soon' ? soon.includes(x) : status === 'nocontract' ? noContract.includes(x) : status === 'unpaid' ? unpaid.includes(x) : !status || x.status === status) && (!client || x.client === client) && (!owner || x.owner === owner) &&
    matches(q, x.name, x.url, x.client, x.owner, x.note, x.contract.number, x.invoice.number, x.domain.name));
  const { slice, pager, reset } = usePaged(shown, 24);
  useEffect(reset, [q, status, client, owner, kind]); // eslint-disable-line react-hooks/exhaustive-deps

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
        if (added[0] && added[0].kind !== kind) setKindParam(added[0].kind);
      }
      setEditing(null);
    } catch (e) { setFormErr(e instanceof Error ? e.message : 'Không lưu được.'); }
    setSaving(false);
  };
  const switchKind = async (x: LadiSite) => {
    const to: LadiKind = x.kind === 'client' ? 'auto' : 'client';
    try {
      const { item } = await call<{ item: LadiSite }>('PUT', { id: x.id, item: { ...valueOf(x), kind: to } });
      setItems(xs => (xs || []).map(y => y.id === item.id ? item : y));
    } catch (e) { setLoadErr(e instanceof Error ? e.message : 'Không chuyển được.'); }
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
    ...(noContract.length ? [{ id: 'nocontract', label: 'Chưa ký hợp đồng', n: noContract.length, tone: 'amber' }] : []),
    ...(unpaid.length ? [{ id: 'unpaid', label: 'Còn phải thu', n: unpaid.length, tone: 'amber' }] : []),
    ...(soon.length ? [{ id: 'soon', label: isClient ? 'Cần xử lý (hạn / trễ)' : 'Sắp / đã hết hạn', n: soon.length, tone: 'red' }] : [])
  ];

  return (
    <div className="ldp">
      <div className="ldp-kinds" role="tablist" aria-label="Loại">
        {(Object.keys(LADI_KIND) as LadiKind[]).map(k => {
          const n = every.filter(x => x.kind === k).length;
          return (
            <button key={k} type="button" role="tab" aria-selected={kind === k} className={`ldp-kind${kind === k ? ' is-on' : ''}`}
              onClick={() => { setKindParam(k === 'auto' ? '' : k); setStatus(''); }}>
              <span className="ldp-kind__icon" aria-hidden="true">{k === 'auto' ? <Sparkles size={18} /> : <Briefcase size={18} />}</span>
              <span className="ldp-kind__text"><b>{LADI_KIND[k].label}</b><small>{k === 'auto' ? 'Hệ thống tự tạo · link + mật khẩu' : 'Tên miền · thời gian · báo giá · hợp đồng · hoá đơn'}</small></span>
              <span className="ldp-kind__n">{n}</span>
            </button>
          );
        })}
      </div>
      {isClient && all.length > 0 && (
        <div className="ldp-money-sum">
          <span><small>Hợp đồng đã ký</small><b>{formatVnd(signedTotal) || '0 đ'}</b></span>
          <span><small>Đã thu</small><b className="is-green">{formatVnd(collectedTotal) || '0 đ'}</b></span>
          <span><small>Còn phải thu</small><b className={owedTotal ? 'is-red' : ''}>{formatVnd(owedTotal) || '0 đ'}</b></span>
        </div>
      )}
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
            <Button variant="primary" onClick={() => { setFormErr(''); setEditing({ id: '', value: { ...emptyLadi(), kind }, tab: 'info' }); }}><Plus size={16} />{isClient ? 'Thêm web khách' : 'Thêm landing'}</Button>
          </div>
        )}
      </div>

      <SearchBar value={q} onChange={setQ} placeholder={isClient ? 'Tìm theo tên, link, tên miền, khách hàng, số HĐ / hoá đơn…' : 'Tìm theo tên, link, khách hàng, ghi chú…'}>
        {clients.length > 0 && <select value={client} onChange={e => setClient(e.target.value)} aria-label="Khách hàng"><option value="">Mọi khách hàng</option>{clients.map(c => <option key={c}>{c}</option>)}</select>}
        {owners.length > 0 && <select value={owner} onChange={e => setOwner(e.target.value)} aria-label="Người phụ trách"><option value="">Mọi người phụ trách</option>{owners.map(c => <option key={c}>{c}</option>)}</select>}
        {(q || status || client || owner) && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setStatus(''); setClient(''); setOwner(''); }}><X size={14} />Bỏ lọc</Button>}
      </SearchBar>

      {!all.length ? (
        isClient ? (
          <Empty title="Chưa có web nào làm cho khách" action={canEdit ? <Button variant="primary" onClick={() => { setFormErr(''); setEditing({ id: '', value: { ...emptyLadi(), kind }, tab: 'info' }); }}><Plus size={16} />Thêm web khách đầu tiên</Button> : undefined}>
            Web / landing anh chị làm bán cho khách: link, tên miền & hạn, thời gian làm, báo giá, hợp đồng và hoá đơn — biết ngay web nào chưa ký, chưa thu tiền, sắp hết hạn tên miền.
          </Empty>
        ) : (
          <Empty title="Chưa có landing tự sinh nào" action={canEdit ? <Button variant="primary" onClick={() => setPasting(true)}><ClipboardPaste size={16} />Dán link & mật khẩu đầu tiên</Button> : undefined}>
            Landing do hệ thống tự tạo: chỉ cần link và mật khẩu xem. Dán nguyên đoạn chat có link + mật khẩu là xong.
          </Empty>
        )
      ) : !shown.length ? (
        <Empty title="Không có landing khớp bộ lọc">Thử bỏ bớt bộ lọc hoặc gõ từ khoá khác.</Empty>
      ) : (
        <>
          <div className="ldp-grid">
            {slice.map(x => <SiteCard key={x.id} x={x} canEdit={canEdit} onEdit={tab => { setFormErr(''); setEditing({ id: x.id, tab: tab || 'info', value: valueOf(x) }); }} onDelete={() => remove(x)} onSwitch={() => switchKind(x)} />)}
          </div>
          {pager}
        </>
      )}

      <Modal open={!!editing} onOpenChange={o => { if (!o) setEditing(null); }} size="lg" title={editing?.id ? `Sửa: ${editing.value.name || 'landing'}` : editing?.value.kind === 'client' ? 'Thêm web làm cho khách' : 'Thêm landing tự sinh'}
        footer={<><Button variant="ghost" onClick={() => setEditing(null)}>Huỷ</Button><Button variant="primary" loading={saving} disabled={!editing?.value.url.trim()} onClick={save}>{editing?.id ? 'Lưu thay đổi' : 'Thêm vào sổ'}</Button></>}>
        {editing && (
          <>
            {editing.value.kind === 'client' && <TabBar size="sm" label="Phần thông tin" value={editing.tab} onChange={tab => setEditing(e => e && { ...e, tab: tab as DocTab })}
              tabs={[{ id: 'info', label: 'Thông tin' }, { id: 'domain', label: 'Tên miền & thời gian' },
                { id: 'quote', label: 'Báo giá', count: editing.value.quote.files.length || undefined },
                { id: 'contract', label: 'Hợp đồng', count: editing.value.contract.files.length || undefined },
                { id: 'invoice', label: 'Hoá đơn', count: editing.value.invoice.files.length || undefined }]} />}
            <div className="ldp-tabbody">
              {(editing.tab === 'info' || editing.value.kind !== 'client') && <SiteForm value={editing.value} set={p => setEditing(e => e && { ...e, value: { ...e.value, ...p } })} clients={clients} owners={owners} />}
              {editing.value.kind === 'client' && editing.tab === 'domain' && <DomainForm domain={editing.value.domain} timeline={editing.value.timeline}
                setDomain={p => setEditing(e => e && { ...e, value: { ...e.value, domain: { ...e.value.domain, ...p } } })}
                setTimeline={p => setEditing(e => e && { ...e, value: { ...e.value, timeline: { ...e.value.timeline, ...p } } })} />}
              {editing.value.kind === 'client' && editing.tab === 'invoice' && <InvoiceForm value={editing.value.invoice} set={p => setEditing(e => e && { ...e, value: { ...e.value, invoice: { ...e.value.invoice, ...p } } })} />}
              {editing.value.kind === 'client' && editing.tab === 'quote' && <QuoteForm value={editing.value.quote} set={p => setEditing(e => e && { ...e, value: { ...e.value, quote: { ...e.value.quote, ...p } } })} />}
              {editing.value.kind === 'client' && editing.tab === 'contract' && <ContractForm value={editing.value.contract} set={p => setEditing(e => e && { ...e, value: { ...e.value, contract: { ...e.value.contract, ...p } } })} />}
            </div>
          </>
        )}
        {formErr && <p className="ldp-err" role="alert">{formErr}</p>}
      </Modal>

      <PasteDialog kind={kind} open={pasting} onOpenChange={setPasting} existing={new Set(all.map(x => x.url))} clients={clients} owners={owners}
        onSaved={added => setItems(xs => [...added, ...(xs || [])])} />
    </div>
  );
}
