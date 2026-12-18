'use client';
/**
 * Hồ sơ khách hàng → tab "Hợp đồng" và "Hoá đơn".
 *  - Hợp đồng: mỗi dịch vụ (chưa gắn hợp đồng có giá trị) là một hợp đồng dịch vụ; hợp đồng nhập theo cách cũ giữ nguyên.
 *    Xem hợp đồng = bản hợp đồng dựng từ hồ sơ; Xuất PDF = mở hộp in của trình duyệt (chọn "Lưu thành PDF").
 *  - Hoá đơn: Tổng phải thu / Đã thanh toán / Còn nợ + từng hoá đơn (ghi nhận đã thu, in).
 * Dữ liệu tính từ hồ sơ khách (lib/crm.ts → billing), không có bảng riêng.
 */
import { AlertCircle, CalendarClock, CheckCircle2, Eye, FileDown, FileSignature, Pencil, Plus, Printer, Receipt, ScrollText, Store, Trash2, UserRound, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import { billing, daysTo, docCode, formatVnd, itemState, newSubId, termText, today, type CrmBill, type CrmInvoice, type CrmContract, type CrmCustomer, type CrmInput, type CrmItem, type CrmItemState } from '@/lib/crm';
import { Button, Modal, ask } from './kit';

type SaveFn = (next: CrmInput, done: string) => Promise<true | string>;

const COMPANY = { name: 'CÔNG TY CỔ PHẦN GIẢI PHÁP DANAVA', tax: '0401883105', addr: '08 Đặng Vũ Hỷ, P. An Hải, TP. Đà Nẵng', web: 'danava.com.vn' };
const vnDate = (d: string) => (d ? d.split('-').reverse().join('/') : '');
const money = (n: number) => (n > 0 ? formatVnd(n) : '0 đ');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const input = (c: CrmCustomer): CrmInput => {
  const { id: _i, createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest } = c;
  return rest;
};

/* ---------------------------------------------------------------- Đọc số tiền bằng chữ */
const DIGIT = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
function readTriple(n: number, full: boolean): string {
  const h = Math.floor(n / 100), t = Math.floor((n % 100) / 10), u = n % 10;
  const out: string[] = [];
  if (h || full) out.push(DIGIT[h], 'trăm');
  if (t > 1) out.push(DIGIT[t], 'mươi');
  else if (t === 1) out.push('mười');
  else if (u && (h || full)) out.push('linh');
  if (u) out.push(u === 1 && t > 1 ? 'mốt' : u === 5 && t ? 'lăm' : u === 4 && t > 1 ? 'tư' : DIGIT[u]);
  return out.join(' ');
}
export function readVnd(n: number): string {
  n = Math.round(n);
  if (!n) return 'Không đồng';
  const units = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];
  const parts: string[] = [];
  let i = 0;
  while (n > 0) {
    const g = n % 1000;
    n = Math.floor(n / 1000);
    if (g) parts.unshift(`${readTriple(g, n > 0)} ${units[i]}`.trim());
    i++;
  }
  const s = parts.join(' ').replace(/\s+/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1) + ' đồng';
}

/* ---------------------------------------------------------------- In / Xuất PDF */
function printHtml(html: string) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  f.srcdoc = html;
  f.onload = () => {
    const w = f.contentWindow;
    if (!w) return;
    w.focus();
    w.print();
    setTimeout(() => f.remove(), 60_000);
  };
  document.body.appendChild(f);
}

