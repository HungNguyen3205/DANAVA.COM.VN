/**
 * Kho tài liệu ANNA (Quản trị → Trợ lý ANNA → Kho tri thức → tab Kho tài liệu). Chỉ máy chủ gọi tới.
 * - File gốc cất RIÊNG TƯ ở <DANAVA_DATA_DIR>/anna-docs/<32 hex>.<đuôi> (không nằm trong thư mục công khai).
 * - Chữ đọc được (lib/doc-text.ts) lưu trong bảng anna_docs (migration 8, lib/database.ts).
 * - Nhãn 'public' + đang bật: ANNA tìm trong tài liệu và trả lời khách ngay.
 *   Nhãn 'review': ANNA KHÔNG dùng; người phụ trách bấm "AI soạn bài nháp" (lib/anna-draft.ts) rồi duyệt từng bài.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { db } from './database.ts';
import { terms, type Indexed } from './anna-kb.ts';
import { DOC_MAX_CHARS, splitPassages, type DocExt } from './doc-text.ts';

export type DocLabel = 'public' | 'review';
export const DOC_LABELS: Record<DocLabel, { label: string; hint: string }> = {
  public: { label: 'Công khai · dùng ngay', hint: 'ANNA tìm trong tài liệu này để trả lời khách ngay. Chỉ dùng cho tài liệu đã phát hành (brochure, hồ sơ năng lực, bảng giá công bố…).' },
  review: { label: 'Cần duyệt', hint: 'ANNA chưa dùng. Bấm "AI soạn bài nháp" để AI đọc và soạn câu trả lời, rồi duyệt từng bài.' }
};
export const DOC_ID = /^[a-f0-9]{32}$/;
export const DOCS_MAX = 500;

export type DocRecord = {
  id: string; name: string; ext: DocExt; size: number; label: DocLabel; active: boolean;
  chars: number; truncated: boolean; createdAt: number; createdBy: string; updatedAt: number; updatedBy: string;
  draftedAt: number | null; drafted: number;
};

export const DOCS_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS anna_docs (id VARCHAR(40) PRIMARY KEY, name VARCHAR(200) NOT NULL, ext VARCHAR(8) NOT NULL, size BIGINT NOT NULL, label VARCHAR(10) NOT NULL, active TINYINT NOT NULL DEFAULT 1, chars INT NOT NULL, truncated TINYINT NOT NULL DEFAULT 0, body MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, created_by VARCHAR(150) NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL, drafted_at BIGINT NULL, drafted INT NOT NULL DEFAULT 0) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS anna_docs (id TEXT PRIMARY KEY, name TEXT NOT NULL, ext TEXT NOT NULL, size INTEGER NOT NULL, label TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, chars INTEGER NOT NULL, truncated INTEGER NOT NULL DEFAULT 0, body TEXT NOT NULL, created_at INTEGER NOT NULL, created_by TEXT, updated_at INTEGER NOT NULL, updated_by TEXT, drafted_at INTEGER, drafted INTEGER NOT NULL DEFAULT 0)'
};

/** Bảng tạo bởi migration 8; tạo lại ở đây cho server đang chạy từ trước khi có migration. */
async function sql() {
  const s = await db();
  await s.run(s.kind === 'mysql' ? DOCS_TABLE.mysql : DOCS_TABLE.sqlite);
  return s;
}

async function dir() {
  const base = process.env.VERCEL
    ? (process.env.DANAVA_DATA_DIR && process.env.DANAVA_DATA_DIR.startsWith('/tmp') ? process.env.DANAVA_DATA_DIR : '/tmp/.data')
    : resolve(/* turbopackIgnore: true */ process.env.DANAVA_DATA_DIR || '.data');
  const root = resolve(base, 'anna-docs');
  await mkdir(root, { recursive: true, mode: 0o700 });
  return root;
}

type Row = {
  id: string; name: string; ext: string; size: number; label: string; active: number; chars: number; truncated: number;
  created_at: number; created_by: string | null; updated_at: number; updated_by: string | null; drafted_at: number | null; drafted: number;
};
const COLS = 'id, name, ext, size, label, active, chars, truncated, created_at, created_by, updated_at, updated_by, drafted_at, drafted';
const toRecord = (r: Row): DocRecord => ({
  id: r.id, name: r.name, ext: r.ext as DocExt, size: Number(r.size), label: r.label === 'public' ? 'public' : 'review', active: !!Number(r.active),
  chars: Number(r.chars), truncated: !!Number(r.truncated), createdAt: Number(r.created_at), createdBy: r.created_by || '',
  updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '', draftedAt: r.drafted_at ? Number(r.drafted_at) : null, drafted: Number(r.drafted || 0)
});

