/**
 * Thả cảm xúc cho bài blog (phần thuần, dùng được ở cả trình duyệt lẫn máy chủ — không import node:*).
 * Mỗi khách một cảm xúc cho mỗi bài; bấm lại đúng cảm xúc đang chọn = bỏ. Phần lưu trữ: lib/post-reactions-db.ts.
 */
export const REACTIONS = ['like', 'love', 'useful', 'wow'] as const;
export type Reaction = (typeof REACTIONS)[number];
export type ReactionCounts = Record<Reaction, number> & { total: number };

/** Biểu tượng hiển thị (chữ cái emoji, không phải ảnh) */
export const REACTION_EMOJI: Record<Reaction, string> = { like: '👍', love: '❤️', useful: '💡', wow: '😮' };

export const isReaction = (v: unknown): v is Reaction => typeof v === 'string' && (REACTIONS as readonly string[]).includes(v);
/** Đường dẫn bài viết: cùng quy tắc với lib/content.ts (a-z, 0-9, gạch ngang; tối đa 150 ký tự) */
export const isPostSlug = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 150 && /^[a-z0-9-]+$/.test(v);
/** Mã khách ẩn danh do trình duyệt tự sinh (crypto.randomUUID) */
export const isVisitorId = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

export function emptyCounts(): ReactionCounts {
  return { like: 0, love: 0, useful: 0, wow: 0, total: 0 };
}

/** Gom các dòng GROUP BY reaction thành bộ đếm (bỏ qua giá trị lạ trong database). */
export function countsFromRows(rows: { reaction: string; n: number | string }[]): ReactionCounts {
  const c = emptyCounts();
  for (const r of rows) if (isReaction(r.reaction)) c[r.reaction] += Math.max(0, Number(r.n) || 0);
  c.total = REACTIONS.reduce((s, k) => s + c[k], 0);
  return c;
}

/** Cảm xúc mới khi khách bấm `pick` lúc đang có `mine`: bấm lại đúng cái đang chọn = bỏ (null). */
export const nextReaction = (mine: Reaction | null, pick: Reaction): Reaction | null => (mine === pick ? null : pick);

/** Bộ đếm sau khi đổi cảm xúc từ prev → next (cập nhật lạc quan ở giao diện; không bao giờ âm). */
export function applyReaction(counts: ReactionCounts, prev: Reaction | null, next: Reaction | null): ReactionCounts {
  const c = { ...counts };
  if (prev === next) return c;
  if (prev) c[prev] = Math.max(0, c[prev] - 1);
  if (next) c[next] += 1;
  c.total = REACTIONS.reduce((s, k) => s + c[k], 0);
  return c;
}

/** Kiểm tra thân yêu cầu POST /api/blog/reactions/: { slug, visitor, reaction: 'like'|…|null } */
export function parseReactionBody(v: unknown): { slug: string; visitor: string; reaction: Reaction | null } | null {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const o = v as Record<string, unknown>;
  if (!isPostSlug(o.slug) || !isVisitorId(o.visitor)) return null;
  if (o.reaction !== null && !isReaction(o.reaction)) return null;
  return { slug: o.slug, visitor: o.visitor.toLowerCase(), reaction: o.reaction };
}

/** Đường dẫn bài viết trong bảng visits → slug (bỏ tiền tố ngôn ngữ /en, /ja và dấu / cuối). Không phải trang bài → ''. */
export function blogSlugOfPath(path: string): string {
  const m = /^(?:\/(?:en|ja))?\/blogs\/([a-z0-9-]{1,150})\/?$/.exec(path || '');
  return m ? m[1] : '';
}

/** Mã bài (ổn định khi đổi đường dẫn) của bài ĐÃ ĐĂNG có slug này; nháp / bài lưu trữ / không có → ''. */
export function publishedPostId(posts: readonly { id: string; slug: string; published: boolean; archived?: boolean }[], slug: string): string {
  if (!isPostSlug(slug)) return '';
  const p = posts.find(x => x.slug === slug);
  return p && p.published && !p.archived ? p.id : '';
}
