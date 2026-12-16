/**
 * Mã hoá bí mật lưu trong database (mật khẩu ứng dụng Gmail của hộp thư gửi). Chỉ máy chủ dùng.
 * AES-256-GCM, khoá lấy từ biến môi trường DANAVA_MAIL_KEY (nên đặt) — không có thì suy từ DANAVA_ADMIN_PASSWORD_HASH.
 * Mỗi giá trị ghi kèm dấu vân tay của khoá: đổi khoá → nhận ra ngay và báo nhập lại, không giải mã ra rác.
 */
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

function key(): Buffer | null {
  const own = (process.env.DANAVA_MAIL_KEY || '').trim();
  const admin = (process.env.DANAVA_ADMIN_PASSWORD_HASH || '').trim();
  const seed = own.length >= 16 ? 'mail:' + own : admin ? 'admin:' + admin : '';
  return seed ? createHash('sha256').update('danava-secret-box\n' + seed).digest() : null;
}
const fingerprint = (k: Buffer) => createHash('sha256').update(k).digest('hex').slice(0, 8);

export const secretBoxReady = () => key() !== null;

export function seal(plain: string): string | null {
  const k = key();
  if (!k) return null;
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', k, iv);
  const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return ['v1', fingerprint(k), iv.toString('base64'), c.getAuthTag().toString('base64'), body.toString('base64')].join(':');
}

/** Giải mã; null nếu thiếu khoá, khoá đã đổi hoặc dữ liệu hỏng. */
export function open(sealed: string): string | null {
  const k = key();
  const [v, fp, iv, tag, body] = sealed.split(':');
  if (!k || v !== 'v1' || fp !== fingerprint(k) || !iv || !tag || !body) return null;
  try {
    const d = createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    return Buffer.concat([d.update(Buffer.from(body, 'base64')), d.final()]).toString('utf8');
  } catch { return null; }
}
