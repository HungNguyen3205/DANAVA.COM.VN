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

export const QUOTE_STATUS = {
  none: { label: 'Chưa báo giá', tone: 'neutral' },
  sent: { label: 'Đã gửi báo giá', tone: 'info' },
  approved: { label: 'Khách đã duyệt', tone: 'success' },
  rejected: { label: 'Khách từ chối', tone: 'danger' }
} as const;
export type QuoteStatus = keyof typeof QUOTE_STATUS;

export const CONTRACT_STATUS = {
  none: { label: 'Chưa có hợp đồng', tone: 'neutral' },
  drafting: { label: 'Đang soạn', tone: 'warning' },
  sent: { label: 'Đã gửi khách', tone: 'info' },
  signed: { label: 'Đã ký', tone: 'success' }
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

export const emptyQuote = (): LadiQuote => ({ status: 'none', amount: 0, date: '', link: '', files: [] });
export const emptyContract = (): LadiContract => ({ status: 'none', number: '', value: 0, date: '', link: '', files: [] });

export type LadiSite = {
  id: string;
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
  createdAt: number;
  updatedAt: number;
  updatedBy: string;
};

/** Phần người dùng nhập (máy chủ tự gán id, thời gian, người sửa). */
export type LadiInput = Pick<LadiSite, 'name' | 'url' | 'password' | 'client' | 'owner' | 'status' | 'expires' | 'note' | 'quote' | 'contract'>;

export const LADI_MAX = 2000;
const LIMITS = { name: 120, url: 300, password: 60, client: 120, owner: 80, note: 1000 } as const;

export const emptyLadi = (): LadiInput => ({ name: '', url: '', password: '', client: '', owner: '', status: 'live', expires: '', note: '', quote: emptyQuote(), contract: emptyContract() });

/** Dòng cũ (trước khi có báo giá / hợp đồng) → đủ trường. */
export const withDocs = <T extends Partial<LadiInput>>(x: T) => ({ ...x, quote: { ...emptyQuote(), ...x.quote }, contract: { ...emptyContract(), ...x.contract } });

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

function cleanDoc<T extends 'quote' | 'contract'>(kind: T, v: unknown): (T extends 'quote' ? LadiQuote : LadiContract) | string {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  const files = cleanFiles(o.files);
  if (typeof files === 'string') return files;
  const linkRaw = typeof o.link === 'string' ? o.link.trim() : '';
  const link = linkRaw ? normalizeUrl(linkRaw) : '';
  if (linkRaw && !link) return `Link ${kind === 'quote' ? 'báo giá' : 'hợp đồng'} chưa đúng.`;
  if (link.length > 500) return 'Link quá dài.';
  const date = typeof o.date === 'string' && DATE.test(o.date) ? o.date : '';
  if (kind === 'quote') {
    const status = typeof o.status === 'string' && o.status in QUOTE_STATUS ? (o.status as QuoteStatus) : 'none';
    return { status, amount: money(o.amount), date, link, files } as never;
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
    note: str('note'), quote: emptyQuote(), contract: emptyContract()
  };
  const quote = cleanDoc('quote', o.quote), contract = cleanDoc('contract', o.contract);
  if (typeof quote === 'string') return quote;
  if (typeof contract === 'string') return contract;
  out.quote = quote; out.contract = contract;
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
export function daysLeft(expires: string, now = Date.now()): number | null {
  if (!expires) return null;
  const end = Date.parse(expires + 'T23:59:59+07:00');
  return Number.isNaN(end) ? null : Math.ceil((end - now) / 86400_000);
}
