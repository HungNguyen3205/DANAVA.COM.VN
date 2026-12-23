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
import { ArrowLeft, ArrowLeftRight, Banknote, RefreshCw, Wand2, CodeXml, ChevronDown, CalendarPlus, LayoutGrid, Rows3, Briefcase, CalendarClock, Check, ClipboardPaste, Copy, Download, ExternalLink, Eye, EyeOff, FileSignature, Globe, KeyRound, Link2, Paperclip, Pencil, Plus, Receipt, Send, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  CONTRACT_STATUS, INVOICE_STATUS, LADI_KIND, cleanDomain, cleanRepo, LADI_FILE_ACCEPT, LADI_FILE_MAX, LADI_FILES_PER_DOC, LADI_STATUS, QUOTE_STATUS, daysLeft, emptyLadi, formatVnd, nameFromUrl, normalizeUrl, parsePasted, plusYear, shareText,
  type ContractStatus, type InvoiceStatus, type LadiContract, type LadiDomain, type LadiInvoice, type LadiKind, type LadiTimeline, type LadiFile, type LadiInput, type LadiQuote, type LadiSite, type LadiStatus, type QuoteStatus
} from '@/lib/ladi-sites';
import { csrfToken, timeAgo } from '../adminData';
import { ActionMenu, Button, StatusBadge, ask } from './kit';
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
/** Số ngày tới hạn gần nhất (tên miền hoặc hosting); null nếu chưa nhập hạn nào. */
const nextDue = (x: LadiSite) => {
  const ds = [daysLeft(x.domain.expires), daysLeft(x.domain.hostingExpires)].filter((d): d is number => d !== null);
  return ds.length ? Math.min(...ds) : null;
};
const yearFee = (x: LadiSite) => x.domain.domainFee + x.domain.hostingFee;
const collected = (x: LadiSite) => x.invoice.status === 'paid' ? Math.max(x.invoice.paid, x.invoice.amount) : x.invoice.paid;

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
    ? <Button size="sm" variant={variant} onClick={copy} aria-label={label} title={label}>{done ? <Check size={15} /> : <Send size={15} />}{done ? 'Đã chép' : children}</Button>
    : <button type="button" className={`ldp-copy${done ? ' is-done' : ''}`} onClick={copy} aria-label={label} title={label}>{done ? <Check size={15} /> : <Copy size={15} />}</button>;
}

const host = (url: string) => { try { return new URL(url).host; } catch { return url; } };

/** Tiền viết gọn trên thẻ: 8.500.000 → 8,5 tr; 1.200.000.000 → 1,2 tỷ */
const shortVnd = (n: number) => !n ? '' : n >= 1e9 ? `${+(n / 1e9).toFixed(2)} tỷ`.replace('.', ',') : n >= 1e6 ? `${+(n / 1e6).toFixed(1)} tr`.replace('.', ',') : n >= 1e3 ? `${Math.round(n / 1e3)}k` : `${n} đ`;

/** Nhãn hạn: "TênMiền · còn 22 ngày" — đổi màu khi sắp hết / quá hạn. */
function ExpiryChip({ expires, label = '', warn = 7 }: { expires: string; label?: string; warn?: number }) {
  const d = daysLeft(expires);
  if (d === null) return null;
  const tone = d < 0 ? 'is-over' : d <= warn ? 'is-soon' : '';
  return (
    <span className={`ldp-chip ${tone}`} title={`${label || 'Hạn'}: ${vnDate(expires)}`}>
      {label && <>{label} · </>}{d < 0 ? `quá hạn ${-d} ngày` : d === 0 ? 'hết hạn hôm nay' : `còn ${d} ngày`}
    </span>
  );
}

/** Một ô Báo giá / Hợp đồng / Hoá đơn: chấm trạng thái, số tiền gọn, số file. Bấm để mở. */
function DocCell({ icon, label, status, amount, extra, files, onOpen }: {
  icon: ReactNode; label: string; status: { label: string; short: string; tone: string }; amount: string; extra?: string; files: number; onOpen: () => void;
}) {
  const empty = status.tone === 'neutral' && !amount && !files;
  return (
    <button type="button" className={`ldp-cell ldp-cell--${status.tone}${empty ? ' is-empty' : ''}`} onClick={onOpen} title={`${label}: ${status.label}${extra ? ` · ${extra}` : ''}`}>
      <span className="ldp-cell__head">{icon}{label}</span>
      <span className="ldp-cell__status"><i aria-hidden="true" />{empty ? 'Chưa có' : status.short}</span>
      <span className="ldp-cell__foot">
        <b>{amount || '—'}</b>
        {files > 0 && <small><Paperclip size={11} aria-hidden="true" />{files}</small>}
      </span>
    </button>
  );
}