const PAPER_CSS = `
*{box-sizing:border-box}body{margin:0;background:#eef1f6;font:14px/1.6 "Be Vietnam Pro",system-ui,-apple-system,"Segoe UI",Arial,sans-serif;color:#1b2440}
.page{max-width:820px;margin:24px auto;background:#fff;padding:56px 64px;border-radius:6px;box-shadow:0 10px 40px rgba(20,34,74,.12);position:relative;overflow:hidden}
.page:before{content:"";position:absolute;inset:0 0 auto 0;height:6px;background:linear-gradient(90deg,#14224a,#2c4a9a 60%,#f26b1d)}
.mark{position:absolute;right:-60px;top:120px;font-size:150px;font-weight:900;color:rgba(20,34,74,.035);transform:rotate(-18deg);letter-spacing:-4px;pointer-events:none}
.head{display:flex;justify-content:space-between;gap:24px;align-items:flex-start;border-bottom:1px solid #e3e7ef;padding-bottom:18px}
.brand b{display:block;font-size:22px;letter-spacing:.5px;color:#14224a}.brand b i{font-style:normal;color:#f26b1d}
.brand small,.meta small{display:block;color:#64708a;font-size:12px}
.meta{text-align:right}.meta strong{display:inline-block;margin-top:4px;padding:4px 10px;border-radius:999px;background:#fff1e8;color:#c4530f;font-size:12px;letter-spacing:.5px}
.nation{text-align:center;margin:22px 0 6px;font-size:13px}.nation b{display:block;letter-spacing:.4px}.nation span{display:inline-block;border-bottom:1px solid #1b2440;padding-bottom:2px}
h1{text-align:center;font-size:23px;letter-spacing:1px;margin:18px 0 2px;color:#14224a}.sub{text-align:center;color:#64708a;margin:0 0 22px}
.parties{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
.party{border:1px solid #e3e7ef;border-radius:10px;padding:14px 16px;background:#fafbfd}.party h3{margin:0 0 6px;font-size:12px;letter-spacing:.8px;text-transform:uppercase;color:#f26b1d}
.party p{margin:2px 0;font-size:13px}.party p b{color:#14224a}
h2{font-size:15px;margin:22px 0 8px;color:#14224a}h2 em{font-style:normal;color:#f26b1d;margin-right:6px}
table{width:100%;border-collapse:collapse;font-size:13px;margin:6px 0}th{background:#14224a;color:#fff;text-align:left;font-weight:600;padding:9px 10px}th:last-child,td:last-child{text-align:right}
td{padding:9px 10px;border-bottom:1px solid #e9ecf3}tr.sum td{border:0;font-weight:700;color:#14224a}tr.sum td.big{font-size:17px;color:#c4530f}
ul{margin:4px 0 0;padding-left:20px}li{margin:3px 0}
.words{margin:6px 0 0;padding:10px 14px;border-left:3px solid #f26b1d;background:#fff7f1;font-style:italic;font-size:13px}
.sign{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:40px;text-align:center}.sign b{display:block;color:#14224a}.sign small{color:#64708a}.sign div{min-height:130px}
.stamp{display:inline-block;margin-top:18px;padding:6px 14px;border:2px solid #1f9d55;color:#1f9d55;border-radius:8px;font-weight:800;letter-spacing:1px;transform:rotate(-6deg)}
.stamp.is-owe{border-color:#d63b3b;color:#d63b3b}
.foot{margin-top:28px;padding-top:12px;border-top:1px dashed #d5dbe6;color:#8a94ab;font-size:11px;text-align:center}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.tiles div{border-radius:10px;padding:10px 12px;background:#f4f6fb}.tiles small{display:block;color:#64708a;font-size:11px;text-transform:uppercase;letter-spacing:.6px}.tiles b{font-size:16px;color:#14224a}
@media print{body{background:#fff}.page{margin:0;box-shadow:none;border-radius:0;padding:24px 28px;max-width:none}@page{margin:12mm}}
`;

function partyB(c: CrmCustomer) {
  return `<div class="party"><h3>Bên B · Khách hàng</h3><p><b>${esc(c.name)}</b></p>
${c.contact ? `<p>Đại diện / liên hệ: ${esc(c.contact)}</p>` : ''}${c.taxCode ? `<p>MST: ${esc(c.taxCode)}</p>` : ''}
${c.address ? `<p>Địa chỉ: ${esc(c.address)}</p>` : ''}${c.phone ? `<p>Điện thoại: ${esc(c.phone)}</p>` : ''}${c.email ? `<p>Email: ${esc(c.email)}</p>` : ''}</div>`;
}
const partyA = `<div class="party"><h3>Bên A · Bên cung cấp</h3><p><b>${COMPANY.name}</b></p><p>MST: ${COMPANY.tax}</p><p>Địa chỉ: ${COMPANY.addr}</p><p>Website: ${COMPANY.web}</p></div>`;
const head = (kind: string, code: string, date: string) => `<div class="head"><div class="brand"><b>DANA<i>VA</i></b><small>${COMPANY.name}</small><small>MST ${COMPANY.tax} · ${COMPANY.addr}</small></div>
<div class="meta"><small>${kind}</small><strong>${esc(code)}</strong><small style="margin-top:6px">Ngày lập: ${vnDate(date) || '—'}</small></div></div>`;
const shell = (title: string, body: string) => `<!doctype html><html lang="vi"><head><meta charset="utf-8"><title>${esc(title)}</title><style>${PAPER_CSS}</style></head><body><div class="page"><div class="mark">DANAVA</div>${body}</div></body></html>`;

