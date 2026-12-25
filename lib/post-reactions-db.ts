/**
 * Lưu cảm xúc bài blog + đếm lượt xem bài (chỉ máy chủ).
 * - Bảng post_reactions (migration 20 'cam-xuc-bai-viet' trong lib/database.ts):
 *   khóa chính (post_id, visitor) → mỗi khách một cảm xúc cho mỗi bài. Chỉ lưu mã băm HMAC của mã khách ngẫu nhiên,
 *   không lưu IP, trình duyệt hay thông tin cá nhân. Gỡ bỏ: DROP TABLE post_reactions (không bảng nào khác phụ thuộc).
 * - Lượt xem: đọc từ bảng visits có sẵn (khách đã đồng ý đo lường, không tính quản trị viên, giữ 90 ngày).
 */
import { createHmac } from 'node:crypto';
import { db, type Sql } from './database.ts';
import { blogSlugOfPath, countsFromRows, type Reaction, type ReactionCounts } from './post-reactions.ts';

/** Mã khách → mã băm lưu trong database (không đảo ngược được, không dùng chung với bảng visits). */
export function visitorKey(visitor: string) {
  const salt = process.env.DANAVA_REACTION_SALT || process.env.DANAVA_RATE_SALT || 'danava-reaction';
  return createHmac('sha256', salt).update(`reaction:${visitor.toLowerCase()}`).digest('hex');
}

export async function reactionCounts(postId: string, sql?: Sql): Promise<ReactionCounts> {
  const s = sql || await db();
  return countsFromRows(await s.all<{ reaction: string; n: number }>('SELECT reaction, count(*) n FROM post_reactions WHERE post_id=? GROUP BY reaction', [postId]));
}

export async function myReaction(postId: string, visitorHash: string, sql?: Sql): Promise<Reaction | null> {
  const s = sql || await db();
  const row = await s.get<{ reaction: string }>('SELECT reaction FROM post_reactions WHERE post_id=? AND visitor=?', [postId, visitorHash]);
  return (row?.reaction as Reaction | undefined) ?? null;
}

/** Đặt (hoặc bỏ khi reaction=null) cảm xúc của một khách; trả về bộ đếm mới đọc lại từ database sau khi ghi. */
export async function setReaction(postId: string, visitorHash: string, reaction: Reaction | null, now = Date.now()) {
  const sql = await db();
  return sql.tx(async t => {
    if (reaction === null) {
      await t.run('DELETE FROM post_reactions WHERE post_id=? AND visitor=?', [postId, visitorHash]);
    } else {
      const upsert = t.kind === 'mysql'
        ? 'ON DUPLICATE KEY UPDATE reaction=VALUES(reaction), updated_at=VALUES(updated_at)'
        : 'ON CONFLICT(post_id, visitor) DO UPDATE SET reaction=excluded.reaction, updated_at=excluded.updated_at';
      await t.run(`INSERT INTO post_reactions(post_id, visitor, reaction, created_at, updated_at) VALUES(?,?,?,?,?) ${upsert}`, [postId, visitorHash, reaction, now, now]);
    }
    return { counts: await reactionCounts(postId, t), mine: await myReaction(postId, visitorHash, t) };
  });
}

/*
 * Lượt xem bài: một câu GROUP BY cho mọi trang /blogs/<slug>/ (cả /en, /ja; có hoặc không dấu / cuối), giữ trong bộ nhớ 5 phút
 * để mỗi lần mở bài không phải quét bảng visits. Lỗi database → null (ẩn mục lượt xem, không hiện số giả).
 */
const VIEW_TTL = 5 * 60_000;
const g = globalThis as typeof globalThis & { __danavaBlogViews?: { at: number; map: Map<string, number>; pending?: Promise<Map<string, number>> } };

async function loadViews(): Promise<Map<string, number>> {
  const rows = await (await db()).all<{ path: string; n: number }>(
    "SELECT path, count(*) n FROM visits WHERE path LIKE '/blogs/%' OR path LIKE '/en/blogs/%' OR path LIKE '/ja/blogs/%' GROUP BY path"
  );
  const map = new Map<string, number>();
  for (const r of rows) {
    const slug = blogSlugOfPath(r.path);
    if (slug) map.set(slug, (map.get(slug) || 0) + (Number(r.n) || 0));
  }
  return map;
}

export async function blogViews(slug: string, now = Date.now()): Promise<number | null> {
  try {
    const c = g.__danavaBlogViews;
    if (c && now - c.at < VIEW_TTL) return c.map.get(slug) || 0;
    if (c?.pending) return (await c.pending).get(slug) || 0;
    const pending = loadViews();
    g.__danavaBlogViews = { at: c?.at || 0, map: c?.map || new Map(), pending };
    const map = await pending;
    g.__danavaBlogViews = { at: now, map };
    return map.get(slug) || 0;
  } catch {
    if (g.__danavaBlogViews?.pending) g.__danavaBlogViews = { at: 0, map: g.__danavaBlogViews.map };
    return null;
  }
}

/** Xóa bộ nhớ đệm lượt xem (dùng trong test). */
export function resetBlogViewsCache() { delete g.__danavaBlogViews; }
