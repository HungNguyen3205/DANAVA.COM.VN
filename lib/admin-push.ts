/**
 * Thông báo đẩy cho ứng dụng quản trị (/admin/ cài về điện thoại / máy tính): báo ngay khi có khách mới.
 *
 * - Chuẩn Web Push + VAPID, tự ký bằng node:crypto (không thêm thư viện). Khóa VAPID tự tạo lần đầu, lưu trong database,
 *   khóa riêng không bao giờ trả ra ngoài và không nằm trong mã nguồn.
 * - Tin đẩy KHÔNG mang nội dung: dịch vụ đẩy (Google, Apple, Mozilla…) không thấy tên hay số điện thoại khách.
 *   Máy nhận tin thì service worker (public/admin-sw.js) gọi /api/admin/push/latest/ bằng phiên đăng nhập để lấy nội dung.
 * - Chỉ gửi tới thiết bị của tài khoản còn hoạt động và có quyền xem khách hàng (leads.read); tài khoản bị khóa / mất quyền thì thôi gửi.
 * - Địa chỉ đẩy chỉ nhận của các dịch vụ đẩy đã biết (chống dùng máy chủ gọi tới địa chỉ tùy ý).
 *
 * Bảng mới (chỉ THÊM, không sửa bảng cũ; gỡ bỏ: DROP TABLE admin_push_subs, admin_push_keys — không ảnh hưởng phần khác):
 *  - admin_push_subs: thiết bị đã bật thông báo (địa chỉ đẩy, khóa mã hóa của trình duyệt, tài khoản).
 *  - admin_push_keys: khóa VAPID và mốc "gửi thử".
 */
import { createHash, createPrivateKey, generateKeyPairSync, sign } from 'node:crypto';
import { db, type Sql } from './database.ts';
import { can, isRole } from './permissions.ts';
import { LEAD_ALIVE_SQL, LEAD_MANUAL_SOURCE } from './lead-edit.ts';