/* Bộ nhớ đệm đoạn tài liệu công khai cho ANNA (giống kho bài: TTL 30 giây, xóa ngay khi có thay đổi trong tiến trình này). */
export type Passage = Indexed & { doc: string; name: string; text: string };
const TTL = 30_000;
let cache: { at: number; list: Passage[] } | null = null;
const invalidate = () => { cache = null; };

export async function listDocs(): Promise<DocRecord[]> {
  const rows = await (await sql()).all<Row>(`SELECT ${COLS} FROM anna_docs ORDER BY created_at DESC`);
  return rows.map(toRecord);
}

export async function getDoc(id: string): Promise<(DocRecord & { body: string }) | null> {
  if (!DOC_ID.test(id)) return null;
  const row = await (await sql()).get<Row & { body: string }>(`SELECT ${COLS}, body FROM anna_docs WHERE id=?`, [id]);
  return row ? { ...toRecord(row), body: row.body } : null;
}

export async function addDoc(v: { name: string; ext: DocExt; file: Buffer; text: string; truncated: boolean; label: DocLabel }, by: string): Promise<DocRecord | 'full'> {
  const s = await sql();
  const n = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM anna_docs'))?.n || 0);
  if (n >= DOCS_MAX) return 'full';
  const id = randomUUID().replace(/-/g, '');
  const now = Date.now();
  const body = v.text.slice(0, DOC_MAX_CHARS);
  await writeFile(join(await dir(), `${id}.${v.ext}`), v.file, { mode: 0o600 });
  try {
    await s.run(`INSERT INTO anna_docs(id, name, ext, size, label, active, chars, truncated, body, created_at, created_by, updated_at, updated_by, drafted_at, drafted)
      VALUES(?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, NULL, 0)`,
      [id, v.name, v.ext, v.file.length, v.label, body.length, v.truncated ? 1 : 0, body, now, by, now, by]);
  } catch (e) {
    await unlink(join(await dir(), `${id}.${v.ext}`)).catch(() => {});
    throw e;
  }
  invalidate();
  return { id, name: v.name, ext: v.ext, size: v.file.length, label: v.label, active: true, chars: body.length, truncated: v.truncated, createdAt: now, createdBy: by, updatedAt: now, updatedBy: by, draftedAt: null, drafted: 0 };
}

export async function updateDoc(id: string, change: { label?: DocLabel; active?: boolean }, by: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT id FROM anna_docs WHERE id=?', [id]))) return false;
  if (change.label) await s.run('UPDATE anna_docs SET label=?, updated_at=?, updated_by=? WHERE id=?', [change.label, Date.now(), by, id]);
  if (typeof change.active === 'boolean') await s.run('UPDATE anna_docs SET active=?, updated_at=?, updated_by=? WHERE id=?', [change.active ? 1 : 0, Date.now(), by, id]);
  invalidate();
  return true;
}

export async function markDrafted(id: string, count: number) {
  await (await sql()).run('UPDATE anna_docs SET drafted_at=?, drafted=drafted+? WHERE id=?', [Date.now(), count, id]);
}

export async function deleteDoc(id: string): Promise<boolean> {
  const doc = await getDoc(id);
  if (!doc) return false;
  await (await sql()).run('DELETE FROM anna_docs WHERE id=?', [id]);
  await unlink(join(await dir(), `${id}.${doc.ext}`)).catch(() => {});
  invalidate();
  return true;
}

export async function readDocFile(id: string, ext: string): Promise<Buffer | null> {
  if (!DOC_ID.test(id) || !/^[a-z]{2,5}$/.test(ext)) return null;
  try { return await readFile(join(await dir(), `${id}.${ext}`)); } catch { return null; }
}

/** Chia tài liệu thành đoạn đã tách từ để ANNA tìm. */
export function passagesOf(doc: { id: string; name: string; body: string }): Passage[] {
  const title = doc.name.replace(/\.[a-z0-9]+$/i, '');
  return splitPassages(doc.body).map(text => ({
    doc: doc.id, name: title, text,
    fields: [{ w: 1.5, t: terms(title) }, { w: 1, t: terms(text) }]
  }));
}

/** Đoạn của tài liệu công khai đang bật (có bộ nhớ đệm). Lỗi database → trả rỗng: ANNA vẫn trả lời bằng nội dung website. */
export async function publicPassages(): Promise<Passage[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.list;
  try {
    const rows = await (await sql()).all<{ id: string; name: string; body: string }>("SELECT id, name, body FROM anna_docs WHERE label='public' AND active=1 ORDER BY created_at");
    const list = rows.flatMap(passagesOf);
    cache = { at: Date.now(), list };
    return list;
  } catch (e) {
    console.error('[anna-docs] load failed', (e as Error)?.name);
    return cache?.list ?? [];
  }
}
