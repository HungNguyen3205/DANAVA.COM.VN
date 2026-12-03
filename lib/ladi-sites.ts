/**
 * Sổ quản lý landing page LadiPage (Quản trị → Tài nguyên → Landing LadiPage).
 * Dữ liệu NỘI BỘ: link + mật khẩu xem trước của từng landing (danava….ladi.site) — lưu ở bảng ladi_sites
 * (lib/ladi-sites-db.ts), không nằm trong nội dung website công khai. File này dùng chung cho API và giao diện.
 */

export const LADI_STATUS = {
  live: { label: 'Đang chạy', tone: 'success' },
  draft: { label: 'Đang làm', tone: 'warning' },
  paused: { label: 'Tạm dừng', tone: 'neutral' },
  ended: { label: 'Đã kết thúc', tone: 'danger' }
} as const;
export type LadiStatus = keyof typeof LADI_STATUS;

/** Hai loại: landing do hệ thống tự sinh (đủ thông tin sẵn) và web làm bán cho khách (tên miền, thời gian, báo giá, HĐ, hoá đơn). */
export const LADI_KIND = {
  auto: { label: 'Landing tự sinh', short: 'Tự sinh' },
  client: { label: 'Web làm cho khách', short: 'Làm cho khách' }
} as const;
export type LadiKind = keyof typeof LADI_KIND;

export const INVOICE_STATUS = {
  none: { label: 'Chưa xuất hoá đơn', short: 'Chưa xuất', tone: 'neutral' },
  unpaid: { label: 'Chưa thanh toán', short: 'Chưa trả', tone: 'danger' },
  partial: { label: 'Đã thu một phần', short: 'Thu 1 phần', tone: 'warning' },
  paid: { label: 'Đã thanh toán đủ', short: 'Đã thu đủ', tone: 'success' }
} as const;
export type InvoiceStatus = keyof typeof INVOICE_STATUS;

export const QUOTE_STATUS = {
  none: { label: 'Chưa báo giá', short: 'Chưa có', tone: 'neutral' },
  sent: { label: 'Đã gửi báo giá', short: 'Đã gửi', tone: 'info' },
  approved: { label: 'Khách đã duyệt', short: 'Đã duyệt', tone: 'success' },
  rejected: { label: 'Khách từ chối', short: 'Từ chối', tone: 'danger' }
} as const;
export type QuoteStatus = keyof typeof QUOTE_STATUS;

export const CONTRACT_STATUS = {
  none: { label: 'Chưa có hợp đồng', short: 'Chưa có', tone: 'neutral' },
  drafting: { label: 'Đang soạn', short: 'Đang soạn', tone: 'warning' },
  sent: { label: 'Đã gửi khách', short: 'Đã gửi', tone: 'info' },
  signed: { label: 'Đã ký', short: 'Đã ký', tone: 'success' }
} as const;
export type ContractStatus = keyof typeof CONTRACT_STATUS;

/** File đính kèm (báo giá / hợp đồng) cất riêng tư ở DANAVA_DATA_DIR/ladi-files, mở qua API admin. */
export type LadiFile = { id: string; name: string; size: number; at: number };
export const LADI_FILE_ID = /^[a-f0-9]{32}\.(pdf|docx?|xlsx?|pptx?|png|jpe?g|webp|zip)$/;
export const LADI_FILE_ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.zip';
export const LADI_FILE_MAX = 15 * 1024 * 1024;
export const LADI_FILES_PER_DOC = 8;

export type LadiQuote = { status: QuoteStatus; /** VNĐ */ amount: number; /** Ngày gửi YYYY-MM-DD */ date: string; /** Link ngoài (Google Drive…) */ link: string; files: LadiFile[] };
export type LadiContract = { status: ContractStatus; number: string; /** VNĐ */ value: number; /** Ngày ký YYYY-MM-DD */ date: string; link: string; files: LadiFile[] };

export type LadiInvoice = { status: InvoiceStatus; number: string; /** VNĐ */ amount: number; /** Đã thu (VNĐ) */ paid: number; /** Ngày xuất YYYY-MM-DD */ date: string; link: string; files: LadiFile[] };
/** Tên miền & hosting của web làm cho khách */
export type LadiDomain = { name: string; provider: string; expires: string; hostingExpires: string; /** Phí gia hạn tên miền / năm (VNĐ, thu khách) */ domainFee: number; /** Phí hosting / năm */ hostingFee: number };
/** Thời gian làm web: bắt đầu, hạn bàn giao, ngày bàn giao thực tế */
export type LadiTimeline = { start: string; deadline: string; delivered: string };

