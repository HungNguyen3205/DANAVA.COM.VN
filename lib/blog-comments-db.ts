/**
 * Lưu bình luận bài blog (chỉ máy chủ). Bảng blog_comments tự tạo ở đây (CREATE TABLE IF NOT EXISTS, giống lib/anna-kb-db.ts),
 * không sửa bảng nào có sẵn. Gỡ bỏ: DROP TABLE blog_comments (không bảng nào khác phụ thuộc).
 * - post_id: mã bài (ổn định khi đổi đường dẫn bài), parent_id: bình luận gốc của câu trả lời (chỉ một tầng).
 * - author_email: chỉ quản trị viên thấy, có thể trống. Không lưu IP (giới hạn lượt gửi dùng lib/rate-limit.ts, chỉ giữ mã băm).
 */
import { db, type Sql } from './database.ts';
import { STAFF_NAME, countByStatus, isCommentStatus, toPublicThreads, type CommentCounts, type CommentRecord, type CommentStatus, type PublicComment } from './blog-comments.ts';

export const COMMENT_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS blog_comments (id VARCHAR(40) PRIMARY KEY, post_id VARCHAR(100) NOT NULL, parent_id VARCHAR(40) NULL, author_name VARCHAR(100) NOT NULL, author_email VARCHAR(200) NULL, body TEXT NOT NULL, status VARCHAR(10) NOT NULL, is_staff TINYINT NOT NULL DEFAULT 0, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, approved_by VARCHAR(150) NULL, INDEX blog_comments_post (post_id, status, created_at), INDEX blog_comments_status (status, created_at)) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: [
    'CREATE TABLE IF NOT EXISTS blog_comments (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, parent_id TEXT, author_name TEXT NOT NULL, author_email TEXT, body TEXT NOT NULL, status TEXT NOT NULL, is_staff INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, approved_by TEXT)',
    'CREATE INDEX IF NOT EXISTS blog_comments_post ON blog_comments(post_id, status, created_at)',
    'CREATE INDEX IF NOT EXISTS blog_comments_status ON blog_comments(status, created_at)'
  ]
};

/* Tạo bảng một lần cho mỗi kết nối (closeDb trong test mở kết nối mới → tạo lại, vô hại). */
const ready = new WeakMap<Sql, Promise<void>>();
async function sql() {
  const s = await db();
  let p = ready.get(s);
  if (!p) {
    p = (async () => {
      if (s.kind === 'mysql') await s.run(COMMENT_TABLE.mysql);
      else for (const q of COMMENT_TABLE.sqlite) await s.run(q);
    })();
    p.catch(() => ready.delete(s));
    ready.set(s, p);
  }
  await p;
  return s;
}

type Row = { id: string; post_id: string; parent_id: string | null; author_name: string; author_email: string | null; body: string; status: string; is_staff: number; created_at: number; updated_at: number; approved_by: string | null };
const COLS = 'id, post_id, parent_id, author_name, author_email, body, status, is_staff, created_at, updated_at, approved_by';
const toRecord = (r: Row): CommentRecord => ({
  id: r.id, postId: r.post_id, parentId: r.parent_id || null,
  name: r.author_name, email: r.author_email || '', body: r.body,
  status: isCommentStatus(r.status) ? r.status : 'pending', isStaff: !!Number(r.is_staff),
  createdAt: Number(r.created_at), updatedAt: Number(r.updated_at), approvedBy: r.approved_by || ''
});
const newId = (now: number) => `c_${now.toString(36)}_${Math.random().toString(36).slice(2, 10).padEnd(4, '0')}`;

