/**
 * Hộp thư gửi email nhắc gia hạn (nhiều Gmail, mỗi đơn vị một hộp thư). Dùng chung cho API và giao diện — không chứa mật khẩu.
 * Mỗi khách trong CRM chọn hộp thư gửi; email ký tên đơn vị, hotline và email liên hệ của hộp thư đó.
 */
export const MAILBOX_ID = /^mb_[a-z0-9]{8,24}$/;
export const MAILBOX_MAX = 50;
export const GMAIL_HOST = 'smtp.gmail.com';

export type Mailbox = {
  id: string;
  /** Tên đơn vị: hiện ở CRM, tên người gửi và chữ ký email (ví dụ: Nhà xe Phương Nam) */
  name: string;
  /** Địa chỉ Gmail (cũng là tên đăng nhập SMTP) */
  email: string;
  host: string;
  port: number;
  /** Hotline ghi trong email */
  phone: string;
  /** Email nhận khi khách bấm Trả lời ('' = chính hộp thư gửi) */
  replyTo: string;
  /** Hộp thư mặc định cho khách chưa chọn hộp thư */
  isDefault: boolean;
  /** Mật khẩu còn dùng được (false = khoá mã hoá đã đổi, cần nhập lại) */
  ok: boolean;
  updatedAt: number;
  updatedBy: string;
};
export type MailboxInput = Pick<Mailbox, 'name' | 'email' | 'host' | 'port' | 'phone' | 'replyTo' | 'isDefault'>;

/** Đơn vị ký tên trong email nhắc gia hạn. */
export type MailBrand = { name: string; phone: string; email: string; address: string };
export const brandOf = (m: Pick<Mailbox, 'name' | 'phone' | 'email' | 'replyTo'>): MailBrand => ({ name: m.name, phone: m.phone, email: m.replyTo || m.email, address: '' });

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;
const HOST = /^[a-z0-9.-]{3,120}$/i;
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f<>"]/g, '').trim().normalize('NFC').slice(0, max) : '');

export function cleanMailbox(v: unknown): MailboxInput | string {
  if (!v || typeof v !== 'object') return 'Thiếu thông tin hộp thư.';
  const o = v as Record<string, unknown>;
  const out: MailboxInput = {
    name: text(o.name, 80), email: text(o.email, 160).toLowerCase(), host: text(o.host, 120).toLowerCase() || GMAIL_HOST,
    port: Number(o.port) === 587 ? 587 : Number(o.port) === 465 || !o.port ? 465 : Number(o.port),
    phone: text(o.phone, 40), replyTo: text(o.replyTo, 160).toLowerCase(), isDefault: o.isDefault === true
  };
  if (!out.name) return 'Nhập tên đơn vị (hiện ở người gửi và chữ ký email).';
  if (!EMAIL.test(out.email)) return 'Địa chỉ Gmail chưa đúng.';
  if (out.replyTo && !EMAIL.test(out.replyTo)) return 'Email nhận trả lời chưa đúng.';
  if (!HOST.test(out.host)) return 'Máy chủ SMTP chưa đúng.';
  if (!Number.isInteger(out.port) || out.port < 1 || out.port > 65535) return 'Cổng SMTP chưa đúng.';
  if (out.phone && !/^[+()\d\s.-]{8,20}$/.test(out.phone)) return 'Hotline chưa đúng.';
  return out;
}

/** Mật khẩu ứng dụng Gmail: 16 chữ cái (Google hiển thị thành 4 nhóm có dấu cách). Máy chủ khác: giữ nguyên. */
export function cleanAppPassword(pass: unknown, host: string): string | { error: string } {
  if (typeof pass !== 'string') return { error: 'Nhập mật khẩu ứng dụng.' };
  if (host === GMAIL_HOST) {
    const p = pass.replace(/\s+/g, '');
    if (!/^[a-zA-Z]{16}$/.test(p)) return { error: 'Mật khẩu ứng dụng Gmail gồm 16 chữ cái (không phải mật khẩu đăng nhập Gmail).' };
    return p;
  }
  const p = pass.trim();
  return p && p.length <= 200 ? p : { error: 'Nhập mật khẩu hộp thư.' };
}