export const emptyInvoice = (): LadiInvoice => ({ status: 'none', number: '', amount: 0, paid: 0, date: '', link: '', files: [] });
export const emptyDomain = (): LadiDomain => ({ name: '', provider: '', expires: '', hostingExpires: '', domainFee: 0, hostingFee: 0 });
export const emptyTimeline = (): LadiTimeline => ({ start: '', deadline: '', delivered: '' });
export const emptyQuote = (): LadiQuote => ({ status: 'none', amount: 0, date: '', link: '', files: [] });
export const emptyContract = (): LadiContract => ({ status: 'none', number: '', value: 0, date: '', link: '', files: [] });

export type LadiSite = {
  id: string;
  kind: LadiKind;
  name: string;
  url: string;
  password: string;
  /** Khách hàng / dự án */
  client: string;
  /** Người phụ trách */
  owner: string;
  status: LadiStatus;
  /** Hạn gói / hạn chạy quảng cáo (YYYY-MM-DD), trống = không có hạn */
  expires: string;
  note: string;
  quote: LadiQuote;
  contract: LadiContract;
  invoice: LadiInvoice;
  domain: LadiDomain;
  timeline: LadiTimeline;
  /** Mã nguồn (https://github.com/chủ/repo), trống nếu không có */
  repo: string;
  createdAt: number;
  updatedAt: number;
  updatedBy: string;
};

/** Phần người dùng nhập (máy chủ tự gán id, thời gian, người sửa). */
export type LadiInput = Pick<LadiSite, 'name' | 'url' | 'password' | 'client' | 'owner' | 'status' | 'expires' | 'note' | 'kind' | 'quote' | 'contract' | 'invoice' | 'domain' | 'timeline' | 'repo'>;

export const LADI_MAX = 2000;
const LIMITS = { name: 120, url: 300, password: 60, client: 120, owner: 80, note: 1000 } as const;

export const emptyLadi = (): LadiInput => ({ name: '', url: '', password: '', client: '', owner: '', status: 'live', expires: '', note: '', kind: 'auto',
  quote: emptyQuote(), contract: emptyContract(), invoice: emptyInvoice(), domain: emptyDomain(), timeline: emptyTimeline(), repo: '' });

/** Dòng cũ (trước khi có báo giá / hợp đồng) → đủ trường. */
export const withDocs = <T extends Partial<LadiInput>>(x: T) => ({
  ...x, kind: x.kind === 'client' ? 'client' as const : 'auto' as const,
  quote: { ...emptyQuote(), ...x.quote }, contract: { ...emptyContract(), ...x.contract }, invoice: { ...emptyInvoice(), ...x.invoice },
  domain: { ...emptyDomain(), ...x.domain }, timeline: { ...emptyTimeline(), ...x.timeline }, repo: typeof x.repo === 'string' ? x.repo : ''
});

/** Link GitHub → https://github.com/chủ/repo (bỏ .git, /tree/…), '' nếu không phải repo GitHub. Nhận cả "github.com/a/b" và "a/b" không. */
export function cleanRepo(v: string): string {
  const m = /^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]{1,39})\/([A-Za-z0-9._-]{1,100}?)(?:\.git)?(?:[/?#].*)?$/i.exec(v.trim());
  return m ? `https://github.com/${m[1]}/${m[2]}` : '';
}

/** Tên miền: bỏ http(s)://, đường dẫn, viết thường. */
export const cleanDomain = (v: string) => v.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/[/?#].*$/, '').slice(0, 120);

export const formatVnd = (n: number) => n > 0 ? n.toLocaleString('vi-VN') + ' đ' : '';
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const money = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e13 ? Math.round(v) : 0);

function cleanFiles(v: unknown): LadiFile[] | string {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > LADI_FILES_PER_DOC) return `Tối đa ${LADI_FILES_PER_DOC} file mỗi mục.`;
  const out: LadiFile[] = [];
  for (const f of v) {
    const o = (f || {}) as Record<string, unknown>;
    if (typeof o.id !== 'string' || !LADI_FILE_ID.test(o.id) || typeof o.name !== 'string' || !o.name.trim() || o.name.length > 160) return 'File đính kèm không hợp lệ.';
    out.push({ id: o.id, name: o.name.trim().normalize('NFC'), size: money(o.size), at: money(o.at) });
  }
  return out;
}

