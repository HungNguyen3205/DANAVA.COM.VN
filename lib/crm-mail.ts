/**
 * Gửi email qua SMTP (Gmail hoặc hộp thư tên miền cPanel — không tốn thêm phí). Chỉ máy chủ dùng.
 * Hộp thư cPanel mặc định đặt bằng biến môi trường (cPanel → Setup Node.js App):
 *   DANAVA_SMTP_HOST, DANAVA_SMTP_PORT (465 = SSL, 587 = STARTTLS; mặc định 465), DANAVA_SMTP_USER, DANAVA_SMTP_PASS
 *   DANAVA_SMTP_FROM     tùy chọn, ví dụ: DANAVA Solutions <cskh@danava.com.vn>
 *   DANAVA_SMTP_REPLY_TO tùy chọn, địa chỉ nhận khi khách bấm Trả lời
 *   DANAVA_REMIND_BCC    tùy chọn, gửi kèm bản sao ẩn cho nhân viên theo dõi
 * Nhiều hộp thư Gmail (mỗi đơn vị một hộp thư) lưu trong database: lib/crm-mailbox-db.ts. Không bao giờ trả mật khẩu ra ngoài.
 */
import nodemailer, { type Transporter } from 'nodemailer';

const env = (k: string) => (process.env[k] || '').trim();
const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export type SmtpConfig = { key: string; host: string; port: number; user: string; pass: string; fromName: string; fromAddress: string; replyTo: string };

/** Hộp thư cPanel từ biến môi trường, null nếu chưa cài. */
export function envSmtp(): SmtpConfig | null {
  const host = env('DANAVA_SMTP_HOST'), user = env('DANAVA_SMTP_USER'), pass = env('DANAVA_SMTP_PASS');
  if (!host || !user || !pass) return null;
  const from = env('DANAVA_SMTP_FROM');
  const m = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  return {
    key: `env:${host}:${user}`, host, port: Number(env('DANAVA_SMTP_PORT') || 465), user, pass,
    fromName: m ? m[1].replace(/^"|"$/g, '') : 'DANAVA Solutions', fromAddress: m ? m[2] : from || user, replyTo: env('DANAVA_SMTP_REPLY_TO')
  };
}

export function mailSettings() {
  const s = envSmtp();
  return { ready: !!s, from: s ? `${s.fromName} <${s.fromAddress}>` : '', replyTo: s?.replyTo || '', bcc: env('DANAVA_REMIND_BCC') };
}

const cache = new Map<string, Transporter>();
function transport(c: SmtpConfig): Transporter {
  let t = cache.get(c.key);
  if (!t) {
    if (cache.size > 60) cache.clear();
    t = nodemailer.createTransport({
      host: c.host, port: c.port, secure: c.port === 465, auth: { user: c.user, pass: c.pass },
      connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000
    });
    cache.set(c.key, t);
  }
  return t;
}

/** Gửi một email bằng hộp thư `smtp`. Trả '' nếu thành công, hoặc câu báo lỗi tiếng Việt (không lộ mật khẩu). */
export async function sendWith(smtp: SmtpConfig, m: { to: string; subject: string; text: string; html: string }, opts: { bcc?: boolean } = {}): Promise<string> {
  if (!ADDRESS.test(m.to)) return 'Email người nhận chưa đúng.';
  const bcc = env('DANAVA_REMIND_BCC');
  try {
    await transport(smtp).sendMail({
      from: { name: smtp.fromName, address: smtp.fromAddress }, to: m.to, subject: m.subject, text: m.text, html: m.html,
      ...(smtp.replyTo ? { replyTo: smtp.replyTo } : {}), ...(opts.bcc && bcc ? { bcc } : {})
    });
    return '';
  } catch (e) {
    const err = e as { code?: string; responseCode?: number };
    console.error('[mail] send failed', err.code || '', err.responseCode || '');
    cache.delete(smtp.key);
    if (err.code === 'EAUTH') return smtp.host === 'smtp.gmail.com'
      ? 'Gmail từ chối đăng nhập: cần bật Xác minh 2 bước và dùng Mật khẩu ứng dụng (16 chữ cái), không dùng mật khẩu Gmail.'
      : 'Hộp thư gửi từ chối đăng nhập: kiểm tra tên đăng nhập / mật khẩu.';
    if (err.code === 'ECONNECTION' || err.code === 'ETIMEDOUT' || err.code === 'ESOCKET' || err.code === 'EDNS') return `Không kết nối được máy chủ email ${smtp.host}:${smtp.port} (hosting có thể chặn cổng này).`;
    if (err.responseCode && err.responseCode >= 500) return `Máy chủ email từ chối gửi (mã ${err.responseCode}).`;
    return 'Không gửi được email, thử lại sau.';
  }
}

/** Gửi bằng hộp thư cPanel mặc định. */
export async function sendMail(m: { to: string; subject: string; text: string; html: string }, opts: { bcc?: boolean } = {}): Promise<string> {
  const s = envSmtp();
  if (!s) return 'Chưa cài hộp thư gửi email (DANAVA_SMTP_HOST, DANAVA_SMTP_USER, DANAVA_SMTP_PASS).';
  return sendWith(s, m, opts);
}
