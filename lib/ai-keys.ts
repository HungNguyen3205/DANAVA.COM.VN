/**
 * Khóa API AI nhập trong quản trị (Cài đặt website → Theo dõi & tích hợp). Chỉ máy chủ dùng.
 * - Lưu mã hoá (lib/secret-box.ts) trong bảng app_secrets (migration 14); API không bao giờ trả giá trị, chỉ 4 ký tự cuối.
 * - Nạp vào process.env khi máy chủ khởi động (instrumentation.ts) và làm mới mỗi phút (nhiều tiến trình vẫn đồng bộ),
 *   nên mọi chỗ đang đọc process.env.GEMINI_API_KEY / ANTHROPIC_API_KEY dùng được ngay, không phải sửa.
 * - Khóa nhập ở đây ưu tiên hơn biến môi trường trên cPanel; xoá khóa ở đây thì quay lại dùng biến môi trường (nếu có).
 */
import { db } from './database.ts';
import { open, seal, secretBoxReady } from './secret-box.ts';

export const AI_KEYS = ['GEMINI_API_KEY', 'ANTHROPIC_API_KEY'] as const;
export type AiKeyName = typeof AI_KEYS[number];
export const isAiKey = (v: unknown): v is AiKeyName => typeof v === 'string' && (AI_KEYS as readonly string[]).includes(v);