function cleanDoc<T extends 'quote' | 'contract' | 'invoice'>(kind: T, v: unknown): (T extends 'quote' ? LadiQuote : T extends 'contract' ? LadiContract : LadiInvoice) | string {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const files = cleanFiles(o.files);
  if (typeof files === 'string') return files;
  const linkRaw = typeof o.link === 'string' ? o.link.trim() : '';
  const link = linkRaw ? normalizeUrl(linkRaw) : '';
  if (linkRaw && !link) return `Link ${kind === 'quote' ? 'báo giá' : kind === 'contract' ? 'hợp đồng' : 'hoá đơn'} chưa đúng.`;
  if (link.length > 500) return 'Link quá dài.';
  const date = typeof o.date === 'string' && DATE.test(o.date) ? o.date : '';
  if (kind === 'quote') {
    const status = typeof o.status === 'string' && o.status in QUOTE_STATUS ? (o.status as QuoteStatus) : 'none';
    return { status, amount: money(o.amount), date, link, files } as never;
  }
  if (kind === 'invoice') {
    const status = typeof o.status === 'string' && o.status in INVOICE_STATUS ? (o.status as InvoiceStatus) : 'none';
    const number = typeof o.number === 'string' ? o.number.trim().slice(0, 60) : '';
    const amount = money(o.amount);
    return { status, number, amount, paid: Math.min(money(o.paid), amount || money(o.paid)), date, link, files } as never;
  }
  const status = typeof o.status === 'string' && o.status in CONTRACT_STATUS ? (o.status as ContractStatus) : 'none';
  const number = typeof o.number === 'string' ? o.number.trim().slice(0, 60) : '';
  return { status, number, value: money(o.value), date, link, files } as never;
}

/** Chuẩn hóa link: thêm https:// nếu thiếu. Trả '' nếu không phải link http(s) hợp lệ. */
export function normalizeUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
    if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) return '';
    return u.href;
  } catch { return ''; }
}

/** Tên gợi ý từ link: danava23fc1e49e4.ladi.site → danava23fc1e49e4 */
export function nameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    const path = u.pathname.replace(/\/+$/, '').split('/').filter(Boolean).pop();
    return path || (host.endsWith('.ladi.site') || host.endsWith('.ladipage.me') ? host.split('.')[0] : host);
  } catch { return ''; }
}

/** Kiểm tra + làm sạch dữ liệu gửi lên. Trả chuỗi lỗi (tiếng Việt) hoặc dữ liệu sạch. */
export function cleanLadi(v: unknown): LadiInput | string {
  if (!v || typeof v !== 'object') return 'Thiếu thông tin landing.';
  const o = v as Record<string, unknown>;
  const str = (k: keyof typeof LIMITS) => (typeof o[k] === 'string' ? (o[k] as string).trim().normalize('NFC') : '');
  const out: LadiInput = {
    name: str('name'), url: normalizeUrl(str('url')), password: str('password'), client: str('client'), owner: str('owner'),
    status: typeof o.status === 'string' && o.status in LADI_STATUS ? (o.status as LadiStatus) : 'live',
    expires: typeof o.expires === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.expires) ? o.expires : '',
    note: str('note'), kind: 'auto', quote: emptyQuote(), contract: emptyContract(), invoice: emptyInvoice(), domain: emptyDomain(), timeline: emptyTimeline(),
    repo: typeof o.repo === 'string' ? cleanRepo(o.repo) : ''
  };
  const quote = cleanDoc('quote', o.quote), contract = cleanDoc('contract', o.contract), invoice = cleanDoc('invoice', o.invoice);
  if (typeof quote === 'string') return quote;
  if (typeof contract === 'string') return contract;
  if (typeof invoice === 'string') return invoice;
  out.quote = quote; out.contract = contract; out.invoice = invoice;
  out.kind = o.kind === 'client' ? 'client' : 'auto';
  const d = (o.domain && typeof o.domain === 'object' ? o.domain : {}) as Record<string, unknown>;
  const t = (o.timeline && typeof o.timeline === 'object' ? o.timeline : {}) as Record<string, unknown>;
  const day = (v: unknown) => (typeof v === 'string' && DATE.test(v) ? v : '');
  out.domain = { name: typeof d.name === 'string' ? cleanDomain(d.name) : '', provider: typeof d.provider === 'string' ? d.provider.trim().slice(0, 80) : '', expires: day(d.expires), hostingExpires: day(d.hostingExpires), domainFee: money(d.domainFee), hostingFee: money(d.hostingFee) };
  // Web làm cho khách bàn giao cho khách dùng: không có mật khẩu xem
  if (out.kind === 'client') out.password = '';
  out.timeline = { start: day(t.start), deadline: day(t.deadline), delivered: day(t.delivered) };
  if (!out.url) return 'Link landing chưa đúng (ví dụ https://tenlanding.ladi.site/).';
  if (!out.name) out.name = nameFromUrl(out.url) || 'Landing chưa đặt tên';
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if ((out[k] as string).length > LIMITS[k]) return `Trường "${k}" quá dài (tối đa ${LIMITS[k]} ký tự).`;
  }
  if (/[\u0000-\u001f]/.test(out.password)) return 'Mật khẩu có ký tự không hợp lệ.';
  return out;
}