/** Khách gửi bình luận: luôn ở trạng thái Chờ duyệt. Trả về mã bình luận sau khi đã ghi. */
export async function addComment(postId: string, input: { name: string; email: string; body: string }, now = Date.now()): Promise<string> {
  const id = newId(now);
  await (await sql()).run(`INSERT INTO blog_comments(${COLS}) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
    [id, postId, null, input.name, input.email || null, input.body, 'pending', 0, now, now, null]);
  return id;
}

/** Bình luận công khai của một bài (đã duyệt, kèm trả lời đã duyệt; không có email). */
export async function publicComments(postId: string): Promise<PublicComment[]> {
  const rows = await (await sql()).all<Row>(`SELECT ${COLS} FROM blog_comments WHERE post_id=? AND status='approved' ORDER BY created_at LIMIT 1000`, [postId]);
  return toPublicThreads(rows.map(toRecord));
}

/** Số bình luận đang hiện của một bài (gốc đã duyệt + trả lời đã duyệt của gốc đã duyệt). Lỗi database → 0. */
export async function approvedCount(postId: string): Promise<number> {
  try {
    const r = await (await sql()).get<{ n: number }>(
      "SELECT COUNT(*) n FROM blog_comments c WHERE c.post_id=? AND c.status='approved' AND (c.parent_id IS NULL OR EXISTS (SELECT 1 FROM blog_comments p WHERE p.id=c.parent_id AND p.status='approved'))", [postId]);
    return Number(r?.n) || 0;
  } catch { return 0; }
}

export async function getComment(id: string): Promise<CommentRecord | null> {
  const r = await (await sql()).get<Row>(`SELECT ${COLS} FROM blog_comments WHERE id=?`, [id]);
  return r ? toRecord(r) : null;
}

export type CommentFilter = { status?: CommentStatus | ''; postId?: string; search?: string; limit?: number };

/** Danh sách cho admin (mới nhất trước) + số đếm theo trạng thái (của toàn bộ, hoặc của một bài nếu lọc theo bài). */
export async function listComments(f: CommentFilter = {}): Promise<{ comments: CommentRecord[]; counts: CommentCounts }> {
  const s = await sql();
  const where: string[] = [], params: unknown[] = [];
  if (f.postId) { where.push('post_id=?'); params.push(f.postId); }
  const countRows = await s.all<{ status: string; n: number }>(`SELECT status, COUNT(*) n FROM blog_comments${where.length ? ` WHERE ${where.join(' AND ')}` : ''} GROUP BY status`, params);
  if (f.status) { where.push('status=?'); params.push(f.status); }
  const q = (f.search || '').trim().slice(0, 100);
  if (q) {
    const like = `%${q.replace(/[!%_]/g, m => `!${m}`)}%`; // '!' làm ký tự thoát: chạy giống nhau trên MySQL và SQLite
    where.push("(author_name LIKE ? ESCAPE '!' OR author_email LIKE ? ESCAPE '!' OR body LIKE ? ESCAPE '!')");
    params.push(like, like, like);
  }
  const limit = Math.min(1000, Math.max(1, f.limit || 500));
  const rows = await s.all<Row>(`SELECT ${COLS} FROM blog_comments${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT ${limit}`, params);
  return { comments: rows.map(toRecord), counts: countByStatus(countRows) };
}

/** Số bình luận chờ duyệt (số trên menu admin) */
export async function pendingCount(): Promise<number> {
  const r = await (await sql()).get<{ n: number }>("SELECT COUNT(*) n FROM blog_comments WHERE status='pending'");
  return Number(r?.n) || 0;
}

/** Đổi trạng thái (duyệt / ẩn / về chờ duyệt). Trả về bản ghi mới hoặc null nếu không có. */
export async function setCommentStatus(id: string, status: CommentStatus, actor: string, now = Date.now()): Promise<CommentRecord | null> {
  const s = await sql();
  if (status === 'approved') await s.run('UPDATE blog_comments SET status=?, updated_at=?, approved_by=? WHERE id=?', [status, now, actor.slice(0, 150), id]);
  else await s.run('UPDATE blog_comments SET status=?, updated_at=? WHERE id=?', [status, now, id]);
  return getComment(id);
}

/** Sửa nội dung (giữ nguyên trạng thái). */
export async function editComment(id: string, body: string, now = Date.now()): Promise<CommentRecord | null> {
  await (await sql()).run('UPDATE blog_comments SET body=?, updated_at=? WHERE id=?', [body, now, id]);
  return getComment(id);
}

/** Xoá bình luận; xoá bình luận gốc thì xoá luôn các trả lời của nó. Trả về số dòng đã xoá. */
export async function deleteComment(id: string): Promise<number> {
  const s = await sql();
  return s.tx(async t => {
    const n = Number((await t.get<{ n: number }>('SELECT COUNT(*) n FROM blog_comments WHERE id=? OR parent_id=?', [id, id]))?.n) || 0;
    await t.run('DELETE FROM blog_comments WHERE id=? OR parent_id=?', [id, id]);
    return n;
  });
}

/**
 * Quản trị viên trả lời (tên DANAVA, hiện ngay). Chỉ trả lời bình luận gốc (một tầng); trả lời một câu trả lời → gắn vào gốc của nó.
 * Bình luận gốc đang chờ duyệt thì duyệt luôn (trả lời một bình luận ẩn thì không ai thấy). Trả về null nếu không có bình luận gốc.
 */
export async function replyComment(parentId: string, body: string, actor: string, now = Date.now()): Promise<{ reply: CommentRecord; parent: CommentRecord; approvedParent: boolean } | null> {
  const s = await sql();
  let parent = await getComment(parentId);
  if (parent?.parentId) parent = await getComment(parent.parentId);
  if (!parent) return null;
  const root = parent;
  return s.tx(async t => {
    let approvedParent = false;
    if (root.status === 'pending') {
      await t.run("UPDATE blog_comments SET status='approved', updated_at=?, approved_by=? WHERE id=?", [now, actor.slice(0, 150), root.id]);
      approvedParent = true;
    }
    const id = newId(now);
    await t.run(`INSERT INTO blog_comments(${COLS}) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      [id, root.postId, root.id, STAFF_NAME, null, body, 'approved', 1, now, now, actor.slice(0, 150)]);
    const reply = toRecord((await t.get<Row>(`SELECT ${COLS} FROM blog_comments WHERE id=?`, [id]))!);
    const p = toRecord((await t.get<Row>(`SELECT ${COLS} FROM blog_comments WHERE id=?`, [root.id]))!);
    return { reply, parent: p, approvedParent };
  });
}
