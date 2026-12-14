/**
 * Lưu câu hỏi ANNA chưa trả lời được / bị khách chê (bảng anna_gaps, migration 10). Chỉ máy chủ gọi tới.
 * Câu giống nhau gộp một dòng (đếm số lần). Đã xử lý mà khách vẫn hỏi / vẫn chê → tự mở lại.
 * Dòng không có hoạt động sau GAP_KEEP_DAYS ngày tự bị xóa.
 */
import { createHash } from 'node:crypto';
import { db } from './database.ts';
import { GAP_KEEP_DAYS, GAP_MAX_ROWS, gapKey, redactPII, type GapReason, type GapRecord, type GapStatus } from './anna-gaps.ts';

export const GAPS_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS anna_gaps (k CHAR(40) PRIMARY KEY, question TEXT NOT NULL, context TEXT NULL, answer TEXT NULL, gaps INT NOT NULL DEFAULT 0, unhelpful INT NOT NULL DEFAULT 0, first_at BIGINT NOT NULL, last_at BIGINT NOT NULL, status VARCHAR(10) NOT NULL, article_id VARCHAR(40) NULL, handled_by VARCHAR(150) NULL, handled_at BIGINT NULL, INDEX anna_gaps_last (last_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS anna_gaps (k TEXT PRIMARY KEY, question TEXT NOT NULL, context TEXT, answer TEXT, gaps INTEGER NOT NULL DEFAULT 0, unhelpful INTEGER NOT NULL DEFAULT 0, first_at INTEGER NOT NULL, last_at INTEGER NOT NULL, status TEXT NOT NULL, article_id TEXT, handled_by TEXT, handled_at INTEGER)'
};
let ready = false;
async function sql() {
  const s = await db();
  if (!ready) { await s.run(s.kind === 'mysql' ? GAPS_TABLE.mysql : GAPS_TABLE.sqlite); ready = true; }
  return s;
}

type Row = { k: string; question: string; context: string | null; answer: string | null; gaps: number; unhelpful: number; first_at: number; last_at: number; status: string; article_id: string | null; handled_by: string | null; handled_at: number | null };
const toRecord = (r: Row): GapRecord => ({
  key: r.k, question: r.question, context: r.context || '', answer: r.answer || '',
  gaps: Number(r.gaps), unhelpful: Number(r.unhelpful), firstAt: Number(r.first_at), lastAt: Number(r.last_at),
  status: (['open', 'done', 'ignored'].includes(r.status) ? r.status : 'open') as GapStatus,
  articleId: r.article_id || '', handledBy: r.handled_by || '', handledAt: r.handled_at ? Number(r.handled_at) : null
});
export const GAP_KEY = /^[a-f0-9]{40}$/;

let lastCleanup = 0;
/** Xóa dòng quá hạn và giữ bảng không quá GAP_MAX_ROWS dòng (tối đa mỗi giờ một lần mỗi tiến trình). */
async function cleanup(force = false) {
  const now = Date.now();
  if (!force && now - lastCleanup < 3600_000) return;
  lastCleanup = now;
  const s = await sql();
  await s.run('DELETE FROM anna_gaps WHERE last_at<?', [now - GAP_KEEP_DAYS * 86400_000]);
  const n = Number((await s.get<{ n: number }>('SELECT COUNT(*) AS n FROM anna_gaps'))?.n || 0);
  if (n > GAP_MAX_ROWS) {
    const edge = await s.get<{ last_at: number }>('SELECT last_at FROM anna_gaps ORDER BY last_at DESC LIMIT 1 OFFSET ?', [GAP_MAX_ROWS]);
    if (edge) await s.run('DELETE FROM anna_gaps WHERE last_at<=?', [Number(edge.last_at)]);
  }
}

/**
 * Ghi một lần ANNA chưa trả lời được (reason 'gap') hoặc khách chê (reason 'unhelpful').
 * Không bao giờ ném lỗi: vòng học hỏng không được làm hỏng câu trả lời cho khách.
 */
export async function recordGap(v: { question: string; context?: string; answer?: string; reason: GapReason }) {
  try {
    const question = redactPII(v.question).trim().slice(0, 1000);
    const norm = gapKey(question);
    if (norm.length < 2) return;
    const k = createHash('sha1').update(norm).digest('hex');
    const context = redactPII(v.context || '').trim().slice(0, 1000) || null;
    const answer = redactPII(v.answer || '').trim().slice(0, 1500) || null;
    const now = Date.now();
    const s = await sql();
    await s.tx(async t => {
      const old = await t.get<Row>('SELECT * FROM anna_gaps WHERE k=?', [k]);
      if (!old) {
        await t.run('INSERT INTO anna_gaps(k, question, context, answer, gaps, unhelpful, first_at, last_at, status) VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?)',
          [k, question, context, answer, v.reason === 'gap' ? 1 : 0, v.reason === 'unhelpful' ? 1 : 0, now, now, 'open']);
      } else {
        // Đã có bài mà khách vẫn hỏi chưa được / vẫn chê → mở lại để người phụ trách xem lại bài
        const reopen = old.status === 'done' && Number(old.handled_at || 0) < now - 60_000;
        await t.run(`UPDATE anna_gaps SET ${v.reason === 'gap' ? 'gaps=gaps+1' : 'unhelpful=unhelpful+1'}, last_at=?, context=COALESCE(?, context), answer=COALESCE(?, answer)${reopen ? ", status='open'" : ''} WHERE k=?`,
          [now, context, answer, k]);
      }
    });
    await cleanup();
  } catch (e) {
    console.error('[anna-gaps] record failed', (e as Error)?.name);
  }
}

export async function listGaps(): Promise<GapRecord[]> {
  await cleanup();
  const rows = await (await sql()).all<Row>('SELECT * FROM anna_gaps ORDER BY last_at DESC LIMIT 2000');
  return rows.map(toRecord);
}

export async function getGap(k: string): Promise<GapRecord | null> {
  if (!GAP_KEY.test(k)) return null;
  const row = await (await sql()).get<Row>('SELECT * FROM anna_gaps WHERE k=?', [k]);
  return row ? toRecord(row) : null;
}

export async function setGapStatus(k: string, status: GapStatus, by: string, articleId = ''): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT k FROM anna_gaps WHERE k=?', [k]))) return false;
  await s.run('UPDATE anna_gaps SET status=?, article_id=?, handled_by=?, handled_at=? WHERE k=?', [status, articleId || null, by, Date.now(), k]);
  return true;
}

export async function deleteGap(k: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT k FROM anna_gaps WHERE k=?', [k]))) return false;
  await s.run('DELETE FROM anna_gaps WHERE k=?', [k]);
  return true;
}

export async function openGapCount(): Promise<number> {
  try { return Number((await (await sql()).get<{ n: number }>("SELECT COUNT(*) AS n FROM anna_gaps WHERE status='open'"))?.n || 0); }
  catch { return 0; }
}