export const SECRETS_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS app_secrets (name VARCHAR(64) PRIMARY KEY, value TEXT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS app_secrets (name TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
};

type Row = { name: string; value: string; updated_at: number; updated_by: string | null };
type G = { __danavaEnvOrigin?: Partial<Record<AiKeyName, string>>; __danavaAiTimer?: ReturnType<typeof setInterval> };
const g = globalThis as G;
/** Giá trị biến môi trường gốc (cPanel), chụp lại trước khi ghi đè lần đầu. */
function origin() {
  if (!g.__danavaEnvOrigin) g.__danavaEnvOrigin = Object.fromEntries(AI_KEYS.map(k => [k, process.env[k] || ''])) as Record<AiKeyName, string>;
  return g.__danavaEnvOrigin;
}

let ready = false;
async function sql() {
  const s = await db();
  if (!ready) { await s.run(s.kind === 'mysql' ? SECRETS_TABLE.mysql : SECRETS_TABLE.sqlite); ready = true; }
  return s;
}
async function rows(): Promise<Row[]> {
  const ph = AI_KEYS.map(() => '?').join(',');
  return (await sql()).all<Row>(`SELECT name, value, updated_at, updated_by FROM app_secrets WHERE name IN (${ph})`, [...AI_KEYS]);
}

/** Đọc khóa trong database và ghi vào process.env (khóa hỏng / thiếu → dùng biến môi trường gốc). */
export async function applyAiKeys() {
  const env = origin();
  const saved = new Map((await rows()).map(r => [r.name, open(r.value)]));
  for (const k of AI_KEYS) {
    const v = saved.get(k) || env[k] || '';
    if (v) process.env[k] = v; else delete process.env[k];
  }
}

/** Gọi một lần khi máy chủ khởi động: nạp khóa rồi làm mới mỗi phút. Lỗi database không chặn máy chủ. */
export async function startAiKeys() {
  origin();
  const run = () => applyAiKeys().catch(() => {});
  await Promise.race([run(), new Promise(r => setTimeout(r, 5000))]);
  if (!g.__danavaAiTimer) {
    g.__danavaAiTimer = setInterval(run, 60_000);
    g.__danavaAiTimer.unref?.();
  }
}

export type AiKeyStatus = {
  name: AiKeyName;
  /** admin = nhập trong quản trị; server = biến môi trường cPanel; '' = chưa có */
  source: 'admin' | 'server' | '';
  hint: string;
  /** Khóa đã lưu nhưng không giải mã được (máy chủ đổi khoá mã hoá) → cần nhập lại */
  broken: boolean;
  updatedAt: number;
  updatedBy: string;
};

const hintOf = (v: string) => (v ? '••••' + v.slice(-4) : '');

export async function aiKeyStatus(): Promise<{ keys: AiKeyStatus[]; canStore: boolean }> {
  const env = origin();
  const saved = new Map((await rows()).map(r => [r.name, r]));
  const keys = AI_KEYS.map((name): AiKeyStatus => {
    const r = saved.get(name);
    const plain = r ? open(r.value) : null;
    if (plain) return { name, source: 'admin', hint: hintOf(plain), broken: false, updatedAt: Number(r!.updated_at), updatedBy: r!.updated_by || '' };
    return { name, source: env[name] ? 'server' : '', hint: hintOf(env[name] || ''), broken: !!r, updatedAt: r ? Number(r.updated_at) : 0, updatedBy: r?.updated_by || '' };
  });
  return { keys, canStore: secretBoxReady() };
}

/** Kiểm tra sơ bộ định dạng; '' = hợp lệ. */
export function aiKeyError(name: AiKeyName, value: string): string {
  if (!value) return '';
  if (/\s/.test(value)) return 'Khóa không được chứa khoảng trắng.';
  if (value.length < 20 || value.length > 300) return 'Khóa không đúng độ dài.';
  // Không bắt buộc tiền tố: Google có nhiều dạng khóa (AIza…, AQ.…). Nhập nhầm khóa của nhà cung cấp kia thì báo.
  if (!/^[\x21-\x7e]+$/.test(value)) return 'Khóa chỉ gồm chữ, số và ký hiệu (không dấu tiếng Việt).';
  if (name === 'GEMINI_API_KEY' && value.startsWith('sk-ant-')) return 'Đây là khóa Anthropic, hãy dán vào ô Anthropic Claude.';
  if (name === 'ANTHROPIC_API_KEY' && !value.startsWith('sk-ant-')) return 'Khóa Anthropic bắt đầu bằng “sk-ant-…”.';
  return '';
}

/** Lưu (value) hoặc xoá (value rỗng) khóa nhập trong quản trị. Trả '' khi xong, hoặc câu báo lỗi. */
export async function saveAiKey(name: AiKeyName, value: string, by: string): Promise<string> {
  const s = await sql();
  if (!value) {
    await s.run('DELETE FROM app_secrets WHERE name=?', [name]);
  } else {
    const sealed = seal(value);
    if (!sealed) return 'Máy chủ chưa có khoá mã hoá: thêm biến DANAVA_MAIL_KEY (≥ 16 ký tự) trong cPanel rồi Restart.';
    await s.tx(async t => {
      await t.run('DELETE FROM app_secrets WHERE name=?', [name]);
      await t.run('INSERT INTO app_secrets(name, value, updated_at, updated_by) VALUES(?, ?, ?, ?)', [name, sealed, Date.now(), by.slice(0, 150)]);
    });
  }
  await applyAiKeys();
  return '';
}

/** Gọi thử nhà cung cấp bằng khóa đang dùng (không tốn lượt sinh chữ: chỉ đọc danh sách model). */
export async function testAiKey(name: AiKeyName): Promise<{ ok: boolean; message: string }> {
  const key = process.env[name]?.trim();
  if (!key) return { ok: false, message: 'Chưa có khóa.' };
  try {
    const res = name === 'GEMINI_API_KEY'
      ? await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key }, signal: AbortSignal.timeout(10_000) })
      : await fetch('https://api.anthropic.com/v1/models?limit=1', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, signal: AbortSignal.timeout(10_000) });
    if (res.ok) return { ok: true, message: 'Khóa hoạt động.' };
    if (res.status === 400 || res.status === 401 || res.status === 403) return { ok: false, message: 'Khóa không hợp lệ hoặc đã bị thu hồi.' };
    if (res.status === 429) return { ok: false, message: 'Khóa đúng nhưng đã hết hạn mức (429).' };
    return { ok: false, message: `Nhà cung cấp trả lỗi ${res.status}.` };
  } catch {
    return { ok: false, message: 'Không kết nối được tới nhà cung cấp AI.' };
  }
}
