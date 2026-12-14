/**
 * Lưu kho tri thức ANNA (bảng anna_articles, migration 7 trong lib/database.ts). Chỉ máy chủ gọi tới.
 * Mỗi bài một dòng: draft_json (bản đang soạn) + live_json (bản đã duyệt, NULL = chưa duyệt / đã thu hồi).
 * ANNA chỉ đọc live_json qua usableArticles() (lib/anna-kb.ts).
 */
import { db } from './database.ts';
import { KB_LIMITS, sameContent, type KbArticle, type KbRecord, type KbReview } from './anna-kb.ts';

export const KB_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS anna_articles (id VARCHAR(40) PRIMARY KEY, draft_json MEDIUMTEXT NOT NULL, live_json MEDIUMTEXT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS anna_articles (id TEXT PRIMARY KEY, draft_json TEXT NOT NULL, live_json TEXT, updated_at INTEGER NOT NULL, updated_by TEXT)'
};

/** Bảng tạo bởi migration 7; tạo lại ở đây cho server đang chạy từ trước khi có migration. */
async function sql() {
  const s = await db();
  await s.run(s.kind === 'mysql' ? KB_TABLE.mysql : KB_TABLE.sqlite);
  return s;
}

type Row = { id: string; draft_json: string; live_json: string | null; updated_at: number; updated_by: string | null };
const COLS = 'id, draft_json, live_json, updated_at, updated_by';
const toRecord = (r: Row): KbRecord => ({
  draft: JSON.parse(r.draft_json) as KbArticle,
  live: r.live_json ? (JSON.parse(r.live_json) as KbArticle & KbReview) : null,
  updatedAt: Number(r.updated_at),
  updatedBy: r.updated_by || ''
});

/* Bộ nhớ đệm cho ANNA: đọc kho mỗi câu hỏi là thừa. Xóa ngay khi có thay đổi trong tiến trình này;
   tiến trình khác (cPanel có thể chạy nhiều) tự làm mới sau TTL. */
const TTL = 30_000;
let cache: { at: number; records: KbRecord[] } | null = null;
const invalidate = () => { cache = null; };

export async function listArticles(): Promise<KbRecord[]> {
  const rows = await (await sql()).all<Row>(`SELECT ${COLS} FROM anna_articles ORDER BY id`);
  return rows.map(toRecord);
}

/** Danh sách cho ANNA (có bộ nhớ đệm). Lỗi database → trả rỗng: ANNA vẫn trả lời bằng nội dung website. */
export async function articlesForAnna(): Promise<KbRecord[]> {
  if (cache && Date.now() - cache.at < TTL) return cache.records;
  try {
    const records = await listArticles();
    cache = { at: Date.now(), records };
    return records;
  } catch (e) {
    console.error('[anna-kb] load failed', (e as Error)?.name);
    return cache?.records ?? [];
  }
}

export async function getArticle(id: string): Promise<KbRecord | null> {
  const row = await (await sql()).get<Row>(`SELECT ${COLS} FROM anna_articles WHERE id=?`, [id]);
  return row ? toRecord(row) : null;
}

/**
 * Lưu bản đang soạn. `previousId` khác `a.id` = đổi mã bài (mã mới chưa được dùng).
 * Trả về 'exists' nếu trùng mã, 'missing' nếu bài cũ không còn, 'full' nếu kho đầy.
 */
export async function saveDraft(a: KbArticle, by: string, previousId?: string): Promise<KbRecord | 'exists' | 'missing' | 'full'> {
  const s = await sql();
  const result = await s.tx(async t => {
    const now = Date.now();
    const oldId = previousId || a.id;
    const old = await t.get<Row>(`SELECT ${COLS} FROM anna_articles WHERE id=?`, [oldId]);
    if (previousId && !old) return 'missing' as const;
    if (oldId !== a.id && (await t.get('SELECT id FROM anna_articles WHERE id=?', [a.id]))) return 'exists' as const;
    if (!old) {
      const n = Number((await t.get<{ n: number }>('SELECT COUNT(*) AS n FROM anna_articles'))?.n || 0);
      if (n >= KB_LIMITS.items) return 'full' as const;
      await t.run('INSERT INTO anna_articles(id, draft_json, live_json, updated_at, updated_by) VALUES(?, ?, NULL, ?, ?)', [a.id, JSON.stringify(a), now, by]);
      return { draft: a, live: null, updatedAt: now, updatedBy: by };
    }
    // Đổi mã: bản đã duyệt cũ mang mã cũ → thu hồi (phải duyệt lại dưới mã mới)
    const live = oldId === a.id && old.live_json ? old.live_json : null;
    if (oldId !== a.id) {
      await t.run('DELETE FROM anna_articles WHERE id=?', [oldId]);
      await t.run('INSERT INTO anna_articles(id, draft_json, live_json, updated_at, updated_by) VALUES(?, ?, NULL, ?, ?)', [a.id, JSON.stringify(a), now, by]);
    } else {
      await t.run('UPDATE anna_articles SET draft_json=?, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(a), now, by, a.id]);
    }
    return { draft: a, live: live ? JSON.parse(live) : null, updatedAt: now, updatedBy: by };
  });
  invalidate();
  return result;
}

/** Duyệt: chép bản đang soạn sang bản đã duyệt, tăng phiên bản. Bản soạn trùng bản đã duyệt thì không đổi gì. */
export async function approveArticle(id: string, by: string): Promise<KbRecord | null> {
  const s = await sql();
  const result = await s.tx(async t => {
    const row = await t.get<Row>(`SELECT ${COLS} FROM anna_articles WHERE id=?`, [id]);
    if (!row) return null;
    const rec = toRecord(row);
    if (rec.live && sameContent(rec.draft, rec.live)) return rec;
    const now = Date.now();
    const live: KbArticle & KbReview = { ...rec.draft, version: (rec.live?.version || 0) + 1, reviewedBy: by, reviewedAt: now };
    await t.run('UPDATE anna_articles SET live_json=?, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(live), now, by, id]);
    return { ...rec, live, updatedAt: now, updatedBy: by };
  });
  invalidate();
  return result;
}

/** Thu hồi: ANNA thôi dùng bài ngay (bản soạn vẫn giữ để sửa và duyệt lại). */
export async function withdrawArticle(id: string, by: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT id FROM anna_articles WHERE id=?', [id]))) return false;
  await s.run('UPDATE anna_articles SET live_json=NULL, updated_at=?, updated_by=? WHERE id=?', [Date.now(), by, id]);
  invalidate();
  return true;
}

export async function deleteArticle(id: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT id FROM anna_articles WHERE id=?', [id]))) return false;
  await s.run('DELETE FROM anna_articles WHERE id=?', [id]);
  invalidate();
  return true;
}

/** Nhập bộ bài mồi ở trạng thái nháp; bỏ qua mã đã có. Trả về số bài đã thêm. */
export async function importDrafts(list: KbArticle[], by: string): Promise<number> {
  let added = 0;
  for (const a of list) {
    if (await getArticle(a.id)) continue; // không ghi đè bài người phụ trách đã sửa
    const r = await saveDraft(a, by);
    if (typeof r !== 'string') added++;
  }
  return added;
}
