/**
 * Gửi email qua hộp thư tên miền trên cPanel (SMTP có sẵn trong gói hosting, không tốn thêm phí). Chỉ máy chủ dùng.
 * Biến môi trường (cPanel → Setup Node.js App):
 *   DANAVA_SMTP_HOST, DANAVA_SMTP_PORT (465 = SSL, 587 = STARTTLS; mặc định 465), DANAVA_SMTP_USER, DANAVA_SMTP_PASS
 *   DANAVA_SMTP_FROM     tùy chọn, ví dụ: DANAVA Solutions <cskh@danava.com.vn> (mặc định dùng DANAVA_SMTP_USER)
 *   DANAVA_SMTP_REPLY_TO tùy chọn, địa chỉ nhận khi khách bấm Trả lời
 *   DANAVA_REMIND_BCC    tùy chọn, gửi kèm bản sao ẩn cho nhân viên theo dõi
 * Không bao giờ trả mật khẩu ra ngoài.
 */
import nodemailer, { type Transporter } from 'nodemailer';

const env = (k: string) => (process.env[k] || '').trim();
const ADDRESS = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function mailSettings() {
  const user = env('DANAVA_SMTP_USER');
  const from = env('DANAVA_SMTP_FROM') || (user ? `DANAVA Solutions <${user}>` : '');
  return {
    ready: !!(env('DANAVA_SMTP_HOST') && user && env('DANAVA_SMTP_PASS')),
    from, replyTo: env('DANAVA_SMTP_REPLY_TO'), bcc: env('DANAVA_REMIND_BCC')
  };
}

let cached: { key: string; t: Transporter } | null = null;
function transport(): Transporter {
  const host = env('DANAVA_SMTP_HOST'), port = Number(env('DANAVA_SMTP_PORT') || 465), user = env('DANAVA_SMTP_USER');
  const key = `${host}:${port}:${user}`;
  if (cached?.key === key) return cached.t;
  const t = nodemailer.createTransport({
    host, port, secure: port === 465, auth: { user, pass: env('DANAVA_SMTP_PASS') },
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000
  });
  cached = { key, t };
  return t;
}

/** Gửi một email. Trả '' nếu thành công, hoặc câu báo lỗi tiếng Việt (không lộ mật khẩu). */
export async function sendMail(m: { to: string; subject: string; text: string; html: string }, opts: { bcc?: boolean } = {}): Promise<string> {
  const s = mailSettings();
  if (!s.ready) return 'Chưa cài hộp thư gửi email (DANAVA_SMTP_HOST, DANAVA_SMTP_USER, DANAVA_SMTP_PASS).';
  if (!ADDRESS.test(m.to)) return 'Email người nhận chưa đúng.';
  try {
    await transport().sendMail({
      from: s.from, to: m.to, subject: m.subject, text: m.text, html: m.html,
      ...(s.replyTo ? { replyTo: s.replyTo } : {}), ...(opts.bcc && s.bcc ? { bcc: s.bcc } : {})
    });
    return '';
  } catch (e) {
    const err = e as { code?: string; responseCode?: number };
    console.error('[mail] send failed', err.code || '', err.responseCode || '');
    if (err.code === 'EAUTH') return 'Hộp thư gửi từ chối đăng nhập: kiểm tra DANAVA_SMTP_USER / DANAVA_SMTP_PASS.';
    if (err.code === 'ECONNECTION' || err.code === 'ETIMEDOUT' || err.code === 'ESOCKET' || err.code === 'EDNS') return 'Không kết nối được máy chủ email: kiểm tra DANAVA_SMTP_HOST / DANAVA_SMTP_PORT.';
    if (err.responseCode && err.responseCode >= 500) return `Máy chủ email từ chối gửi (mã ${err.responseCode}).`;
    return 'Không gửi được email, thử lại sau.';
  }
}