/**
 * Đọc nhanh đoạn chat dán vào (Zalo / Messenger…): lấy các link và các mã mật khẩu theo thứ tự xuất hiện,
 * bỏ trùng, rồi ghép cặp link thứ n ↔ mật khẩu thứ n. Người dùng xem lại và sửa trước khi lưu.
 */
export function parsePasted(text: string): { url: string; password: string; name: string }[] {
  const urls: string[] = [], codes: string[] = [];
  const urlRe = /\b(?:https?:\/\/)?(?:[a-z0-9-]+\.)+(?:ladi\.site|ladipage\.me|ladipage\.com|[a-z]{2,})(?:\/[^\s<>"']*)?/gi;
  for (const line of text.split(/\r?\n/)) {
    const found = line.match(urlRe) || [];
    let rest = line;
    for (const f of found) {
      const u = normalizeUrl(f);
      if (u && !urls.includes(u)) urls.push(u);
      rest = rest.replace(f, ' ');
    }
    // Mã mật khẩu: một dòng/đoạn 4–20 ký tự chữ số (hoặc chữ+số), có thể kèm "mk:", "pass:", "mật khẩu:"
    for (const m of rest.matchAll(/(?:m[kậ]t?\s*kh[aẩ]u|mk|pass(?:word)?|pw)?\s*[:=]?\s*\b([A-Za-z0-9@#$%._-]{4,20})\b/gi)) {
      const code = m[1];
      if (/\d/.test(code) && !codes.includes(code) && !/^\d{1,2}[:h]\d{2}$/.test(code)) codes.push(code);
    }
  }
  return urls.map((url, i) => ({ url, password: codes[i] || '', name: nameFromUrl(url) }));
}

/** Văn bản gửi khách / đồng nghiệp: link + mật khẩu. */
export const shareText = (x: Pick<LadiSite, 'name' | 'url' | 'password'>) =>
  `${x.name}\nLink: ${x.url}${x.password ? `\nMật khẩu: ${x.password}` : ''}`;

/** Số ngày còn lại tới hạn (âm = đã quá hạn), null nếu không đặt hạn. */
/** Cộng 1 năm vào ngày hết hạn (trống → tính từ hôm nay). */
export function plusYear(date: string, now = Date.now()): string {
  const base = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
  const [y, m, d] = base.split('-').map(Number);
  const next = new Date(Date.UTC(y + 1, m - 1, d));
  if (next.getUTCMonth() !== m - 1) next.setUTCDate(0); // 29/02 → 28/02
  return next.toISOString().slice(0, 10);
}

export function daysLeft(expires: string, now = Date.now()): number | null {
  if (!expires) return null;
  const end = Date.parse(expires + 'T23:59:59+07:00');
  return Number.isNaN(end) ? null : Math.ceil((end - now) / 86400_000);
}