function SiteCard({ x, canEdit, onEdit, onDelete, onSwitch }: { x: LadiSite; canEdit: boolean; onEdit: (tab?: DocTab) => void; onDelete: () => void; onSwitch: () => void }) {
  const client = x.kind === 'client';
  const [show, setShow] = useState(false);
  const st = LADI_STATUS[x.status];
  const { domain: dm, timeline: t, invoice: inv } = x;
  const late = !t.delivered && t.deadline ? daysLeft(t.deadline) : null;
  const open = (tab: DocTab) => canEdit && onEdit(tab);
  return (
    <article className={`ldp-card ldp-card--${x.status} ldp-card--${x.kind}`}>
      <div className="ldp-card__head">
        <SiteLogo className="ldp-card__mark" domain={siteDomain(x)} fallback={x.client || x.name} />
        <div className="ldp-card__title">
          <b title={x.name}>{x.name}</b>
          <small title={[x.client, x.owner].filter(Boolean).join(' · ')}>{x.client || 'Chưa gắn khách hàng'}{x.owner ? ` · ${x.owner}` : ''}</small>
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

      <div className="ldp-access">
        <div className="ldp-access__row">
          <Link2 size={14} aria-hidden="true" />
          <a className="ldp-link" href={x.url} target="_blank" rel="noopener noreferrer" title={x.url}>{host(x.url)}</a>
          <CopyBtn text={x.url} label="Sao chép link" />
        </div>
        {!client && <div className="ldp-access__row">
          <KeyRound size={14} aria-hidden="true" />
          {x.password ? (
            <>
              <code className="ldp-pass">{show ? x.password : '•'.repeat(Math.min(10, Math.max(6, x.password.length)))}</code>
              <button type="button" className="ldp-copy" onClick={() => setShow(s => !s)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'} title={show ? 'Ẩn' : 'Hiện'}>{show ? <EyeOff size={14} /> : <Eye size={14} />}</button>
              <CopyBtn text={x.password} label="Sao chép mật khẩu" />
            </>
          ) : <span className="ldp-muted">Không có mật khẩu</span>}
        </div>}
      </div>

      {client && (
        <div className="ldp-facts">
          {dm.name
            ? <a className="ldp-fact" href={`https://${dm.name}`} target="_blank" rel="noopener noreferrer" title={dm.provider || dm.name}><Globe size={12} aria-hidden="true" />{dm.name}</a>
            : canEdit && <button type="button" className="ldp-fact is-add" onClick={() => onEdit('domain')}><Plus size={12} />Tên miền</button>}
          <ExpiryChip expires={dm.expires} label="Tên miền" warn={30} />
          {dm.hostingExpires && (daysLeft(dm.hostingExpires) ?? 99) <= 30 && <ExpiryChip expires={dm.hostingExpires} label="Hosting" warn={30} />}
          {t.delivered ? <span className="ldp-chip is-done" title={`Bàn giao ${vnDate(t.delivered)}`}>Đã bàn giao {vnDate(t.delivered).slice(0, 5)}</span>
            : late !== null ? <span className={`ldp-chip ${late < 0 ? 'is-over' : late <= 3 ? 'is-soon' : ''}`} title={`Hạn bàn giao ${vnDate(t.deadline)}`}>{late < 0 ? `Trễ bàn giao ${-late} ngày` : `Bàn giao còn ${late} ngày`}</span>
            : canEdit && !dm.name ? null : canEdit && <button type="button" className="ldp-fact is-add" onClick={() => onEdit('domain')}><Plus size={12} />Thời gian</button>}
        </div>
      )}

      {client && (
        <div className="ldp-cells">
          <DocCell icon={<Receipt size={13} />} label="Báo giá" status={QUOTE_STATUS[x.quote.status]} amount={shortVnd(x.quote.amount)} files={x.quote.files.length + (x.quote.link ? 1 : 0)} onOpen={() => open('quote')} />
          <DocCell icon={<FileSignature size={13} />} label="Hợp đồng" status={CONTRACT_STATUS[x.contract.status]} amount={shortVnd(x.contract.value)} extra={x.contract.number} files={x.contract.files.length + (x.contract.link ? 1 : 0)} onOpen={() => open('contract')} />
          <DocCell icon={<Banknote size={13} />} label="Hoá đơn" status={INVOICE_STATUS[inv.status]}
            amount={inv.status === 'partial' && inv.amount ? `${shortVnd(inv.paid)}/${shortVnd(inv.amount)}` : shortVnd(inv.amount)} extra={inv.number} files={inv.files.length + (inv.link ? 1 : 0)} onOpen={() => open('invoice')} />
        </div>
      )}

      {x.note && <p className="ldp-card__note" title={x.note}>{x.note}</p>}

      <div className="ldp-card__foot">
        <small className="ldp-card__time">
          {!client && <ExpiryChip expires={x.expires} label="Hạn chạy" />}
          <span>{timeAgo(x.updatedAt)}{x.updatedBy ? ` · ${x.updatedBy}` : ''}</span>
        </small>
        <CopyBtn text={shareText(x)} label="Sao chép tên, link và mật khẩu để gửi" variant="secondary">Gửi khách</CopyBtn>
      </div>
    </article>
  );
}

/** Logo thật của web (favicon do máy chủ lấy về); không lấy được → chữ cái đầu. */
function SiteLogo({ domain, fallback, className }: { domain: string; fallback: string; className: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (fallback.replace(/\[[^\]]*\]/g, '').replace(/^www\./, '').match(/[\p{L}\d]/u)?.[0] || 'W').toUpperCase();
  const d = domain.toLowerCase().replace(/^www\./, '');
  useEffect(() => setFailed(false), [d]);
  return (
    <span className={`${className}${d && !failed ? ' has-logo' : ''}`} aria-hidden="true">
      {d && !failed
        ? <img src={`/api/admin/ladi-sites/favicon/?domain=${encodeURIComponent(d)}`} alt="" width={22} height={22} loading="lazy" onError={() => setFailed(true)} />
        : letter}
    </span>
  );
}

/** Hôm nay theo giờ máy (YYYY-MM-DD). */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const siteHost = (url: string) => host(url).replace(/^www\./, '');
type Lookup = { title: string; registrar: string; expires: string; online: boolean; source: 'rdap' | 'none'; domain: string; url: string; repo: string; repoName: string; repoDesc: string; created: string; error?: string };
/** q: tên miền, link web hoặc link GitHub. */
const lookupDomain = (q: string) => fetch(`/api/admin/ladi-sites/lookup/?q=${encodeURIComponent(q)}`, { cache: 'no-store' })
  .then(async r => { const j = await r.json().catch(() => null) as Lookup | null; return j && (r.ok || j.error) ? j : null; }).catch(() => null);
const isLadiHost = (h: string) => /(^|\.)(ladi\.site|ladipage\.me|ladipage\.com)$/.test(h);

/** Điền tự động vào các ô CÒN TRỐNG (không ghi đè chữ đã nhập): tên web, nơi mua, hạn tên miền. */
function applyLookup(v: LadiInput, r: Lookup | null): { value: LadiInput; filled: string[] } {
  if (!r) return { value: v, filled: [] };
  const filled: string[] = [];
  const out = { ...v, domain: { ...v.domain }, timeline: { ...v.timeline } };
  if (r.repo && !out.repo) { out.repo = r.repo; filled.push('mã nguồn GitHub'); }
  // Link đang là link GitHub (dán repo) → thay bằng link web thật của repo
  if (r.url && (!out.url || /github\.com/i.test(out.url))) { out.url = r.url; filled.push('link web'); }
  if (r.domain && !out.domain.name) { out.domain.name = r.domain; filled.push('tên miền'); }
  const title = r.title || r.repoName;
  if (title && (!out.name.trim() || out.name === nameFromUrl(out.url) || out.name === nameFromUrl(r.url || ''))) { out.name = title; filled.push('tên web'); }
  if (!out.timeline.start && r.created) { out.timeline.start = r.created; filled.push('ngày bắt đầu (ngày tạo repo)'); }
  if (!out.domain.provider && r.registrar) { out.domain.provider = r.registrar; filled.push('nhà đăng ký'); }
  if (!out.domain.expires && r.expires) { out.domain.expires = r.expires; filled.push('hạn tên miền'); }
  return { value: out, filled };
}

/**
 * Liên kết tự động giữa các phần: báo giá được duyệt → giá trị hợp đồng; hợp đồng đã ký → số tiền hoá đơn;
 * có ngày bắt đầu mà chưa có hạn → hạn tên miền / hosting = ngày bắt đầu + 1 năm (sửa lại được).
 */
function linkParts(v: LadiInput): LadiInput {
  let out = v;
  if (out.quote.status === 'approved' && out.quote.amount && !out.contract.value) out = { ...out, contract: { ...out.contract, value: out.quote.amount } };
  if (out.contract.status === 'signed' && out.contract.value && !out.invoice.amount) out = { ...out, invoice: { ...out.invoice, amount: out.contract.value, status: out.invoice.status === 'none' ? 'unpaid' : out.invoice.status } };
  if (out.kind === 'client' && out.timeline.start && (!out.domain.expires || !out.domain.hostingExpires)) {
    const y = nextAnniversary(out.timeline.start);
    out = { ...out, domain: { ...out.domain, expires: out.domain.expires || y, hostingExpires: out.domain.hostingExpires || y } };
  }
  return out;
}

/** Hạn tự đặt: ngày bắt đầu + 1 năm, cộng tiếp từng năm tới khi chưa qua (web làm từ lâu vẫn ra hạn sắp tới). */
function nextAnniversary(start: string) {
  const now = today();
  let y = plusYear(start);
  for (let i = 0; i < 60 && y < now; i++) y = plusYear(y);
  return y;
}

/** Mức hay dùng nhất (phí gia hạn mặc định cho web mới). */
const mostCommon = (ns: number[]) => {
  const c = new Map<number, number>();
  for (const n of ns) if (n > 0) c.set(n, (c.get(n) || 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || 0;
};

/** Câu báo kết quả tự tra cứu. */
function lookupMessage(r: Lookup | null, filled: string[], q: string) {
  if (!r) return `Không tra cứu được ${q} — kiểm tra lại link, hoặc nhập tay giúp nhé.`;
  const d = r.domain || q;
  return [filled.length ? `Đã tự điền: ${filled.join(', ')}.` : r.error ? '' : 'Đã tra cứu — các ô đã có sẵn, không ghi đè.',
    r.error || '',
    r.domain && !r.expires ? (d.endsWith('.vn') ? 'Tên miền .vn không tra được hạn tự động: hạn tên miền / hosting tạm đặt = ngày bắt đầu + 1 năm (sửa lại được).' : 'Không thấy hạn tên miền công khai.') : '',
    r.domain && !r.online ? 'Web hiện không truy cập được.' : ''].filter(Boolean).join(' ');
}

const siteDomain = (x: LadiSite) => x.domain.name || (x.kind === 'client' ? host(x.url) : '');

/** Ô hạn trong bảng gia hạn: ngày, số ngày còn lại, nút +1 năm. */
function DueCell({ date, onRenew, onAdd, canEdit }: { date: string; onRenew: () => void; onAdd: () => void; canEdit: boolean }) {
  const d = daysLeft(date);
  if (d === null) return canEdit ? <button type="button" className="ldp-fact is-add" onClick={onAdd}><Plus size={12} />Nhập hạn</button> : <span className="ldp-muted">—</span>;
  const tone = d < 0 ? 'is-over' : d <= 30 ? 'is-soon' : d <= 90 ? 'is-mid' : '';
  return (
    <span className="ldp-due">
      <span className="ldp-due__date">{vnDate(date)}</span>
      <span className={`ldp-chip ${tone}`}>{d < 0 ? `Quá ${-d} ngày` : d === 0 ? 'Hôm nay' : `Còn ${d} ngày`}</span>
      {canEdit && <button type="button" className="ldp-renew" onClick={onRenew} title="Đã gia hạn thêm 1 năm"><CalendarPlus size={13} />+1 năm</button>}
    </span>
  );
}

function RenewTable({ rows, canEdit, onEdit, onRenew, onDelete, onSwitch }: {
  rows: LadiSite[]; canEdit: boolean; onEdit: (x: LadiSite, tab: DocTab) => void; onRenew: (x: LadiSite, what: 'domain' | 'hosting') => void; onDelete: (x: LadiSite) => void; onSwitch: (x: LadiSite) => void;
}) {
  const dot = (tone: string, label: string, tab: DocTab, x: LadiSite, title: string) => (
    <button type="button" className={`ldp-dot ldp-dot--${tone}`} onClick={() => onEdit(x, tab)} title={title} disabled={!canEdit}><i aria-hidden="true" />{label}</button>
  );
  return (
    <div className="ldp-table-wrap">
      <table className="ldp-table">
        <thead>
          <tr><th>Web</th><th>Hạn tên miền</th><th>Hạn hosting</th><th className="num">Phí / năm</th><th>Hồ sơ</th><th aria-label="Thao tác" /></tr>
        </thead>
        <tbody>
          {rows.map(x => {
            const due = nextDue(x);
            return (
              <tr key={x.id} className={due !== null && due < 0 ? 'is-over' : due !== null && due <= 30 ? 'is-soon' : ''}>
                <td className="ldp-table__web">
                  <div>
                    <SiteLogo className="ldp-table__mark" domain={siteDomain(x)} fallback={x.domain.name || host(x.url)} />
                    <span className="ldp-table__name">
                      <a href={x.domain.name ? `https://${x.domain.name}` : x.url} target="_blank" rel="noopener noreferrer" title={[x.name, x.client && x.client !== x.name ? x.client : '', x.domain.provider].filter(Boolean).join(' · ') || `Mở ${x.domain.name || x.url}`}>
                        {x.domain.name || host(x.url)}<ExternalLink size={12} aria-hidden="true" />
                      </a>
                    </span>
                  </div>
                </td>
                <td><DueCell date={x.domain.expires} canEdit={canEdit} onRenew={() => onRenew(x, 'domain')} onAdd={() => onEdit(x, 'domain')} /></td>
                <td><DueCell date={x.domain.hostingExpires} canEdit={canEdit} onRenew={() => onRenew(x, 'hosting')} onAdd={() => onEdit(x, 'domain')} /></td>
                <td className="num">{yearFee(x) ? <b>{formatVnd(yearFee(x))}</b> : <span className="ldp-muted">—</span>}</td>
                <td>
                  <span className="ldp-dots">
                    {dot(QUOTE_STATUS[x.quote.status].tone, 'BG', 'quote', x, `Báo giá: ${QUOTE_STATUS[x.quote.status].label}${x.quote.amount ? ' · ' + formatVnd(x.quote.amount) : ''}`)}
                    {dot(CONTRACT_STATUS[x.contract.status].tone, 'HĐ', 'contract', x, `Hợp đồng: ${CONTRACT_STATUS[x.contract.status].label}${x.contract.number ? ' · ' + x.contract.number : ''}`)}
                    {dot(INVOICE_STATUS[x.invoice.status].tone, 'HĐơn', 'invoice', x, `Hoá đơn: ${INVOICE_STATUS[x.invoice.status].label}${owed(x) ? ' · còn thu ' + formatVnd(owed(x)) : ''}`)}
                  </span>
                </td>
                <td className="ldp-table__act">
                  {canEdit && <ActionMenu actions={[
                    { label: 'Sửa thông tin', icon: <Pencil size={15} />, onSelect: () => onEdit(x, 'info') },
                    { label: 'Tên miền & hosting', icon: <Globe size={15} />, onSelect: () => onEdit(x, 'domain') },
                    { label: 'Báo giá', icon: <Receipt size={15} />, onSelect: () => onEdit(x, 'quote') },
                    { label: 'Hợp đồng', icon: <FileSignature size={15} />, onSelect: () => onEdit(x, 'contract') },
                    { label: 'Hoá đơn', icon: <Banknote size={15} />, onSelect: () => onEdit(x, 'invoice') },
                    ...(x.repo ? [{ label: 'Mở mã nguồn (GitHub)', icon: <CodeXml size={15} />, onSelect: () => { window.open(x.repo, '_blank', 'noopener'); } }] : []),
                    { label: 'Chuyển sang "Landing tự sinh"', icon: <ArrowLeftRight size={15} />, onSelect: () => onSwitch(x) },
                    { label: 'Xoá khỏi sổ', icon: <Trash2 size={15} />, onSelect: () => onDelete(x), danger: true }
                  ]} />}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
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
      <Field label="Tên miền">
        <input value={domain.name} maxLength={120} placeholder="vd. gymthanhcong.vn" spellCheck={false} onChange={e => setDomain({ name: e.target.value })} onBlur={e => setDomain({ name: cleanDomain(e.target.value) })} />
      </Field>
      <Field label="Hạn tên miền" hint="Nhắc khi còn ≤ 30 ngày."><input type="date" value={domain.expires} onChange={e => setDomain({ expires: e.target.value })} /></Field>
      <Field label="Hạn hosting / gói LadiPage" hint="Nhắc khi còn ≤ 30 ngày."><input type="date" value={domain.hostingExpires} onChange={e => setDomain({ hostingExpires: e.target.value })} /></Field>
      <details className="ldp-more ldp-field--wide">
        <summary>Thêm chi tiết (không bắt buộc): nơi mua, phí gia hạn, thời gian làm web</summary>
        <div className="ldp-form">
          <Field label="Mua ở đâu / tài khoản quản lý">
            <input value={domain.provider} maxLength={80} placeholder="vd. Mắt Bão (tài khoản DANAVA)" onChange={e => setDomain({ provider: e.target.value })} />
          </Field>
          <Field label="Phí gia hạn tên miền / năm"><MoneyInput value={domain.domainFee} onChange={domainFee => setDomain({ domainFee })} /></Field>
          <Field label="Phí hosting / năm"><MoneyInput value={domain.hostingFee} onChange={hostingFee => setDomain({ hostingFee })} /></Field>
          <p className="ldp-form__group ldp-field--wide"><CalendarClock size={15} aria-hidden="true" />Thời gian làm web</p>
          <Field label="Ngày bắt đầu"><input type="date" value={timeline.start} onChange={e => setTimeline({ start: e.target.value })} /></Field>
          <Field label="Hạn bàn giao"><input type="date" value={timeline.deadline} onChange={e => setTimeline({ deadline: e.target.value })} /></Field>
          <Field label="Ngày bàn giao thực tế" hint="Trống = chưa bàn giao (sẽ nhắc khi trễ hạn)."><input type="date" value={timeline.delivered} onChange={e => setTimeline({ delivered: e.target.value })} /></Field>
        </div>
      </details>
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

/**
 * Form thông tin (23/12/2026, rút gọn theo góp ý): link, tên, mật khẩu, khách hàng, người phụ trách, trạng thái.
 * Bỏ "Ghi chú" và "Hạn chạy" khỏi form; bản ghi cũ đã có thì vẫn hiện để sửa/xoá, không mất dữ liệu.
 */
function SiteForm({ value, set, clients, owners }: { value: LadiInput; set: (p: Partial<LadiInput>) => void; clients: string[]; owners: string[] }) {
  const [show, setShow] = useState(false);
  const client = value.kind === 'client';
  const link = normalizeUrl(value.url);
  return (
    <div className="ldp-form ldp-form--lite">
      <div className="ldp-kindpick ldp-kindpick--lite ldp-field--wide" role="radiogroup" aria-label="Loại">
        {(Object.keys(LADI_KIND) as LadiKind[]).map(k => (
          <button key={k} type="button" role="radio" aria-checked={value.kind === k} className={value.kind === k ? 'is-on' : ''} onClick={() => set({ kind: k })}>
            {k === 'auto' ? <Sparkles size={16} /> : <Briefcase size={16} />}
            <b>{LADI_KIND[k].label}</b>
          </button>
        ))}
      </div>
      <datalist id="ldp-clients">{clients.map(c => <option key={c} value={c} />)}</datalist>
      <datalist id="ldp-owners">{owners.map(c => <option key={c} value={c} />)}</datalist>
      <label className="ldp-field ldp-field--wide ldp-field--hero">
        <span>{client ? 'Link web (tên miền của khách)' : 'Link landing'} <i aria-hidden="true">*</i></span>
        <span className="ldp-urlbox">
          <Globe size={18} aria-hidden="true" />
          <input value={value.url} maxLength={300} required placeholder={client ? 'https://tenmienkhach.vn' : 'Dán link landing, vd. https://tenlanding.ladi.site/'} autoFocus={!value.url} inputMode="url" spellCheck={false}
            onChange={e => set({ url: e.target.value })}
            onBlur={e => { const u = normalizeUrl(e.target.value); if (u) set({ url: u, ...(value.name || client ? {} : { name: nameFromUrl(u) }) }); }} />
          {link && <a className="ldp-urlbox__open" href={link} target="_blank" rel="noopener" title="Mở trang"><ExternalLink size={16} /></a>}
        </span>
        {!client && <small>Tên landing tự điền theo link, sửa lại nếu cần.</small>}
      </label>
      {client && (
        <Field label="Mã nguồn (link GitHub)" wide hint="Không bắt buộc. Dán link repo để lưu kèm và tự lấy ngày bắt đầu.">
          <input value={value.repo} maxLength={200} placeholder="https://github.com/danava/web-khach" inputMode="url" spellCheck={false}
            onChange={e => set({ repo: e.target.value })} onBlur={e => set({ repo: cleanRepo(e.target.value) || e.target.value.trim() })} />
        </Field>
      )}
      <Field label={client ? 'Tên web' : 'Tên landing'}>
        <input value={value.name} maxLength={120} placeholder="vd. Khai trương CN Hải Châu" onChange={e => set({ name: e.target.value })} />
      </Field>
      {!client && (
        <label className="ldp-field">
          <span>Mật khẩu xem <small className="ldp-opt">không bắt buộc</small></span>
          <span className="ldp-pass">
            <KeyRound size={16} aria-hidden="true" />
            <input type={show ? 'text' : 'password'} value={value.password} maxLength={60} placeholder="vd. 500447" autoComplete="off" spellCheck={false} onChange={e => set({ password: e.target.value })} />
            <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </span>
        </label>
      )}
      <Field label="Khách hàng / dự án">
        <input value={value.client} maxLength={120} list="ldp-clients" placeholder="Chọn hoặc gõ tên" onChange={e => set({ client: e.target.value })} />
      </Field>
      <Field label="Người phụ trách">
        <input value={value.owner} maxLength={80} list="ldp-owners" placeholder="Chọn hoặc gõ tên" onChange={e => set({ owner: e.target.value })} />
      </Field>
      <div className="ldp-field ldp-field--wide">
        <span>Trạng thái</span>
        <div className="ldp-statuspick" role="radiogroup" aria-label="Trạng thái">
          {(Object.keys(LADI_STATUS) as LadiStatus[]).map(k => (
            <button key={k} type="button" role="radio" aria-checked={value.status === k} className={`ldp-statuspick__${LADI_STATUS[k].tone}${value.status === k ? ' is-on' : ''}`} onClick={() => set({ status: k })}>
              <i aria-hidden="true" />{LADI_STATUS[k].label}
            </button>
          ))}
        </div>
      </div>
      {!client && value.expires && (
        <Field label="Hạn chạy (đã nhập trước đây)">
          <span className="ldp-legacy"><input type="date" value={value.expires} onChange={e => set({ expires: e.target.value })} /><button type="button" onClick={() => set({ expires: '' })}>Bỏ hạn</button></span>
        </Field>
      )}
      {value.note && (
        <Field label="Ghi chú (đã nhập trước đây)" wide>
          <span className="ldp-legacy"><textarea rows={2} value={value.note} maxLength={1000} onChange={e => set({ note: e.target.value })} /><button type="button" onClick={() => set({ note: '' })}>Xoá</button></span>
        </Field>
      )}
    </div>
  );
}

/**
 * Thêm nhanh web khách: một ô duy nhất — dán link web / tên miền / link GitHub, Enter là tự lấy hết.
 * Sau khi tra: thẻ tóm tắt (logo, tên, tên miền, nhà đăng ký, hạn) — vài ô chính sửa được ngay; phần còn lại để "Điền thêm chi tiết".
 */
function QuickAdd({ value, set, setDomain, busy, onLookup, onMore, clients }: {
  value: LadiInput; set: (p: Partial<LadiInput>) => void; setDomain: (p: Partial<LadiDomain>) => void; busy: boolean;
  onLookup: (q: string) => void; onMore: () => void; clients: string[];
}) {
  const [q, setQ] = useState('');
  const d = value.domain;
  const autoHosting = !!value.timeline.start && d.hostingExpires === nextAnniversary(value.timeline.start);
  const autoDomain = !!value.timeline.start && d.expires === nextAnniversary(value.timeline.start);
  return (
    <div className="ldp-quick">
      <form className="ldp-quick__bar" onSubmit={e => { e.preventDefault(); onLookup(q); }}>
        <Link2 size={18} aria-hidden="true" />
        <input value={q} onChange={e => setQ(e.target.value)} autoFocus inputMode="url" spellCheck={false} aria-label="Link web hoặc link GitHub"
          placeholder="Dán link web hoặc link GitHub — vd. gymthanhcong.vn · github.com/danava/web-gym" onPaste={e => {
            const t = e.clipboardData.getData('text').trim();
            if (t) { e.preventDefault(); setQ(t); onLookup(t); }
          }} />
        <Button type="submit" variant="primary" loading={busy} disabled={!q.trim()}><Wand2 size={15} />Lấy thông tin</Button>
      </form>
      {!value.url && !busy && (
        <ul className="ldp-quick__how">
          <li><Globe size={15} aria-hidden="true" />Tên web, logo, nhà đăng ký, hạn tên miền (.com, .net…) lấy tự động</li>
          <li><CodeXml size={15} aria-hidden="true" />Link GitHub: lấy link web từ repo + ngày bắt đầu = ngày tạo repo</li>
          <li><CalendarClock size={15} aria-hidden="true" />Tên miền .vn: hạn tạm đặt = ngày bắt đầu + 1 năm, sửa được</li>
        </ul>
      )}
      {value.url && (
        <div className="ldp-quick__card">
          <div className="ldp-quick__head">
            <SiteLogo domain={d.name || siteHost(value.url)} fallback={value.name || d.name || value.url} className="ldp-quick__logo" />
            <div>
              <input className="ldp-quick__name" value={value.name} maxLength={120} placeholder="Tên web" aria-label="Tên web" onChange={e => set({ name: e.target.value })} />
              <a href={value.url} target="_blank" rel="noopener noreferrer">{d.name || siteHost(value.url)}<ExternalLink size={12} aria-hidden="true" /></a>
            </div>
          </div>
          <dl className="ldp-quick__facts">
            <div><dt>Nhà đăng ký</dt><dd>{d.provider || <span className="ldp-muted">—</span>}</dd></div>
            <div><dt>Ngày bắt đầu</dt><dd><input type="date" value={value.timeline.start} onChange={e => set({ timeline: { ...value.timeline, start: e.target.value } })} aria-label="Ngày bắt đầu" /></dd></div>
            <div><dt>Hạn tên miền {d.expires && !autoDomain && <em className="is-ok">tra cứu</em>}{autoDomain && <em>tự đặt</em>}</dt>
              <dd><input type="date" value={d.expires} onChange={e => setDomain({ expires: e.target.value })} aria-label="Hạn tên miền" /></dd></div>
            <div><dt>Hạn hosting {autoHosting && <em>tự đặt</em>}</dt>
              <dd><input type="date" value={d.hostingExpires} onChange={e => setDomain({ hostingExpires: e.target.value })} aria-label="Hạn hosting" /></dd></div>
            <div><dt>Khách hàng</dt><dd><input value={value.client} list="ldp-clients-q" maxLength={120} placeholder="vd. Gym Thành Công" onChange={e => set({ client: e.target.value })} aria-label="Khách hàng" /></dd></div>
            <div><dt>Mã nguồn</dt><dd>{value.repo
              ? <a href={value.repo} target="_blank" rel="noopener noreferrer"><CodeXml size={13} aria-hidden="true" />{value.repo.replace('https://github.com/', '')}</a>
              : <span className="ldp-muted">—</span>}</dd></div>
          </dl>
          <datalist id="ldp-clients-q">{clients.map(c => <option key={c} value={c} />)}</datalist>
          <button type="button" className="ldp-quick__more" onClick={onMore}>
            <ChevronDown size={16} aria-hidden="true" />Điền thêm chi tiết <small>phí gia hạn, báo giá, hợp đồng, hoá đơn — không bắt buộc, để sau cũng được</small>
          </button>
        </div>
      )}
    </div>
  );
}

type PasteRow = { url: string; password: string; name: string; keep: boolean };

/** Trang nhập liệu (thay cho hộp thoại): thanh trên dính khi cuộn với nút Quay lại và Lưu, mục lục bên trái. */
function PageShell({ title, sub, onBack, actions, nav, children }: { title: string; sub?: ReactNode; onBack: () => void; actions: ReactNode; nav?: { id: string; label: string; icon: ReactNode }[]; children: ReactNode }) {
  useEffect(() => { window.scrollTo({ top: 0 }); }, []);
  return (
    <div className="ldp-page">
      <div className="ldp-page__bar">
        <button type="button" className="ldp-page__back" onClick={onBack}><ArrowLeft size={16} />Sổ landing</button>
        <div className="ldp-page__title"><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
        <div className="ldp-page__actions">{actions}</div>
      </div>
      <div className={`ldp-page__body${nav ? '' : ' is-single'}`}>
        {nav && (
          <nav className="ldp-page__nav" aria-label="Các phần">
            {nav.map(n => <a key={n.id} href={`#ldp-sec-${n.id}`} onClick={e => { e.preventDefault(); document.getElementById(`ldp-sec-${n.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>{n.icon}{n.label}</a>)}
          </nav>
        )}
        <div className="ldp-page__main">{children}</div>
      </div>
    </div>
  );
}

function Section({ id, icon, title, desc, children }: { id: string; icon: ReactNode; title: string; desc?: string; children: ReactNode }) {
  return (
    <section id={`ldp-sec-${id}`} className="ldp-sec">
      <header className="ldp-sec__head"><span aria-hidden="true">{icon}</span><div><h3>{title}</h3>{desc && <p>{desc}</p>}</div></header>
      {children}
    </section>
  );
}

function PastePage({ existing, clients, owners, onSaved, onBack, kind }: {
  kind: LadiKind; existing: Set<string>; clients: string[]; owners: string[]; onSaved: (items: LadiSite[]) => void; onBack: () => void;
}) {
  const client = kind === 'client';
  const [text, setText] = useState('');
  const [rows, setRows] = useState<PasteRow[] | null>(null);
  const [common, setCommon] = useState({ client: '', owner: '', status: 'live' as LadiStatus });
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const read = () => {
    const found = parsePasted(text).map(r => ({ ...r, password: client ? '' : r.password, name: client ? '' : r.name, keep: !existing.has(r.url) }));
    setErr(found.length ? '' : 'Không tìm thấy link hay tên miền nào trong đoạn đã dán.');
    setRows(found.length ? found : null);
  };
  const setRow = (i: number, p: Partial<PasteRow>) => setRows(rs => rs && rs.map((r, j) => j === i ? { ...r, ...p } : r));
  const chosen = rows?.filter(r => r.keep) || [];
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const { items } = await call<{ items: LadiSite[] }>('POST', { items: chosen.map(r => ({
        ...emptyLadi(), ...common, kind, url: r.url, password: r.password, name: r.name,
        ...(client ? cleanRepo(r.url) ? { repo: cleanRepo(r.url) } : { domain: { ...emptyLadi().domain, name: siteHost(r.url) } } : {})
      })) });
      onSaved(items);
    } catch (e) { setErr(e instanceof Error ? e.message : 'Không lưu được.'); }
    setBusy(false);
  };
  return (
    <PageShell onBack={onBack} title={client ? 'Thêm nhiều web khách một lần' : 'Dán nhanh landing tự sinh'}
      sub={client ? 'Dán danh sách tên miền, link web hoặc link GitHub (mỗi dòng một web, dán từ Excel / Zalo đều được). Tên web, logo, hạn tên miền được tự lấy sau khi lưu.'
        : 'Dán nguyên đoạn chat có link và mật khẩu: link thứ 1 ghép với mật khẩu thứ 1, link thứ 2 với mật khẩu thứ 2…'}
      actions={rows
        ? <><Button variant="ghost" onClick={() => setRows(null)}>Dán lại</Button><Button variant="primary" loading={busy} disabled={!chosen.length} onClick={save}>Lưu {chosen.length} {client ? 'web' : 'landing'}</Button></>
        : <><Button variant="ghost" onClick={onBack}>Huỷ</Button><Button variant="primary" disabled={!text.trim()} onClick={read}>{client ? 'Đọc danh sách' : 'Đọc link & mật khẩu'}</Button></>}>
      <Section id="paste" icon={<ClipboardPaste size={17} />} title={rows ? `Tìm thấy ${rows.length} ${client ? 'web' : 'landing'}` : 'Dán vào đây'}>
        {!rows ? (
          <textarea className="ldp-paste" rows={12} value={text} onChange={e => setText(e.target.value)} autoFocus
            placeholder={client ? 'gymthanhcong.vn\nspalotus.com.vn\nhttps://github.com/danava/web-nha-khoa\n…' : 'https://danava23fc1e49e4.ladi.site/\n500447\nhttps://danava8e16ab1ffe.ladi.site/\n843714'} />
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
            <ul className={`ldp-preview__list${client ? ' is-client' : ''}`}>
              {rows.map((r, i) => (
                <li key={r.url} className={r.keep ? '' : 'is-off'}>
                  <input type="checkbox" checked={r.keep} onChange={e => setRow(i, { keep: e.target.checked })} aria-label={`Lưu ${r.url}`} />
                  <div className="ldp-preview__main">
                    {client ? <b>{cleanRepo(r.url) ? <><CodeXml size={14} aria-hidden="true" /> {cleanRepo(r.url).replace('https://github.com/', '')}</> : siteHost(r.url)}</b> : <input value={r.name} maxLength={120} onChange={e => setRow(i, { name: e.target.value })} aria-label="Tên landing" />}
                    <small>{client ? 'Tên web, logo, hạn tên miền: tự lấy sau khi lưu' : r.url}{existing.has(r.url) && <em> · đã có trong sổ</em>}</small>
                  </div>
                  {!client && (
                    <label className="ldp-preview__pass"><KeyRound size={14} aria-hidden="true" />
                      <input value={r.password} maxLength={60} placeholder="mật khẩu" onChange={e => setRow(i, { password: e.target.value })} aria-label="Mật khẩu" spellCheck={false} />
                    </label>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {err && <p className="ldp-err" role="alert">{err}</p>}
      </Section>
    </PageShell>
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
  const [editing, setEditing] = useState<{ id: string; value: LadiInput; tab: DocTab; base: string } | null>(null);
  const [editParam, setEditParam] = useQueryParam('sua');
  const [pasteParam, setPasteParam] = useQueryParam('dan');
  const pasting = pasteParam === '1';
  const setPasting = (on: boolean) => setPasteParam(on ? '1' : '', on);
  const [saving, setSaving] = useState(false), [formErr, setFormErr] = useState('');
  const [kindParam, setKindParam] = useQueryParam('loai', 'auto');
  const kind: LadiKind = kindParam === 'client' ? 'client' : 'auto';
  const isClient = kind === 'client';
  const [viewParam, setView] = useQueryParam('xem', 'bang');
  const table = isClient && viewParam !== 'the';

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
  const active = all.filter(x => x.status !== 'ended');
  const soon = isClient ? [] : all.filter(x => { const d = daysLeft(x.expires); return x.status === 'live' && d !== null && d <= 7; });
  const over = isClient ? active.filter(x => (nextDue(x) ?? 1) < 0) : [];
  const due30 = isClient ? active.filter(x => { const d = nextDue(x); return d !== null && d >= 0 && d <= 30; }) : [];
  const due90 = isClient ? active.filter(x => { const d = nextDue(x); return d !== null && d > 30 && d <= 90; }) : [];
  const noDate = isClient ? active.filter(x => nextDue(x) === null) : [];
  const renewFee30 = [...over, ...due30].reduce((n, x) => n + yearFee(x), 0);
  const BUCKET: Record<string, LadiSite[]> = { soon, over, due30, due90, nodate: noDate, nocontract: noContract, unpaid };
  const counts = Object.fromEntries((Object.keys(LADI_STATUS) as LadiStatus[]).map(k => [k, all.filter(x => x.status === k).length])) as Record<LadiStatus, number>;

  const shown = all.filter(x =>
    (BUCKET[status] ? BUCKET[status].includes(x) : !status || x.status === status) && (!client || x.client === client) && (!owner || x.owner === owner) &&
    matches(q, x.name, x.url, x.client, x.owner, x.note, x.contract.number, x.invoice.number, x.domain.name));
  // Bảng gia hạn: hạn gần nhất lên đầu, web chưa nhập hạn xuống cuối
  if (table) shown.sort((a, b) => (nextDue(a) ?? 1e9) - (nextDue(b) ?? 1e9));
  const { slice, pager, reset } = usePaged(shown, table ? 50 : 24);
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
      setEditing(null); setEditParam('', true);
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
  const renew = async (x: LadiSite, what: 'domain' | 'hosting') => {
    const key = what === 'domain' ? 'expires' : 'hostingExpires';
    const next = plusYear(x.domain[key]);
    const name = what === 'domain' ? `tên miền ${x.domain.name || x.name}` : `hosting của ${x.domain.name || x.name}`;
    if (!(await ask(`Đã gia hạn ${name}?`, { body: `Hạn mới: ${vnDate(next)} (cộng 1 năm từ ${x.domain[key] ? vnDate(x.domain[key]) : 'hôm nay'}).`, confirmLabel: 'Cập nhật hạn', tone: 'primary' }))) return;
    try {
      const { item } = await call<{ item: LadiSite }>('PUT', { id: x.id, item: { ...valueOf(x), domain: { ...x.domain, [key]: next } } });
      setItems(xs => (xs || []).map(y => y.id === item.id ? item : y));
    } catch (e) { setLoadErr(e instanceof Error ? e.message : 'Không cập nhật được.'); }
  };
  const startEdit = (id: string, value: LadiInput, tab: DocTab = 'info') => { setFormErr(''); setEditing({ id, tab, value, base: JSON.stringify(value) }); };
  const edit = (x: LadiSite, tab: DocTab = 'info') => { startEdit(x.id, valueOf(x), tab); setEditParam(x.id, true); };
  const newValue = (): LadiInput => {
    const v = { ...emptyLadi(), kind };
    if (kind === 'client') v.domain = { ...v.domain, domainFee: mostCommon(all.map(x => x.domain.domainFee)), hostingFee: mostCommon(all.map(x => x.domain.hostingFee)) };
    return v;
  };
  const create = () => { startEdit('', newValue()); setEditParam('moi', true); };

  // Tự tra cứu hàng loạt (sau khi thêm nhiều web, hoặc nút "Tự cập nhật"): điền tên web, nhà đăng ký, hạn tên miền còn trống
  const [autoRun, setAutoRun] = useState<{ done: number; total: number; filled: number } | null>(null);
  const autoFillAll = async (list: LadiSite[]) => {
    const todo = list.filter(x => x.kind === 'client' && (x.repo || x.domain.name || siteHost(x.url)));
    if (!todo.length) return;
    setAutoRun({ done: 0, total: todo.length, filled: 0 });
    let filled = 0, i = 0;
    const worker = async () => {
      while (i < todo.length) {
        const x = todo[i++];
        const isRepo = !x.domain.name && !!x.repo && /github\.com/i.test(x.url);
        const d = isRepo ? '' : x.domain.name || siteHost(x.url);
        const base = valueOf(x);
        const { value: got, filled: f } = applyLookup({ ...base, domain: { ...base.domain, name: d } }, await lookupDomain(isRepo ? x.repo : d));
        const value = linkParts(got);
        if (f.length || d !== x.domain.name) {
          try {
            const { item } = await call<{ item: LadiSite }>('PUT', { id: x.id, item: value });
            setItems(xs => (xs || []).map(y => y.id === item.id ? item : y));
            if (f.length) filled++;
          } catch {}
        }
        setAutoRun(r => r && { ...r, done: r.done + 1, filled });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setTimeout(() => setAutoRun(null), 6000);
  };
  const closeEdit = async () => {
    if (editing && JSON.stringify(editing.value) !== editing.base && !(await ask('Bỏ các thay đổi chưa lưu?', { confirmLabel: 'Bỏ thay đổi' }))) return;
    setEditing(null); setEditParam('', true);
  };
  // Trang sửa web khách: nhập link / tên miền → tự tra cứu (tên web, nhà đăng ký, hạn tên miền) điền vào ô còn trống
  const [lookupNote, setLookupNote] = useState('');
  const looked = useRef('');
  const editingRef = useRef(editing);
  editingRef.current = editing;
  const editDomain = editing && editing.value.kind === 'client'
    ? (editing.value.domain.name || (() => { const h = siteHost(editing.value.url); return h && !isLadiHost(h) && h.includes('.') ? h : ''; })())
    : '';
  useEffect(() => {
    if (!editing) { looked.current = ''; setLookupNote(''); return; }
    const d = editDomain.toLowerCase();
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) || looked.current === d) return;
    const t = setTimeout(async () => {
      looked.current = d;
      setLookupNote(`Đang tự tra cứu ${d}…`);
      const r = await lookupDomain(d);
      const cur = editingRef.current;
      if (!cur) return;
      const withName = cur.value.domain.name ? cur.value : { ...cur.value, domain: { ...cur.value.domain, name: d } };
      const { filled } = applyLookup(withName, r);
      setEditing(e => {
        if (!e) return e;
        const v = e.value.domain.name ? e.value : { ...e.value, domain: { ...e.value.domain, name: d } };
        return { ...e, value: linkParts(applyLookup(v, r).value) };
      });
      setLookupNote(lookupMessage(r, filled, d));
    }, 700);
    return () => clearTimeout(t);
  }, [editDomain, !!editing]); // eslint-disable-line react-hooks/exhaustive-deps

  // Thêm nhanh web khách: dán 1 link (web hoặc GitHub) → tự lấy hết; chi tiết (báo giá, hợp đồng…) mở khi cần
  const [details, setDetails] = useState(false);
  const [quickBusy, setQuickBusy] = useState(false);
  useEffect(() => { if (!editing) setDetails(false); }, [!!editing]); // eslint-disable-line react-hooks/exhaustive-deps
  const quickFill = async (raw: string) => {
    const q = raw.trim();
    if (!q || quickBusy) return;
    setQuickBusy(true); setFormErr('');
    setLookupNote(`Đang tự tra cứu ${q}…`);
    const r = await lookupDomain(q);
    setQuickBusy(false);
    const cur = editingRef.current;
    if (!cur) return;
    // Mỗi lần dán link mới: làm lại từ đầu, chỉ giữ khách hàng / người phụ trách / ghi chú đã gõ
    const fresh: LadiInput = { ...newValue(), client: cur.value.client, owner: cur.value.owner, note: cur.value.note, status: cur.value.status };
    if (!r?.repo && !r?.url) fresh.url = normalizeUrl(q);
    const res = applyLookup(fresh, r);
    let value = res.value;
    const filled = [...res.filled];
    if (value.url && !value.timeline.start) { value = { ...value, timeline: { ...value.timeline, start: today() } }; filled.push('ngày bắt đầu (hôm nay)'); }
    value = linkParts(value);
    if (value.domain.name) looked.current = value.domain.name;
    setEditing(e => e && { ...e, value });
    setLookupNote(lookupMessage(r, filled, q));
  };

  // Mở thẳng /admin/landing-ladi/?sua=<mã> (tải lại trang, nút Back / Forward)
  useEffect(() => {
    if (!items) return;
    if (!editParam) { if (editing) setEditing(null); return; }
    if (editing && (editing.id === editParam || (editParam === 'moi' && !editing.id))) return;
    if (editParam === 'moi') { startEdit('', newValue()); return; }
    const x = items.find(y => y.id === editParam);
    if (x) startEdit(x.id, valueOf(x)); else setEditParam('');
  }, [editParam, items]); // eslint-disable-line react-hooks/exhaustive-deps
  // Mở thẳng tới phần (Báo giá, Hợp đồng…) đã bấm
  useEffect(() => {
    if (editing && editing.tab !== 'info') setTimeout(() => document.getElementById(`ldp-sec-${editing.tab}`)?.scrollIntoView({ block: 'start' }), 60);
  }, [editing?.id, editing?.tab]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = async (x: LadiSite) => {
    if (!(await ask(`Xoá "${x.name}" khỏi sổ?`, { body: 'Chỉ xoá khỏi sổ quản lý của DANAVA, landing trên LadiPage vẫn giữ nguyên.', confirmLabel: 'Xoá' }))) return;
    try { await call('DELETE', undefined, `?id=${encodeURIComponent(x.id)}`); setItems(xs => (xs || []).filter(y => y.id !== x.id)); }
    catch (e) { setLoadErr(e instanceof Error ? e.message : 'Không xoá được.'); }
  };

  if (!items && !loadErr) return <Loading label="Đang tải sổ landing…" />;
  if (!items) return <ErrorBox retry={load}>{loadErr}</ErrorBox>;

  if (pasting) return (
    <PastePage kind={kind} existing={new Set(all.map(x => x.url))} clients={clients} owners={owners} onBack={() => setPasting(false)}
      onSaved={added => { setItems(xs => [...added, ...(xs || [])]); setPasting(false); autoFillAll(added); }} />
  );

  if (editing) {
    const v = editing.value, cl = v.kind === 'client';
    const set = (p: Partial<LadiInput>) => setEditing(e => e && { ...e, value: linkParts({ ...e.value, ...p }) });
    // Cập nhật một phần (tên miền, báo giá…) trên dữ liệu mới nhất — file tải lên xong muộn không ghi đè chữ vừa gõ
    const part = <K extends 'domain' | 'timeline' | 'quote' | 'contract' | 'invoice'>(k: K) => (p: Partial<LadiInput[K]>) =>
      setEditing(e => e && { ...e, value: linkParts({ ...e.value, [k]: { ...e.value[k], ...p } }) });
    // Báo giá / hợp đồng / hoá đơn quản lý ở hồ sơ khách hàng (CRM): form web chỉ giữ thông tin và tên miền.
    // Bản ghi cũ đã nhập các phần này thì vẫn hiện trong một mục gọn để xem / sửa, không mất dữ liệu.
    const oldMoney = cl && (v.quote.status !== 'none' || !!v.quote.amount || !!v.quote.files.length || v.contract.status !== 'none' || !!v.contract.value || !!v.contract.files.length || v.invoice.status !== 'none' || !!v.invoice.amount || !!v.invoice.files.length);
    const nav = undefined;
    const title = editing.id ? (cl && v.domain.name ? v.domain.name : v.name || 'Sửa landing') : cl ? 'Thêm web làm cho khách' : 'Thêm landing tự sinh';
    if (cl && !editing.id && !details) return (
      <PageShell title={title} sub="Chỉ cần dán 1 link — hệ thống tự lấy thông tin, kiểm tra lại rồi bấm Thêm vào sổ." onBack={closeEdit}
        actions={<><Button variant="ghost" onClick={closeEdit}>Huỷ</Button><Button variant="primary" loading={saving} disabled={!v.url.trim() || quickBusy} onClick={save}>Thêm vào sổ</Button></>}>
        {formErr && <p className="ldp-err" role="alert">{formErr}</p>}
        {lookupNote && <p className={`ldp-auto${quickBusy ? ' is-busy' : ''}`}><Wand2 size={15} aria-hidden="true" />{lookupNote}</p>}
        <QuickAdd value={v} set={set} setDomain={part('domain')} busy={quickBusy} onLookup={quickFill} onMore={() => setDetails(true)} clients={clients} />
      </PageShell>
    );
    return (
      <PageShell title={title} sub={editing.id ? LADI_KIND[v.kind].label + (v.client ? ` · ${v.client}` : '') : undefined} onBack={closeEdit} nav={nav}
        actions={<><Button variant="ghost" onClick={closeEdit}>Huỷ</Button><Button variant="primary" loading={saving} disabled={!v.url.trim()} onClick={save}>{editing.id ? 'Lưu thay đổi' : 'Thêm vào sổ'}</Button></>}>
        {formErr && <p className="ldp-err" role="alert">{formErr}</p>}
        {cl && lookupNote && <p className={`ldp-auto${lookupNote.startsWith('Đang') ? ' is-busy' : ''}`}><Wand2 size={15} aria-hidden="true" />{lookupNote}</p>}
        <Section id="info" icon={<Pencil size={17} />} title="Thông tin">
          <SiteForm value={v} set={set} clients={clients} owners={owners} />
        </Section>
        {cl && <>
          <Section id="domain" icon={<Globe size={17} />} title="Tên miền & hosting" desc="Hạn tên miền / hosting dùng để nhắc gia hạn (≤ 30 ngày).">
            <DomainForm domain={v.domain} timeline={v.timeline} setDomain={part('domain')} setTimeline={part('timeline')} />
          </Section>
          {oldMoney && (
            <details className="ldp-more ldp-more--card">
              <summary><Receipt size={16} aria-hidden="true" /> Báo giá, hợp đồng, hoá đơn đã nhập trước đây (nay quản lý ở hồ sơ khách hàng)</summary>
              <Section id="quote" icon={<Receipt size={17} />} title="Báo giá"><QuoteForm value={v.quote} set={part('quote')} /></Section>
              <Section id="contract" icon={<FileSignature size={17} />} title="Hợp đồng"><ContractForm value={v.contract} set={part('contract')} /></Section>
              <Section id="invoice" icon={<Banknote size={17} />} title="Hoá đơn & thanh toán"><InvoiceForm value={v.invoice} set={part('invoice')} /></Section>
            </details>
          )}
        </>}
      </PageShell>
    );
  }

  const stats: { id: string; label: string; n: number; tone?: string }[] = isClient ? [
    { id: '', label: 'Tất cả', n: all.length },
    ...(over.length ? [{ id: 'over', label: 'Quá hạn', n: over.length, tone: 'red' }] : []),
    { id: 'due30', label: 'Hết hạn ≤ 30 ngày', n: due30.length, tone: due30.length ? 'amber' : undefined },
    { id: 'due90', label: '31–90 ngày', n: due90.length },
    ...(noDate.length ? [{ id: 'nodate', label: 'Chưa nhập hạn', n: noDate.length }] : [])
  ] : [
    { id: '', label: 'Tất cả', n: all.length },
    { id: 'live', label: 'Đang chạy', n: counts.live, tone: 'green' },
    { id: 'draft', label: 'Đang làm', n: counts.draft, tone: 'amber' },
    { id: 'paused', label: 'Tạm dừng', n: counts.paused },
    { id: 'ended', label: 'Đã kết thúc', n: counts.ended },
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
              <span className="ldp-kind__text"><b>{LADI_KIND[k].label}</b><small>{k === 'auto' ? 'Hệ thống tự tạo · link + mật khẩu' : 'Tên miền · hosting · gia hạn · báo giá · hợp đồng'}</small></span>
              <span className="ldp-kind__n">{n}</span>
            </button>
          );
        })}
      </div>
      {isClient && all.length > 0 && (
        <div className="ldp-money-sum ldp-money-sum--4">
          <button type="button" className={`ldp-renewsum${over.length + due30.length ? ' is-alert' : ''}`} onClick={() => setStatus(over.length ? 'over' : 'due30')}>
            <small>Cần gia hạn (≤ 30 ngày)</small>
            <b>{over.length + due30.length} web{renewFee30 ? <em> · {formatVnd(renewFee30)}</em> : null}</b>
          </button>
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
        {isClient && (
          <div className="ldp-view" role="group" aria-label="Kiểu xem">
            <button type="button" className={table ? 'is-on' : ''} onClick={() => setView('')} aria-pressed={table}><Rows3 size={15} />Bảng gia hạn</button>
            <button type="button" className={!table ? 'is-on' : ''} onClick={() => setView('the')} aria-pressed={!table}><LayoutGrid size={15} />Thẻ</button>
          </div>
        )}
      </div>

      {autoRun && (
        <p className={`ldp-auto${autoRun.done < autoRun.total ? ' is-busy' : ''}`}><Wand2 size={15} aria-hidden="true" />
          {autoRun.done < autoRun.total ? `Đang tự tra cứu ${autoRun.done}/${autoRun.total} web (tên web, nhà đăng ký, hạn tên miền)…`
            : `Xong: đã tự điền thông tin cho ${autoRun.filled}/${autoRun.total} web. Tên miền .vn chưa có hạn nằm trong mục "Chưa nhập hạn".`}
        </p>
      )}
      <SearchBar value={q} onChange={setQ} actions={canEdit ? (
        <>
          {isClient && <Button variant="ghost" disabled={!!autoRun && autoRun.done < autoRun.total} onClick={() => autoFillAll(all.filter(x => !x.name.trim() || /^\[|^danava[0-9a-f]+$/.test(x.name) || !x.domain.expires || !x.domain.provider || !x.domain.name))} title="Tự tra cứu tên web, nhà đăng ký, hạn tên miền cho các web còn thiếu"><RefreshCw size={15} />Tự cập nhật</Button>}
          <Button variant="secondary" onClick={() => setPasting(true)}><ClipboardPaste size={16} />{isClient ? 'Thêm nhiều web' : 'Dán nhanh'}</Button>
          <Button variant="primary" onClick={create}><Plus size={16} />{isClient ? 'Thêm web khách' : 'Thêm landing'}</Button>
        </>
      ) : undefined} placeholder={isClient ? 'Tìm theo tên, link, tên miền, khách hàng, số HĐ / hoá đơn…' : 'Tìm theo tên, link, khách hàng, ghi chú…'}>
        {clients.length > 0 && <select value={client} onChange={e => setClient(e.target.value)} aria-label="Khách hàng"><option value="">Mọi khách hàng</option>{clients.map(c => <option key={c}>{c}</option>)}</select>}
        {owners.length > 0 && <select value={owner} onChange={e => setOwner(e.target.value)} aria-label="Người phụ trách"><option value="">Mọi người phụ trách</option>{owners.map(c => <option key={c}>{c}</option>)}</select>}
        {(q || status || client || owner) && <Button size="sm" variant="ghost" onClick={() => { setQ(''); setStatus(''); setClient(''); setOwner(''); }}><X size={14} />Bỏ lọc</Button>}
      </SearchBar>

      {!all.length ? (
        isClient ? (
          <Empty title="Chưa có web nào làm cho khách" action={canEdit ? <Button variant="primary" onClick={create}><Plus size={16} />Thêm web khách đầu tiên</Button> : undefined}>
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
          {table
            ? <RenewTable rows={slice} canEdit={canEdit} onEdit={edit} onRenew={renew} onDelete={remove} onSwitch={switchKind} />
            : <div className="ldp-grid">
              {slice.map(x => <SiteCard key={x.id} x={x} canEdit={canEdit} onEdit={tab => edit(x, tab)} onDelete={() => remove(x)} onSwitch={() => switchKind(x)} />)}
            </div>}
          {pager}
        </>
      )}


    </div>
  );
}