/* ---------------------------------------------------------------- Hợp đồng */
type Deal = {
  id: string; code: string; title: string; plan: string; term: string; amount: number; owed: number;
  start: string; end: string; state: CrmItemState; legacy: boolean; items: CrmItem[]; contract?: CrmContract;
};

function dealsOf(c: CrmCustomer): Deal[] {
  const out: Deal[] = [];
  const ids = new Set(c.contracts.map(k => k.id));
  for (const k of c.contracts) {
    const items = c.items.filter(i => i.contractId === k.id);
    const state: CrmItemState = k.status === 'cancelled' || k.status === 'ended' ? 'stopped'
      : !k.end ? 'forever' : (daysTo(k.end) ?? 0) < 0 ? 'expired' : (daysTo(k.end) ?? 99) <= 30 ? 'soon' : 'active';
    const amount = k.value || items.reduce((n, i) => n + i.price, 0);
    out.push({ id: k.id, code: k.number || 'HD-' + docCode(k.signed || k.start, k.id), title: k.title || items.map(i => i.name).join(', ') || 'Hợp đồng dịch vụ', plan: items.map(i => i.plan).filter(Boolean).join(' · '),
      term: k.start && k.end ? termText({ start: k.start, end: k.end, cycle: 'once' }) : 'Theo hợp đồng', amount, owed: k.value ? Math.max(0, k.value - k.paid) : items.reduce((n, i) => n + (i.owed || 0), 0),
      start: k.signed || k.start, end: k.end, state, legacy: true, items, contract: k });
  }
  for (const x of c.items) {
    if (ids.has(x.contractId)) continue;
    out.push({ id: x.id, code: 'HD-' + docCode(x.start, x.id), title: x.name, plan: x.plan, term: termText(x), amount: x.price, owed: x.owed || 0, start: x.start, end: x.end, state: itemState(x), legacy: false, items: [x] });
  }
  const rank: Record<CrmItemState, number> = { soon: 0, active: 1, forever: 2, expired: 3, stopped: 4 };
  return out.sort((a, b) => rank[a.state] - rank[b.state] || b.start.localeCompare(a.start));
}

const STATE: Record<CrmItemState, string> = { active: 'Đang hiệu lực', forever: 'Không thời hạn', soon: 'Sắp hết hạn', expired: 'Đã hết hạn', stopped: 'Đã kết thúc' };

