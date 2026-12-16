/**
 * Lưu hộp thư gửi (bảng crm_mailboxes, migration 12). Chỉ máy chủ dùng. Mật khẩu ứng dụng được mã hoá (lib/secret-box.ts),
 * không bao giờ trả ra API. Chọn người gửi cho một khách: hộp thư khách chọn → hộp thư mặc định → hộp thư cPanel (biến DANAVA_SMTP_*).
 */
import { randomUUID } from 'node:crypto';
import { db } from './database.ts';
import { DEFAULT_BRAND } from './crm-remind.ts';
import { MAILBOX_ID, MAILBOX_MAX, brandOf, type MailBrand, type Mailbox, type MailboxInput } from './crm-mailbox.ts';
import { envSmtp, type SmtpConfig } from './crm-mail.ts';
import { open, seal } from './secret-box.ts';

export const MAILBOX_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS crm_mailboxes (id VARCHAR(40) PRIMARY KEY, json TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS crm_mailboxes (id TEXT PRIMARY KEY, json TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
};
let ready = false;
async function sql() {
  const s = await db();
  if (!ready) { await s.run(s.kind === 'mysql' ? MAILBOX_TABLE.mysql : MAILBOX_TABLE.sqlite); ready = true; }
  return s;
}

type Stored = MailboxInput & { pass: string };
type Row = { id: string; json: string; updated_at: number; updated_by: string | null };
const parse = (r: Row): (Stored & { id: string; updatedAt: number; updatedBy: string }) | null => {
  try { return { ...(JSON.parse(r.json) as Stored), id: r.id, updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' }; } catch { return null; }
};
const toPublic = (m: NonNullable<ReturnType<typeof parse>>): Mailbox => {
  const { pass, ...rest } = m;
  return { ...rest, ok: !!open(pass) };
};

async function rows() {
  return (await (await sql()).all<Row>('SELECT id, json, updated_at, updated_by FROM crm_mailboxes ORDER BY updated_at')).map(parse).filter((x): x is NonNullable<typeof x> => !!x);
}

export async function listMailboxes(): Promise<Mailbox[]> {
  return (await rows()).map(toPublic);
}

/** Thêm (id rỗng) hoặc sửa. pass '' khi sửa = giữ mật khẩu cũ. Trả mailbox hoặc câu báo lỗi. */
export async function saveMailbox(id: string, x: MailboxInput, pass: string, by: string): Promise<Mailbox | string> {
  const s = await sql();
  const all = await rows();
  const old = id ? all.find(m => m.id === id) : undefined;
  if (id && !old) return 'Không tìm thấy hộp thư.';
  if (!id && all.length >= MAILBOX_MAX) return `Tối đa ${MAILBOX_MAX} hộp thư.`;
  if (all.some(m => m.email === x.email && m.id !== id)) return 'Địa chỉ email này đã có trong danh sách hộp thư.';
  const sealed = pass ? seal(pass) : old?.pass;
  if (!sealed) return pass ? 'Máy chủ chưa có khoá mã hoá: thêm biến DANAVA_MAIL_KEY (≥ 16 ký tự) trong cPanel rồi RESTART.' : 'Nhập mật khẩu ứng dụng.';
  const newId = id || 'mb_' + randomUUID().replace(/-/g, '').slice(0, 16);
  const now = Date.now();
  await s.tx(async t => {
    if (x.isDefault) {
      for (const m of all.filter(m => m.isDefault && m.id !== newId)) {
        const { id: _i, updatedAt: _u, updatedBy: _b, ...data } = m;
        await t.run('UPDATE crm_mailboxes SET json=? WHERE id=?', [JSON.stringify({ ...data, isDefault: false }), m.id]);
      }
    }
    const json = JSON.stringify({ ...x, pass: sealed } satisfies Stored);
    if (old) await t.run('UPDATE crm_mailboxes SET json=?, updated_at=?, updated_by=? WHERE id=?', [json, now, by, newId]);
    else await t.run('INSERT INTO crm_mailboxes(id, json, updated_at, updated_by) VALUES(?, ?, ?, ?)', [newId, json, now, by]);
  });
  return { ...x, id: newId, ok: true, updatedAt: now, updatedBy: by };
}

export async function deleteMailbox(id: string): Promise<boolean> {
  const s = await sql();
  if (!MAILBOX_ID.test(id) || !(await s.get('SELECT id FROM crm_mailboxes WHERE id=?', [id]))) return false;
  await s.run('DELETE FROM crm_mailboxes WHERE id=?', [id]);
  return true;
}

export type Sender = { smtp: SmtpConfig; brand: MailBrand; label: string };

function senderOf(m: NonNullable<ReturnType<typeof parse>>): Sender | string {
  const pass = open(m.pass);
  if (!pass) return `Hộp thư ${m.name} cần nhập lại mật khẩu ứng dụng (khoá mã hoá trên máy chủ đã đổi).`;
  return {
    smtp: { key: `${m.id}:${m.updatedAt}`, host: m.host, port: m.port, user: m.email, pass, fromName: m.name, fromAddress: m.email, replyTo: m.replyTo },
    brand: brandOf(m), label: `${m.name} <${m.email}>`
  };
}

/**
 * Người gửi cho một khách: hộp thư khách chọn (mất / hỏng → báo lỗi, không tự đổi sang hộp thư khác để khỏi gửi nhầm tên đơn vị)
 * → hộp thư mặc định → hộp thư cPanel. Không có gì → câu báo lỗi.
 */
export async function senderFor(mailboxId: string): Promise<Sender | string> {
  const all = await rows();
  if (mailboxId) {
    const m = all.find(x => x.id === mailboxId);
    return m ? senderOf(m) : 'Hộp thư gửi của khách này đã bị xoá. Chọn lại hộp thư trong “Sửa thông tin”.';
  }
  const def = all.find(m => m.isDefault);
  if (def) return senderOf(def);
  const env = envSmtp();
  return env ? { smtp: env, brand: DEFAULT_BRAND, label: env.fromName ? `${env.fromName} <${env.fromAddress}>` : env.fromAddress } : 'Chưa có hộp thư gửi email. Thêm hộp thư Gmail trong ô Nhắc gia hạn → Hộp thư gửi.';
}

/** Có ít nhất một cách gửi email (để tự chạy nhắc gia hạn). */
export async function anySender(): Promise<boolean> {
  if (envSmtp()) return true;
  try { return (await rows()).length > 0; } catch { return false; }
}

export async function mailboxSender(id: string): Promise<Sender | string> {
  const m = (await rows()).find(x => x.id === id);
  return m ? senderOf(m) : 'Không tìm thấy hộp thư.';
}