const UTF8 = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
const TABLES = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS admin_push_subs (id VARCHAR(64) PRIMARY KEY, endpoint TEXT NOT NULL, p256dh VARCHAR(200) NOT NULL, auth VARCHAR(100) NOT NULL, user_id VARCHAR(64) NOT NULL, device VARCHAR(120) NULL, created_at BIGINT NOT NULL, last_ok BIGINT NULL, INDEX admin_push_user (user_id)) ${UTF8}`,
    `CREATE TABLE IF NOT EXISTS admin_push_keys (name VARCHAR(64) PRIMARY KEY, value TEXT NOT NULL, updated_at BIGINT NOT NULL) ${UTF8}`
  ],
  sqlite: [
    'CREATE TABLE IF NOT EXISTS admin_push_subs (id TEXT PRIMARY KEY, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, user_id TEXT NOT NULL, device TEXT, created_at INTEGER NOT NULL, last_ok INTEGER)',
    'CREATE INDEX IF NOT EXISTS admin_push_user ON admin_push_subs(user_id)',
    'CREATE TABLE IF NOT EXISTS admin_push_keys (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)'
  ]
};

let ready = false;
async function sql(): Promise<Sql> {
  const s = await db();
  if (!ready) {
    for (const q of TABLES[s.kind]) { try { await s.run(q); } catch { /* đã có */ } }
    ready = true;
  }
  return s;
}

const b64u = (b: Buffer) => b.toString('base64url');
/** Mã thiết bị = băm địa chỉ đẩy (địa chỉ dài, không làm khóa chính được trên MySQL). */
const subId = async (endpoint: string) => createHash('sha256').update(endpoint).digest('hex');

/** Dịch vụ đẩy của Chrome/Android, Safari/iOS, Firefox, Edge/Windows. */
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /^(.+\.)?push\.apple\.com$/, /^updates\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /^android\.googleapis\.com$/];
export function validEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== 'string' || endpoint.length > 1000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === 'https:' && !u.port && PUSH_HOSTS.some(rx => rx.test(u.hostname));
  } catch { return false; }
}

type Keys = { publicKey: string; jwk: Record<string, string> };
let keysCache: Keys | null = null;

/** Khóa VAPID: đọc từ database, chưa có thì tạo (nhiều tiến trình cùng tạo: INSERT bỏ qua trùng rồi đọc lại). */
async function vapid(): Promise<Keys> {
  if (keysCache) return keysCache;
  const s = await sql();
  const read = async () => (await s.get<{ value: string }>("SELECT value FROM admin_push_keys WHERE name='vapid'"))?.value;
  let raw = await read();
  if (!raw) {
    const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
    const jwk = privateKey.export({ format: 'jwk' }) as Record<string, string>;
    const publicKey = b64u(Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, 'base64url'), Buffer.from(jwk.y, 'base64url')]));
    const value = JSON.stringify({ publicKey, jwk });
    await s.run(`${s.kind === 'mysql' ? 'INSERT IGNORE' : 'INSERT OR IGNORE'} INTO admin_push_keys(name,value,updated_at) VALUES('vapid',?,?)`, [value, Date.now()]);
    raw = await read();
  }
  keysCache = JSON.parse(raw!) as Keys;
  return keysCache;
}

/** Khóa công khai cho trình duyệt (applicationServerKey). */
export async function vapidPublicKey() {
  return (await vapid()).publicKey;
}

function vapidJwt(audience: string, keys: Keys) {
  const header = b64u(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const subject = (process.env.SITE_URL || 'https://danava.com.vn').replace(/\/$/, '');
  const claims = b64u(Buffer.from(JSON.stringify({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })));
  const key = createPrivateKey({ key: keys.jwk, format: 'jwk' });
  const sig = sign('sha256', Buffer.from(`${header}.${claims}`), { key, dsaEncoding: 'ieee-p1363' });
  return `${header}.${claims}.${b64u(sig)}`;
}

export type PushSubscriptionInput = { endpoint: string; keys: { p256dh: string; auth: string } };

export async function subscribe(userId: string, sub: PushSubscriptionInput, device: string) {
  const s = await sql();
  const id = await subId(sub.endpoint);
  await s.run('DELETE FROM admin_push_subs WHERE id=?', [id]);
  await s.run('INSERT INTO admin_push_subs(id,endpoint,p256dh,auth,user_id,device,created_at,last_ok) VALUES(?,?,?,?,?,?,?,?)',
    [id, sub.endpoint, sub.keys.p256dh.slice(0, 200), sub.keys.auth.slice(0, 100), userId, device.slice(0, 120), Date.now(), null]);
}

export async function unsubscribe(userId: string, endpoint: string) {
  await (await sql()).run('DELETE FROM admin_push_subs WHERE id=? AND user_id=?', [await subId(endpoint), userId]);
}

export async function isSubscribed(userId: string, endpoint: string) {
  return !!(await (await sql()).get('SELECT id FROM admin_push_subs WHERE id=? AND user_id=?', [await subId(endpoint), userId]));
}

type SubRow = { id: string; endpoint: string; user_id: string };

/** Tài khoản còn hoạt động và có quyền xem khách hàng (chủ website luôn có). */
async function allowed(s: Sql, userId: string) {
  if (userId === 'owner') return true;
  const u = await s.get<{ role: string; active: number }>('SELECT role,active FROM users WHERE id=?', [userId]);
  return !!u && !!Number(u.active) && isRole(u.role) && can(u.role, 'leads.read');
}

/** Gửi tin đẩy (không nội dung) tới các thiết bị; thiết bị đã gỡ (404/410) thì xóa. Trả về số thiết bị nhận. */
async function pushTo(rows: SubRow[]) {
  if (!rows.length) return 0;
  const s = await sql();
  const keys = await vapid();
  const ok = new Set<string>();
  const byUser = new Map<string, boolean>();
  await Promise.all(rows.map(async row => {
    if (!byUser.has(row.user_id)) byUser.set(row.user_id, await allowed(s, row.user_id).catch(() => false));
    if (!byUser.get(row.user_id) || !validEndpoint(row.endpoint)) return;
    try {
      const res = await fetch(row.endpoint, {
        method: 'POST',
        headers: { TTL: '86400', Urgency: 'high', Authorization: `vapid t=${vapidJwt(new URL(row.endpoint).origin, keys)}, k=${keys.publicKey}`, 'Content-Length': '0' },
        signal: AbortSignal.timeout(10_000)
      });
      if (res.status === 404 || res.status === 410) await s.run('DELETE FROM admin_push_subs WHERE id=?', [row.id]);
      else if (res.ok) { ok.add(row.id); await s.run('UPDATE admin_push_subs SET last_ok=? WHERE id=?', [Date.now(), row.id]); }
      else console.warn('[push] http', res.status);
    } catch (error) {
      console.warn('[push] failed', (error as Error)?.name);
    }
  }));
  return ok.size;
}

/** Có khách mới (gọi từ saveLead, chạy nền): báo tới mọi thiết bị đã bật thông báo. */
export async function notifyNewLead() {
  const rows = await (await sql()).all<SubRow>('SELECT id,endpoint,user_id FROM admin_push_subs LIMIT 200');
  await pushTo(rows);
}

/** Nút "Gửi thử": chỉ tới thiết bị của chính người bấm. */
export async function sendTest(userId: string) {
  const s = await sql();
  await s.run('DELETE FROM admin_push_keys WHERE name=?', [`test:${userId}`]);
  await s.run('INSERT INTO admin_push_keys(name,value,updated_at) VALUES(?,?,?)', [`test:${userId}`, '1', Date.now()]);
  return pushTo(await s.all<SubRow>('SELECT id,endpoint,user_id FROM admin_push_subs WHERE user_id=?', [userId]));
}

export type PushItem = { title: string; body: string; url: string; tag: string };

/** Nội dung thông báo cho service worker: khách mới trong 15 phút gần nhất (tối đa 3) và tin "gửi thử" của chính người này. */
export async function latestItems(userId: string, now = Date.now()): Promise<PushItem[]> {
  const s = await sql();
  const items: PushItem[] = [];
  const test = await s.get<{ updated_at: number }>('SELECT updated_at FROM admin_push_keys WHERE name=?', [`test:${userId}`]);
  if (test && now - Number(test.updated_at) < 3 * 60_000) {
    items.push({ title: 'DANAVA Admin · thông báo thử', body: 'Thông báo đã bật trên máy này. Khi có khách mới, bạn sẽ nhận tin như thế này.', url: '/admin/khach-hang-moi/', tag: `test-${test.updated_at}` });
    await s.run('DELETE FROM admin_push_keys WHERE name=?', [`test:${userId}`]);
  }
  const leads = await s.all<{ id: string; name: string; source: string; service: string; created_at: number }>(
    // Bỏ yêu cầu trong Thùng rác và yêu cầu nhập tay trong admin (người nhập đã biết, không báo "khách mới")
    `SELECT id,name,source,service,created_at FROM leads WHERE created_at>? AND ${LEAD_ALIVE_SQL} AND (source IS NULL OR source<>?) ORDER BY created_at DESC LIMIT 3`, [now - 15 * 60_000, LEAD_MANUAL_SOURCE]);
  for (const l of leads) {
    const what = [l.source, l.service].map(x => (x || '').trim()).filter(Boolean).join(' · ');
    items.push({ title: `Khách mới: ${(l.name || 'Khách').slice(0, 60)}`, body: what ? what.slice(0, 140) : 'Yêu cầu mới từ website', url: '/admin/khach-hang-moi/', tag: `lead-${l.id}` });
  }
  return items;
}

/** Số khách mới chưa xử lý (giống chuông thông báo trong admin): làm số đỏ trên icon ứng dụng đã cài. */
export async function newLeadCount(): Promise<number> {
  const r = await (await sql()).get<{ n: number }>("SELECT COUNT(*) AS n FROM leads WHERE status='new' OR status='' OR status IS NULL" /* yêu cầu trong Thùng rác có status 'trash:…' nên không bị đếm */);
  return Number(r?.n) || 0;
}