function contractHtml(c: CrmCustomer, d: Deal) {
  const rows = d.items.length ? d.items.map((i, n) => `<tr><td>${n + 1}</td><td><b>${esc(i.name)}</b>${i.plan ? `<br><small>${esc(i.plan)}</small>` : ''}</td><td>${esc(termText(i))}</td><td>${vnDate(i.start) || '—'} → ${vnDate(i.end) || 'không thời hạn'}</td><td>${money(i.price)}</td></tr>`).join('')
    : `<tr><td>1</td><td><b>${esc(d.title)}</b></td><td>${esc(d.term)}</td><td>${vnDate(d.start) || '—'} → ${vnDate(d.end) || 'không thời hạn'}</td><td>${money(d.amount)}</td></tr>`;
  const body = `${head('Hợp đồng dịch vụ', d.code, d.start)}
<div class="nation"><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b><span>Độc lập – Tự do – Hạnh phúc</span></div>
<h1>HỢP ĐỒNG CUNG CẤP DỊCH VỤ</h1><p class="sub">Số: ${esc(d.code)} · ${esc(d.title)}</p>
<div class="parties">${partyA}${partyB(c)}</div>
<h2><em>Điều 1.</em>Nội dung dịch vụ</h2>
<table><thead><tr><th>#</th><th>Dịch vụ / gói</th><th>Thời hạn</th><th>Hiệu lực</th><th>Thành tiền</th></tr></thead><tbody>${rows}
<tr class="sum"><td colspan="4">Tổng giá trị hợp đồng</td><td class="big">${money(d.amount)}</td></tr></tbody></table>
<p class="words">Bằng chữ: ${readVnd(d.amount)}.</p>
<h2><em>Điều 2.</em>Thanh toán</h2><ul><li>Bên B thanh toán cho Bên A bằng tiền mặt hoặc chuyển khoản theo từng kỳ dịch vụ.</li>
<li>Tình trạng hiện tại: ${d.owed > 0 ? `còn phải thu <b>${money(d.owed)}</b>` : '<b>đã thanh toán đủ</b>'}.</li></ul>
<h2><em>Điều 3.</em>Thời hạn &amp; gia hạn</h2><ul><li>Hợp đồng có hiệu lực từ ${vnDate(d.start) || 'ngày ký'}${d.end ? ` đến hết ngày ${vnDate(d.end)}` : ', không xác định thời hạn'}.</li>
<li>Bên A gửi thông báo nhắc gia hạn trước 30, 7 và 1 ngày khi dịch vụ sắp hết hạn.</li></ul>
<h2><em>Điều 4.</em>Trách nhiệm hai bên</h2><ul><li>Bên A cung cấp dịch vụ đúng mô tả, hỗ trợ kỹ thuật trong giờ làm việc và bảo mật thông tin của Bên B.</li>
<li>Bên B cung cấp thông tin, nội dung cần thiết và thanh toán đúng hạn.</li><li>Mọi thay đổi được hai bên thống nhất bằng văn bản hoặc email.</li></ul>
<div class="sign"><div><b>ĐẠI DIỆN BÊN A</b><small>(Ký, ghi rõ họ tên, đóng dấu)</small></div><div><b>ĐẠI DIỆN BÊN B</b><small>(Ký, ghi rõ họ tên)</small></div></div>
<p class="foot">Lập từ hồ sơ khách hàng${c.owner ? ` · Phụ trách: ${esc(c.owner)}` : ''} · ${COMPANY.web}</p>`;
  return shell(`${d.code} – ${c.name}`, body);
}

function ContractView({ customer, deal, onClose }: { customer: CrmCustomer; deal: Deal; onClose: () => void }) {
  const html = useMemo(() => contractHtml(customer, deal), [customer, deal]);
  const files = deal.contract?.files || [];
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} size="lg" title={`Hợp đồng ${deal.code}`} description={`${deal.title} · ${customer.name}`}
      footer={<><Button variant="ghost" onClick={onClose}>Đóng</Button><Button variant="primary" onClick={() => printHtml(html)}><FileDown size={15} /> Xuất PDF</Button></>}>
      {files.length > 0 && (
        <p className="cb-attach">Bản đã ký: {files.map(f => <a key={f.id} href={`/api/admin/crm/files/?id=${f.id}&name=${encodeURIComponent(f.name)}`} target="_blank" rel="noopener">{f.name}</a>)}</p>
      )}
      <iframe className="cb-paper" title={`Hợp đồng ${deal.code}`} srcDoc={html} />
    </Modal>
  );
}

export function ContractsBoard({ customer: cur }: { customer: CrmCustomer }) {
  const deals = useMemo(() => dealsOf(cur), [cur]);
  const [open, setOpen] = useState<Deal | null>(null);
  const live = deals.filter(d => d.state === 'active' || d.state === 'soon' || d.state === 'forever');
  const value = deals.reduce((n, d) => n + d.amount, 0);
  const by = cur.owner || cur.updatedBy || 'Hệ thống';
  return (
    <section className="cb" aria-label="Hợp đồng">
      <header className="cb-head">
        <div className="cb-head__title">
          <span className="cb-head__icon" aria-hidden="true"><FileSignature size={20} /></span>
          <div><h3>Hợp đồng</h3><p>Mỗi gói dịch vụ là một hợp đồng. Bấm “Xem hợp đồng” để mở bản đầy đủ, “Xuất PDF” để in hoặc lưu file.</p></div>
        </div>
        <div className="cb-head__stats">
          <div><b>{deals.length}</b><span>Hợp đồng</span></div>
          <div className="is-live"><b>{live.length}</b><span>Đang hiệu lực</span></div>
          <div><b>{value ? formatVnd(value) : '—'}</b><span>Tổng giá trị</span></div>
        </div>
      </header>
      {!deals.length ? <p className="cb-empty"><ScrollText size={22} aria-hidden="true" /> Chưa có hợp đồng. Thêm dịch vụ cho khách là hợp đồng tự xuất hiện ở đây.</p> : (
        <ul className="cb-deals">
          {deals.map(d => {
            const a = daysTo(d.start), b = daysTo(d.end);
            const pct = a !== null && b !== null && b - a > 0 ? Math.max(0, Math.min(100, Math.round((-a / (b - a)) * 100))) : d.state === 'expired' ? 100 : null;
            const [dd, mm, yy] = (vnDate(d.start) || '––/––/––––').split('/');
            return (
              <li key={d.id} className={`cb-deal is-${d.state}`}>
                <div className="cb-deal__stub" aria-hidden="true"><b>{dd}</b><span>Th{Number(mm) || '–'}</span><small>{yy}</small></div>
                <div className="cb-deal__body">
                  <div className="cb-deal__top">
                    <code className="cb-code">{d.code}</code>
                    <span className="cb-pill is-src"><Store size={12} aria-hidden="true" /> {d.legacy ? 'Hợp đồng nhập tay' : 'Lập trên hệ thống'}</span>
                    <span className={`cb-pill is-${d.state}`}>{STATE[d.state]}</span>
                    {d.owed > 0 && <span className="cb-pill is-owe">Còn nợ {formatVnd(d.owed)}</span>}
                  </div>
                  <p className="cb-deal__name">{d.title}{d.plan && <small> · {d.plan}</small>}</p>
                  <p className="cb-deal__line"><b>{d.term}</b> · <b>{d.amount ? formatVnd(d.amount) : 'Chưa ghi giá'}</b> · {d.end ? <>hạn đến <b>{vnDate(d.end)}</b></> : 'không thời hạn'}</p>
                  {pct !== null && <div className="cb-deal__bar" role="img" aria-label={`Đã dùng ${pct}% thời hạn`}><i style={{ width: `${pct}%` }} /></div>}
                  <p className="cb-deal__by"><UserRound size={12} aria-hidden="true" /> Lập bởi <b>{by}</b>{d.start && <> lúc {vnDate(d.start)}</>}</p>
                </div>
                <div className="cb-deal__acts">
                  <Button size="sm" variant="navy" onClick={() => setOpen(d)}><Eye size={15} /> Xem hợp đồng</Button>
                  <Button size="sm" onClick={() => printHtml(contractHtml(cur, d))}><FileDown size={15} /> Xuất PDF</Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {open && <ContractView customer={cur} deal={open} onClose={() => setOpen(null)} />}
    </section>
  );
}

/* ---------------------------------------------------------------- Hoá đơn */
function invoiceHtml(c: CrmCustomer, b: CrmBill) {
  const body = `${head('Hoá đơn dịch vụ', b.code, b.date)}
<h1>HOÁ ĐƠN THANH TOÁN</h1><p class="sub">${esc(b.title)}${b.plan ? ` · ${esc(b.plan)}` : ''}</p>
<div class="parties">${partyA}${partyB(c)}</div>
<table><thead><tr><th>Nội dung</th><th>Loại</th><th>Thời hạn</th><th>Số tiền</th></tr></thead><tbody>
<tr><td><b>${esc(b.title)}</b>${b.plan ? `<br><small>${esc(b.plan)}</small>` : ''}</td><td>${b.kind === 'item' ? 'Gói dịch vụ' : b.kind === 'invoice' ? 'Hoá đơn' : 'Hợp đồng'}</td><td>${esc(b.period)}</td><td>${money(b.amount)}</td></tr>
<tr class="sum"><td colspan="3">Tổng cộng</td><td class="big">${money(b.amount)}</td></tr></tbody></table>
<p class="words">Bằng chữ: ${readVnd(b.amount)}.</p>
<div class="tiles"><div><small>Phải thu</small><b>${money(b.amount)}</b></div><div><small>Đã thanh toán</small><b>${money(b.paid)}</b></div><div><small>Còn nợ</small><b>${money(b.owed)}</b></div></div>
<div style="text-align:center"><span class="stamp${b.owed > 0 ? ' is-owe' : ''}">${b.owed > 0 ? 'CHƯA THU ĐỦ' : 'ĐÃ THANH TOÁN'}</span></div>
<div class="sign"><div><b>NGƯỜI LẬP</b><small>(Ký, ghi rõ họ tên)</small></div><div><b>KHÁCH HÀNG</b><small>(Ký, ghi rõ họ tên)</small></div></div>
<p class="foot">Hoá đơn nội bộ, không thay thế hoá đơn GTGT · ${COMPANY.web}</p>`;
  return shell(`${b.code} – ${c.name}`, body);
}

type Filter = 'all' | 'owe' | 'paid';

const blankInvoice = (): CrmInvoice => ({ id: newSubId('hn'), title: '', plan: '', date: today(), amount: 0, paid: 0, note: '', itemId: '' });
const digits = (s: string) => Number(s.replace(/\D/g, '').slice(0, 13)) || 0;
const group = (n: number) => (n ? new Intl.NumberFormat('vi-VN').format(n) : '');

function InvoiceForm({ value, items, isNew, onClose, onSave }: { value: CrmInvoice; items: CrmItem[]; isNew: boolean; onClose: () => void; onSave: (v: CrmInvoice) => Promise<true | string> }) {
  const [v, setV] = useState(value);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (p: Partial<CrmInvoice>) => setV(x => ({ ...x, ...p }));
  const fromItem = (id: string) => {
    const it = items.find(i => i.id === id);
    if (!it) return set({ itemId: '' });
    set({ itemId: id, title: it.name, plan: [it.plan, termText(it)].filter(Boolean).join(' · '), amount: it.price || v.amount, paid: 0 });
  };
  async function submit() {
    if (!v.title.trim()) return setErr('Nhập nội dung thu.');
    if (v.amount <= 0) return setErr('Nhập số tiền.');
    setSaving(true); setErr('');
    const r = await onSave({ ...v, title: v.title.trim(), paid: Math.min(v.paid, v.amount) });
    setSaving(false);
    if (r !== true) setErr(r);
  }
  const owe = Math.max(0, v.amount - v.paid);
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title={isNew ? 'Tạo hoá đơn' : 'Sửa hoá đơn'} description="Hoá đơn nội bộ để theo dõi tiền thu của khách. In ra được, không thay thế hoá đơn GTGT."
      footer={<><Button variant="ghost" onClick={onClose}>Huỷ</Button><Button variant="primary" onClick={submit} disabled={saving}>{saving ? 'Đang lưu…' : isNew ? 'Tạo hoá đơn' : 'Lưu'}</Button></>}>
      <div className="cb-form">
        {items.length > 0 && (
          <label className="is-wide"><span>Lập từ dịch vụ</span>
            <select value={v.itemId} onChange={e => fromItem(e.target.value)}>
              <option value="">Không gắn dịch vụ</option>
              {items.map(i => <option key={i.id} value={i.id}>{i.name}{i.plan ? ` — ${i.plan}` : ''}{i.price ? ` · ${formatVnd(i.price)}` : ''}</option>)}
            </select>
            {v.itemId && <small>Dịch vụ này sẽ thôi tự sinh hoá đơn; mỗi lần thu sau lập hoá đơn mới.</small>}
          </label>
        )}
        <label className="is-wide"><span>Nội dung thu *</span><input value={v.title} maxLength={160} placeholder="Thiết kế website, gia hạn hosting, đặt cọc đợt 1…" onChange={e => set({ title: e.target.value })} autoFocus /></label>
        <label><span>Kỳ / ghi chú ngắn</span><input value={v.plan} maxLength={120} placeholder="1 năm, Đợt 1 – 50%…" onChange={e => set({ plan: e.target.value })} /></label>
        <label><span>Ngày lập</span><input type="date" value={v.date} onChange={e => set({ date: e.target.value })} /></label>
        <label><span>Số tiền *</span><span className="cb-money"><input inputMode="numeric" value={group(v.amount)} placeholder="0" onChange={e => { const amount = digits(e.target.value); set({ amount, paid: Math.min(v.paid, amount) }); }} /><em>đ</em></span></label>
        <label><span>Đã thu</span><span className="cb-money"><input inputMode="numeric" value={group(v.paid)} placeholder="0" onChange={e => set({ paid: Math.min(digits(e.target.value), v.amount) })} /><em>đ</em></span>
          <span className="cb-quick"><button type="button" onClick={() => set({ paid: v.amount })}>Thu đủ</button><button type="button" onClick={() => set({ paid: 0 })}>Chưa thu</button></span>
        </label>
        <label className="is-wide"><span>Ghi chú</span><textarea rows={2} value={v.note} maxLength={500} placeholder="Chuyển khoản ngày…, số tài khoản…" onChange={e => set({ note: e.target.value })} /></label>
        {v.amount > 0 && <p className="cb-form__sum is-wide">{owe > 0 ? <>Còn nợ <b>{formatVnd(owe)}</b></> : <>Đã thu đủ <b>{formatVnd(v.amount)}</b></>} · {readVnd(v.amount)}</p>}
        {err && <p className="crm-form-err is-wide" role="alert">{err}</p>}
      </div>
    </Modal>
  );
}

export function InvoicesBoard({ customer: cur, canWrite, busy, onSave: save }: { customer: CrmCustomer; canWrite: boolean; busy: boolean; onSave: SaveFn }) {
  const bill = useMemo(() => billing(cur), [cur]);
  const [filter, setFilter] = useState<Filter>('all');
  const list = bill.bills.filter(b => (filter === 'owe' ? b.owed > 0 : filter === 'paid' ? b.owed === 0 : true));
  const ratio = bill.total ? Math.round((bill.paid / bill.total) * 100) : 0;

  const [form, setForm] = useState<CrmInvoice | null>(null);
  const manual = (id: string) => (cur.invoices || []).find(v => v.id === id);

  function setPaid(b: CrmBill, paid: boolean) {
    const base = input(cur);
    const next = b.kind === 'item'
      ? { ...base, items: base.items.map(i => (i.id === b.id ? { ...i, owed: paid ? 0 : i.price } : i)) }
      : b.kind === 'invoice'
        ? { ...base, invoices: base.invoices.map(v => (v.id === b.id ? { ...v, paid: paid ? v.amount : 0 } : v)) }
        : { ...base, contracts: base.contracts.map(k => (k.id === b.id ? { ...k, paid: paid ? k.value : 0 } : k)) };
    return save(next, paid ? `${b.code}: đã ghi nhận thu đủ ${formatVnd(b.amount)}.` : `${b.code}: chuyển về chưa thu.`);
  }

  async function remove(b: CrmBill) {
    if (!(await ask(`Xoá hoá đơn ${b.code}?`, { body: `${b.title} · ${formatVnd(b.amount)}. Không khôi phục được.`, confirmLabel: 'Xoá hoá đơn' }))) return;
    const base = input(cur);
    await save({ ...base, invoices: base.invoices.filter(v => v.id !== b.id) }, `Đã xoá hoá đơn ${b.code}.`);
  }
  async function submit(v: CrmInvoice) {
    const base = input(cur);
    const exists = base.invoices.some(x => x.id === v.id);
    const r = await save({ ...base, invoices: exists ? base.invoices.map(x => (x.id === v.id ? v : x)) : [...base.invoices, v] }, exists ? `Đã lưu hoá đơn ${v.title}.` : `Đã tạo hoá đơn ${v.title} · ${formatVnd(v.amount)}.`);
    if (r === true) setForm(null);
    return r;
  }

  return (
    <section className="cb" aria-label="Hoá đơn">
      {form && <InvoiceForm value={form} items={cur.items} isNew={!manual(form.id)} onClose={() => setForm(null)} onSave={submit} />}
      <header className="cb-head">
        <div className="cb-head__title">
          <span className="cb-head__icon is-money" aria-hidden="true"><Receipt size={20} /></span>
          <div><h3>Hoá đơn</h3><p>Bấm “Tạo hoá đơn” cho mỗi lần thu (gia hạn, đặt cọc, phát sinh…). Dịch vụ có ghi giá mà chưa lập hoá đơn thì tự hiện là hoá đơn kỳ hiện tại.</p></div>
        </div>
        {canWrite && <Button variant="primary" onClick={() => setForm(blankInvoice())} disabled={busy}><Plus size={15} /> Tạo hoá đơn</Button>}
      </header>
      <div className="cb-tiles">
        <div className="cb-tile is-total"><span className="cb-tile__ic" aria-hidden="true"><Wallet size={18} /></span><small>Tổng phải thu</small><b>{money(bill.total)}</b><em>{bill.bills.length} hoá đơn</em></div>
        <div className="cb-tile is-paid">
          <span className="cb-tile__ic" aria-hidden="true"><CheckCircle2 size={18} /></span><small>Đã thanh toán</small><b>{money(bill.paid)}</b>
          <em><span className="cb-meter" role="img" aria-label={`Đã thu ${ratio}%`}><i style={{ width: `${ratio}%` }} /></span>{ratio}%</em>
        </div>
        <div className={`cb-tile is-owe${bill.owed > 0 ? ' is-hot' : ''}`}><span className="cb-tile__ic" aria-hidden="true"><AlertCircle size={18} /></span><small>Còn nợ</small><b>{money(bill.owed)}</b><em>{bill.bills.filter(b => b.owed > 0).length} hoá đơn chưa thu đủ</em></div>
      </div>
      {bill.bills.length > 0 && (
        <div className="cb-chips" role="group" aria-label="Lọc hoá đơn">
          {([['all', 'Tất cả'], ['owe', 'Còn nợ'], ['paid', 'Đã thu đủ']] as [Filter, string][]).map(([k, l]) => (
            <button key={k} type="button" className={filter === k ? 'is-on' : ''} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
          ))}
        </div>
      )}
      {!bill.bills.length ? (
        <div className="cb-empty cb-empty--cta">
          <Receipt size={26} aria-hidden="true" />
          <p><b>Chưa có hoá đơn nào</b><span>Lập hoá đơn cho lần thu đầu tiên, hoặc ghi giá vào dịch vụ của khách.</span></p>
          {canWrite && <Button variant="primary" onClick={() => setForm(blankInvoice())} disabled={busy}><Plus size={15} /> Tạo hoá đơn đầu tiên</Button>}
        </div>
      )
        : !list.length ? <p className="cb-empty">Không có hoá đơn nào ở mục này.</p> : (
          <ul className="cb-bills">
            {list.map(b => (
              <li key={b.id} className={`cb-bill${b.owed > 0 ? ' is-owe' : ' is-paid'}`}>
                <span className="cb-bill__ic" aria-hidden="true">{b.owed > 0 ? <CalendarClock size={18} /> : <CheckCircle2 size={18} />}</span>
                <div className="cb-bill__main">
                  <p><span className={`cb-pill ${b.kind === 'contract' ? 'is-src' : 'is-pack'}`}>{b.kind === 'item' ? 'Gói dịch vụ' : b.kind === 'invoice' ? 'Hoá đơn' : 'Hợp đồng'}</span><b>{b.title}</b><span className="cb-bill__term">{b.period}</span></p>
                  <small><code>{b.code}</code> · {vnDate(b.date) || 'chưa ghi ngày'}{b.plan && ` · ${b.plan}`}</small>
                </div>
                <div className="cb-bill__amt">
                  <b>{money(b.amount)}</b>
                  <small>{b.owed > 0 ? (b.paid > 0 ? `Đã thu ${formatVnd(b.paid)} · còn ${formatVnd(b.owed)}` : 'Chưa thanh toán') : 'Đã thanh toán'}</small>
                </div>
                <div className="cb-bill__acts">
                  {canWrite && (b.owed > 0
                    ? <Button size="sm" variant="primary" onClick={() => setPaid(b, true)} disabled={busy}><CheckCircle2 size={15} /> Đã thu</Button>
                    : <Button size="sm" variant="ghost" onClick={() => setPaid(b, false)} disabled={busy} title="Chuyển hoá đơn về chưa thu">Hoàn tác</Button>)}
                  <Button size="sm" onClick={() => printHtml(invoiceHtml(cur, b))}><Printer size={15} /> In</Button>
                  {canWrite && b.kind === 'invoice' && manual(b.id) && <>
                    <button type="button" className="cb-icon" onClick={() => setForm(manual(b.id)!)} disabled={busy} aria-label={`Sửa ${b.code}`} title="Sửa"><Pencil size={15} /></button>
                    <button type="button" className="cb-icon is-del" onClick={() => remove(b)} disabled={busy} aria-label={`Xoá ${b.code}`} title="Xoá"><Trash2 size={15} /></button>
                  </>}
                </div>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
