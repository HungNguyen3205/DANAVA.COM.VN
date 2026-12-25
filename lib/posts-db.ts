/**
 * Soạn và xuất bản TỪNG bài viết (Quản trị → Bài viết). Chỉ máy chủ.
 *  - Nội dung chính thức vẫn là SiteData.posts (bản nháp / bản công khai trong bảng content): không có nguồn thứ hai.
 *  - post_work: bản TỰ LƯU của người đang gõ + dữ liệu biên tập (brief, nguồn). Không bao giờ ra website công khai.
 *    Tự lưu không đụng bảng content nên không làm người khác bị báo xung đột khi lưu phần khác của website.
 *  - post_versions: các lần Lưu nháp của từng bài. Lần xuất bản xem ở content_revisions (có sẵn).
 *  - post_schedule: bài hẹn giờ (bản chụp lúc hẹn). publishDue() đăng khi đến giờ.
 * Xuất bản một bài chỉ đưa ĐÚNG bài đó lên website; bản nháp khác của website giữ nguyên.
 */
import { createHash, randomUUID } from 'node:crypto';
import { db, getContent, getRevision, getWorkingContent, logAction, writeContent, type Actor, type Sql } from './database.ts';
import { contentError, safeImage, validateContent, RESERVED_POST_SLUGS, POST_SOURCE_URL, type Post, type SiteData } from './content.ts';
import { normalizeContent } from './content-defaults.ts';
import { contentProblem } from './content-check.ts';
import { autoRedirects } from './redirects.ts';
import { autoTranslateOnPublish } from './i18n-auto.ts';
import { blocksOf, linksOf, parseBlocks, safeHref } from './article.ts';
import { POST_KINDS } from './blog-taxonomy.ts';

const U = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
/** Giữ câu lệnh giống migration 15 trong lib/database.ts */
export const POST_TABLES = {
  mysql: [
    `CREATE TABLE IF NOT EXISTS post_work (post_id VARCHAR(100) PRIMARY KEY, json MEDIUMTEXT NULL, brief MEDIUMTEXT NULL, rev INT NOT NULL DEFAULT 0, base VARCHAR(40) NULL, session VARCHAR(40) NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ${U}`,
    `CREATE TABLE IF NOT EXISTS post_versions (id VARCHAR(40) PRIMARY KEY, post_id VARCHAR(100) NOT NULL, json MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, author VARCHAR(150) NULL, INDEX post_versions_post (post_id, created_at)) ${U}`,
    `CREATE TABLE IF NOT EXISTS post_schedule (post_id VARCHAR(100) PRIMARY KEY, json MEDIUMTEXT NOT NULL, run_at BIGINT NOT NULL, status VARCHAR(10) NOT NULL, error VARCHAR(500) NULL, actor_id VARCHAR(64) NULL, actor_name VARCHAR(150) NULL, updated_at BIGINT NOT NULL, INDEX post_schedule_due (status, run_at)) ${U}`,
    `CREATE TABLE IF NOT EXISTS post_audits (id VARCHAR(40) PRIMARY KEY, url VARCHAR(300) NOT NULL, tool VARCHAR(20) NOT NULL, status VARCHAR(10) NOT NULL, requested_at BIGINT NOT NULL, requested_by VARCHAR(150) NULL, started_at BIGINT NULL, finished_at BIGINT NULL, result MEDIUMTEXT NULL, error VARCHAR(500) NULL, INDEX post_audits_url (url, requested_at), INDEX post_audits_status (status, requested_at)) ${U}`
  ],
  sqlite: [
    'CREATE TABLE IF NOT EXISTS post_work (post_id TEXT PRIMARY KEY, json TEXT, brief TEXT, rev INTEGER NOT NULL DEFAULT 0, base TEXT, session TEXT, updated_at INTEGER NOT NULL, updated_by TEXT)',
    'CREATE TABLE IF NOT EXISTS post_versions (id TEXT PRIMARY KEY, post_id TEXT NOT NULL, json TEXT NOT NULL, created_at INTEGER NOT NULL, author TEXT)',
    'CREATE INDEX IF NOT EXISTS post_versions_post ON post_versions(post_id, created_at)',
    'CREATE TABLE IF NOT EXISTS post_schedule (post_id TEXT PRIMARY KEY, json TEXT NOT NULL, run_at INTEGER NOT NULL, status TEXT NOT NULL, error TEXT, actor_id TEXT, actor_name TEXT, updated_at INTEGER NOT NULL)',
    'CREATE TABLE IF NOT EXISTS post_audits (id TEXT PRIMARY KEY, url TEXT NOT NULL, tool TEXT NOT NULL, status TEXT NOT NULL, requested_at INTEGER NOT NULL, requested_by TEXT, started_at INTEGER, finished_at INTEGER, result TEXT, error TEXT)',
    'CREATE INDEX IF NOT EXISTS post_audits_url ON post_audits(url, requested_at)'
  ]
};

export const POST_ID = /^[A-Za-z0-9_-]{2,100}$/;
export const POST_MAX = 200_000;
const BRIEF_MAX = 120_000;
const KEEP_VERSIONS = 30;

/* ------------------------------------------------------------- Làm sạch bài */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// eslint-disable-next-line no-control-regex
const tidy = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b\u2028\u2029\ufeff]/g, '').normalize('NFC').slice(0, max) : '');
const opt = <K extends string, V>(k: K, v: V | undefined | '' | false | null) => (v ? { [k]: v } as Record<K, V> : {});

/** Chỉ giữ các trường của bài viết, đúng kiểu và độ dài. null = không đọc được. */
export function cleanPost(raw: unknown): Post | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const x = raw as Record<string, unknown>;
  if (typeof x.id !== 'string' || !POST_ID.test(x.id)) return null;
  const list = (v: unknown, n: number, max: number) => (Array.isArray(v) ? [...new Set(v.map(i => tidy(i, max).trim()).filter(Boolean))].slice(0, n) : []);
  const date = (v: unknown) => (typeof v === 'string' && DAY.test(v) && !Number.isNaN(Date.parse(v)) ? v : '');
  const image = typeof x.image === 'string' && safeImage(x.image) ? x.image : '';
  const canonical = tidy(x.canonical, 300).trim();
  const tags = list(x.tags, 20, 60);
  return {
    id: x.id, slug: tidy(x.slug, 150), title: tidy(x.title, 250).replace(/\s*\n\s*/g, ' '), category: tidy(x.category, 100) || 'Kiến thức',
    date: date(x.date),
    // Bài cũ giữ nguyên từng ký tự (kể cả ký tự ẩn còn sót từ WordPress): chỉ bài dạng khối mới được làm sạch
    body: x.format === 2 ? tidy(x.body, 60_000) : typeof x.body === 'string' ? x.body.replace(/\r\n?/g, '\n').replace(/\u0000/g, '').slice(0, 60_000) : '', published: x.published === true,
    ...(x.image !== undefined ? { image } : {}),
    ...(x.excerpt !== undefined ? { excerpt: tidy(x.excerpt, 1000) } : {}),
    ...(x.seoTitle !== undefined ? { seoTitle: tidy(x.seoTitle, 300) } : {}),
    ...(x.seoDescription !== undefined ? { seoDescription: tidy(x.seoDescription, 300) } : {}),
    ...(typeof x.source === 'string' ? { source: x.source.slice(0, 500) } : {}),
    ...(typeof x.topicId === 'string' ? { topicId: x.topicId.slice(0, 100) } : {}),
    ...(Array.isArray(x.serviceIds) ? { serviceIds: list(x.serviceIds, 10, 100) } : {}),
    ...(x.tags !== undefined ? { tags } : {}),
    ...opt('authorId', tidy(x.authorId, 100)), ...opt('updated', date(x.updated)),
    ...opt('noindex', x.noindex === true), ...opt('archived', x.archived === true),
    ...opt('kind', typeof x.kind === 'string' && Object.hasOwn(POST_KINDS, x.kind) ? (x.kind as Post['kind']) : undefined),
    ...opt('canonical', canonical),
    ...opt('sourceName', tidy(x.sourceName, 120).replace(/\s+/g, ' ').trim()), ...opt('sourceUrl', tidy(x.sourceUrl, 500).trim()),
    ...(x.format === 2 ? { format: 2 as const } : {})
  };
}

/** Lỗi CHẶN lưu nháp / xuất bản của riêng bài này. null = được. Khuyến nghị biên tập nằm ở lib/post-check.ts. */
export function postProblem(p: Post, others: Post[], publishing: boolean): string | null {
  if (!/^[a-z0-9-]+$/.test(p.slug)) return 'Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang.';
  if (RESERVED_POST_SLUGS.includes(p.slug)) return `Đường dẫn “${p.slug}” đã dành cho trang hệ thống.`;
  const dup = others.find(o => o.id !== p.id && o.slug === p.slug);
  if (dup) return `Đường dẫn “${p.slug}” đang được bài “${dup.title}” sử dụng.`;
  if (p.sourceUrl && (p.sourceUrl.length > 500 || !POST_SOURCE_URL.test(p.sourceUrl))) return 'Link nguồn phải là địa chỉ đầy đủ bắt đầu bằng https:// (hoặc http://).';
  if (p.canonical && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(p.canonical)) return 'Canonical phải là địa chỉ đầy đủ bắt đầu bằng https://.';
  if (p.format === 2) {
    const blocks = parseBlocks(p.body);
    const bad = blocks.find(b => (b.t === 'cta' && b.href && !safeHref(b.href)) || (b.t === 'quote' && b.url && !safeHref(b.url)));
    if (bad) return `Liên kết không hợp lệ trong ${bad.t === 'cta' ? 'khung kêu gọi' : 'trích dẫn'}: chỉ dùng /duong-dan/ hoặc https://…`;
  }
  if (publishing && p.published) {
    if (!p.title.trim()) return 'Bài cần có tiêu đề trước khi xuất bản.';
    if (!blocksOf(p).length) return 'Bài cần có nội dung trước khi xuất bản.';
    if (/(^|[^a-z])(javascript|data|vbscript):/i.test(linksOf(blocksOf(p)).map(l => l.href).join(' '))) return 'Bài có liên kết không an toàn.';
  }
  return null;
}

/** Dấu vân tay của một bài (không phụ thuộc thứ tự trường) để biết người khác đã lưu bài này chưa. */
export function postHash(p: Post | null | undefined): string {
  if (!p) return '';
  const o = p as unknown as Record<string, unknown>;
  return createHash('sha1').update(JSON.stringify(Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => [k, o[k]]))).digest('hex');
}

/* ------------------------------------------------------------------ Bảng */
type WorkRow = { post_id: string; json: string | null; brief: string | null; rev: number; base: string | null; session: string | null; updated_at: number; updated_by: string | null };
type ScheduleRow = { post_id: string; json: string; run_at: number; status: string; error: string | null; actor_id: string | null; actor_name: string | null; updated_at: number };
const read = <T,>(s: string | null | undefined): T | null => { try { return s ? (JSON.parse(s) as T) : null; } catch { return null; } };
const workRow = (s: Sql, id: string, lock = false) => s.get<WorkRow>('SELECT * FROM post_work WHERE post_id=?' + (lock && s.kind === 'mysql' ? ' FOR UPDATE' : ''), [id]);

export type Schedule = { at: number; status: 'cho' | 'dang' | 'loi' | 'xong'; error: string; by: string };
export type PostState = {
  /** Bản nháp chính thức (hoặc bản công khai nếu chưa có nháp); null = bài chưa từng Lưu nháp */
  post: Post | null;
  live: Post | null;
  base: string;
  rev: number;
  work: { post: Post; at: number; by: string; stale: boolean } | null;
  brief: unknown;
  schedule: Schedule | null;
};

const toSchedule = (r?: ScheduleRow): Schedule | null => (r ? { at: Number(r.run_at), status: r.status as Schedule['status'], error: r.error || '', by: r.actor_name || '' } : null);

export async function postState(id: string): Promise<PostState> {
  const s = await db();
  const [working, live, w, sc] = await Promise.all([getWorkingContent(), getContent(), workRow(s, id), s.get<ScheduleRow>('SELECT * FROM post_schedule WHERE post_id=?', [id])]);
  const post = working.data.posts.find(p => p.id === id) || null;
  const base = postHash(post);
  const draft = cleanPost(read(w?.json));
  return {
    post, live: live.data.posts.find(p => p.id === id && p.published) || null, base, rev: Number(w?.rev || 0),
    // stale: bản chính thức đã được người khác lưu sau khi bản tự lưu này bắt đầu
    work: draft ? { post: draft, at: Number(w!.updated_at), by: w!.updated_by || '', stale: (w!.base || '') !== base } : null,
    brief: read(w?.brief), schedule: toSchedule(sc)
  };
}

/** Bài đang viết dở chưa từng Lưu nháp (chưa có trong danh sách bài) + bài đã hẹn giờ. */
export async function pendingPosts() {
  const s = await db();
  const ids = new Set((await getWorkingContent()).data.posts.map(p => p.id));
  const works = (await s.all<WorkRow>('SELECT * FROM post_work WHERE json IS NOT NULL ORDER BY updated_at DESC LIMIT 100'))
    .flatMap(r => { const p = cleanPost(read(r.json)); return p ? [{ id: r.post_id, title: p.title, at: Number(r.updated_at), by: r.updated_by || '', isNew: !ids.has(r.post_id) }] : []; });
  const schedules = (await s.all<ScheduleRow>("SELECT * FROM post_schedule WHERE status<>'xong' ORDER BY run_at")).map(r => ({ id: r.post_id, title: read<Post>(r.json)?.title || '', ...toSchedule(r)! }));
  return { works, schedules };
}

export type Conflict = { conflict: true; by: string; at: number };

/**
 * Tự lưu. rev = số lần lưu mà trình duyệt đang giữ; lệch → có phiên khác vừa lưu bài này, không ghi đè.
 * force: người dùng đã xem cảnh báo và chọn giữ bản của mình.
 */
export async function saveWork(id: string, input: { post: Post | null; brief?: unknown; rev: number; base: string; session: string; force?: boolean }, actor: Actor): Promise<{ rev: number; at: number } | Conflict> {
  const json = input.post ? JSON.stringify(input.post) : null;
  const brief = input.brief === undefined ? undefined : JSON.stringify(input.brief);
  if ((json?.length || 0) > POST_MAX || (brief?.length || 0) > BRIEF_MAX) throw Error('too-large');
  return (await db()).tx(async s => {
    const r = await workRow(s, id, true);
    const rev = Number(r?.rev || 0);
    if (rev !== input.rev && !input.force) {
      // Cùng phiên gửi lại yêu cầu đã ghi thành công (mất phản hồi do mạng) → coi là xong, không báo xung đột
      if (r?.session === input.session) { if (r.json === json) return { rev, at: Number(r.updated_at) }; }
      else return { conflict: true as const, by: r?.updated_by || '', at: Number(r?.updated_at || 0) };
    }
    const at = Date.now(), next = rev + 1, by = actor.name.slice(0, 150);
    if (r) await s.run('UPDATE post_work SET json=?, brief=?, rev=?, base=?, session=?, updated_at=?, updated_by=? WHERE post_id=?', [json, brief === undefined ? r.brief : brief, next, input.base, input.session, at, by, id]);
    else await s.run('INSERT INTO post_work(post_id, json, brief, rev, base, session, updated_at, updated_by) VALUES(?,?,?,?,?,?,?,?)', [id, json, brief ?? null, next, input.base, input.session, at, by]);
    return { rev: next, at };
  });
}

/**
 * Bỏ bản tự lưu sau khi đã lưu chính thức (giữ brief). Trả về số lần lưu mới.
 * Bản tự lưu của phiên KHÁC được giữ nguyên; trả -1 để lần tự lưu sau của phiên này báo xung đột thay vì ghi đè.
 */
async function clearWork(id: string, session: string, actor: Actor) {
  return (await db()).tx(async s => {
    const r = await workRow(s, id, true);
    if (!r) return 0;
    if (r.json && r.session !== session) return -1;
    const next = Number(r.rev) + 1;
    await s.run('UPDATE post_work SET json=NULL, rev=?, session=?, updated_at=?, updated_by=? WHERE post_id=?', [next, session, Date.now(), actor.name.slice(0, 150), id]);
    return next;
  });
}

export type SaveResult =
  | { ok: true; post: Post; base: string; rev: number; warning: string; live: boolean }
  | { ok: false; status: 400 | 409; error: string; conflict?: boolean };

const replace = (d: SiteData, p: Post): SiteData => ({ ...d, posts: d.posts.some(x => x.id === p.id) ? d.posts.map(x => (x.id === p.id ? p : x)) : [p, ...d.posts] });
/** Trường của bài mà bản này chưa biết (bản mới hơn từng ghi) được giữ lại. */
const KNOWN = new Set(['id', 'slug', 'title', 'category', 'date', 'body', 'published', 'image', 'excerpt', 'seoTitle', 'seoDescription', 'source', 'topicId', 'serviceIds', 'tags', 'authorId', 'updated', 'noindex', 'archived', 'kind', 'canonical', 'format', 'sourceName', 'sourceUrl']);
const keepUnknown = (cur: Post | undefined, p: Post): Post => ({ ...Object.fromEntries(Object.entries(cur || {}).filter(([k]) => !KNOWN.has(k))), ...p });
const sameSite = (a: SiteData, b: SiteData) => {
  const strip = ({ redirects: _r, i18n: _i, ...x }: SiteData) => JSON.stringify(x);
  return strip(a) === strip(b);
};

/**
 * Lưu nháp hoặc xuất bản MỘT bài.
 * base: dấu vân tay bản mà người sửa đã mở; khác bản hiện tại → 409, không ghi đè. base = null: bỏ qua (bài hẹn giờ).
 */
export async function savePost(input: { post: Post; base: string | null; mode: 'draft' | 'publish'; session: string; keepNewerDraft?: boolean }, actor: Actor): Promise<SaveResult> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const [working, live] = await Promise.all([getWorkingContent(), getContent()]);
    if (working.revision !== live.revision) continue; // có người vừa lưu giữa hai lần đọc
    const cur = working.data.posts.find(p => p.id === input.post.id);
    const curLive = live.data.posts.find(p => p.id === input.post.id);
    // Điền danh mục / dịch vụ giống lúc kho nội dung đọc ra, để dấu vân tay sau khi lưu khớp với lần mở sau
    const post = normalizeContent({ ...working.data, posts: [keepUnknown(cur, input.post)] }).posts[0];
    const hash = postHash(post);
    const done = postHash(cur) === hash && (input.mode === 'draft' || postHash(curLive) === hash);
    // Gửi lại đúng yêu cầu đã thành công → trả kết quả cũ, không tạo thêm bản ghi
    if (done) return { ok: true, post, base: hash, rev: await clearWork(post.id, input.session, actor), warning: '', live: !!curLive?.published };
    if (input.base !== null && postHash(cur) !== input.base) return { ok: false, status: 409, conflict: true, error: 'Bài này vừa được lưu ở phiên khác. Nội dung của bạn vẫn còn trong khung soạn.' };

    const publishing = input.mode === 'publish';
    const problem = postProblem(post, [...working.data.posts, ...(publishing ? live.data.posts : [])], publishing);
    if (problem) return { ok: false, status: 400, error: problem };

    // Bài hẹn giờ mà bản nháp đã được sửa tiếp sau khi hẹn: giữ bản nháp mới, chỉ cập nhật trạng thái công khai
    const draftPost = input.keepNewerDraft && cur ? { ...cur, published: post.published, date: post.date } : post;
    const nextWorking = replace(working.data, draftPost);
    let next: number | null, warning = '';
    if (!publishing) {
      const bad = contentProblem(nextWorking) || (validateContent(nextWorking) ? '' : contentError(nextWorking) || 'Nội dung không đúng cấu trúc.');
      if (bad) return { ok: false, status: 400, error: bad };
      next = await writeContent(nextWorking, working.revision, { draftOnly: true, actor, note: `Bài: ${post.title}`.slice(0, 300) });
    } else {
      const target = replace(live.data, post);
      const auto = await autoTranslateOnPublish(live.data, target).catch(() => null);
      const site = { ...(auto?.data || target) };
      site.redirects = autoRedirects(live.data, site);
      const bad = contentProblem(site) || (validateContent(site) ? '' : contentError(site) || 'Nội dung không đúng cấu trúc.');
      if (bad) return { ok: false, status: 400, error: bad };
      // Bản nháp chung giữ nguyên phần khác; nhận thêm chuyển hướng và bản dịch vừa tạo
      const draft: SiteData = {
        ...nextWorking,
        redirects: [...(nextWorking.redirects || []), ...(site.redirects || []).filter(r => !(nextWorking.redirects || []).some(x => x.from === r.from))]
          .filter(r => r.from !== `/blogs/${post.slug}/`),
        ...(site.i18n ? { i18n: Object.fromEntries(Object.entries(site.i18n).map(([loc, tr]) => [loc, { ...tr, ...((nextWorking.i18n as Record<string, object> | undefined)?.[loc] || {}) }])) as SiteData['i18n'] } : {})
      };
      const other = working.hasDraft && !sameSite(draft, site) && validateContent(draft) ? draft : null;
      next = await writeContent(site, working.revision, { actor, note: `Bài: ${post.title}`.slice(0, 300), keepDraft: other });
      if (post.topicId && !(live.data.topics || []).some(t => t.id === post.topicId)) warning = 'Danh mục của bài chưa được xuất bản nên bài tạm hiện nhãn chuyên mục. Xuất bản danh mục ở Bài viết → Danh mục.';
    }
    if (next === null) continue; // mã chỉnh sửa vừa đổi: đọc lại và kiểm tra lại đúng bài này
    const s = await db();
    if (!publishing) {
      await s.run('INSERT INTO post_versions(id, post_id, json, created_at, author) VALUES(?,?,?,?,?)', ['v_' + randomUUID().replace(/-/g, ''), post.id, JSON.stringify(post), Date.now(), actor.name.slice(0, 150)]);
      const extra = await s.all<{ id: string }>(`SELECT id FROM post_versions WHERE post_id=? ORDER BY created_at DESC LIMIT 100 OFFSET ${KEEP_VERSIONS}`, [post.id]);
      for (const x of extra) await s.run('DELETE FROM post_versions WHERE id=?', [x.id]);
    } else {
      (globalThis as { __danavaRedirects?: unknown }).__danavaRedirects = undefined; // proxy.ts đọc lại bảng chuyển hướng
    }
    await logAction(actor, publishing ? (post.published ? 'xuat-ban-bai' : 'go-bai') : 'luu-nhap-bai', post.title.slice(0, 200), `/blogs/${post.slug}/`);
    const keepWork = input.keepNewerDraft;
    return { ok: true, post: draftPost, base: postHash(draftPost), rev: keepWork ? 0 : await clearWork(post.id, input.session, actor), warning, live: publishing ? post.published : !!curLive?.published };
  }
  return { ok: false, status: 409, error: 'Website đang được nhiều người lưu cùng lúc. Nội dung của bạn vẫn còn, hãy bấm lưu lại.' };
}

/* --------------------------------------------------------------- Phiên bản */
export type PostVersion = { id: string; at: number; by: string; kind: 'nhap' | 'cong-khai'; title: string };
/** Các lần Lưu nháp + các lần xuất bản có đổi bài này, mới nhất trước. */
export async function postVersions(id: string): Promise<PostVersion[]> {
  const s = await db();
  const drafts = (await s.all<{ id: string; json: string; created_at: number; author: string | null }>('SELECT id, json, created_at, author FROM post_versions WHERE post_id=? ORDER BY created_at DESC LIMIT 50', [id]))
    .map((r): PostVersion => ({ id: r.id, at: Number(r.created_at), by: r.author || '', kind: 'nhap', title: read<Post>(r.json)?.title || '' }));
  const revs = await s.all<{ id: string; json: string; created_at: number; author_name: string | null }>('SELECT id, json, created_at, author_name FROM content_revisions ORDER BY created_at DESC LIMIT 25');
  const found = revs.map(r => ({ r, p: read<SiteData>(r.json)?.posts?.find(p => p.id === id) }));
  const lives = found.filter((x, i) => x.p && postHash(x.p) !== postHash(found[i + 1]?.p)).map((x): PostVersion => ({ id: 'r:' + x.r.id, at: Number(x.r.created_at), by: x.r.author_name || '', kind: 'cong-khai', title: x.p!.title }));
  return [...drafts, ...lives].sort((a, b) => b.at - a.at);
}
export async function postVersion(id: string, version: string): Promise<Post | null> {
  if (version.startsWith('r:')) return cleanPost((await getRevision(version.slice(2)))?.data.posts.find(p => p.id === id));
  const r = await (await db()).get<{ json: string }>('SELECT json FROM post_versions WHERE id=? AND post_id=?', [version, id]);
  return cleanPost(read(r?.json));
}

/* ---------------------------------------------------------------- Hẹn giờ */
const vnDay = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 10);

export async function schedulePost(post: Post, at: number, actor: Actor): Promise<string | null> {
  const working = (await getWorkingContent()).data;
  const problem = postProblem({ ...post, published: true }, working.posts, true);
  if (problem) return problem;
  await (await db()).tx(async s => {
    await s.run('DELETE FROM post_schedule WHERE post_id=?', [post.id]);
    await s.run('INSERT INTO post_schedule(post_id, json, run_at, status, error, actor_id, actor_name, updated_at) VALUES(?,?,?,?,NULL,?,?,?)', [post.id, JSON.stringify(post), at, 'cho', actor.id, actor.name.slice(0, 150), Date.now()]);
  });
  await logAction(actor, 'hen-gio-bai', post.title.slice(0, 200), new Date(at).toISOString());
  return null;
}
export async function unschedulePost(id: string, actor: Actor) {
  await (await db()).run("DELETE FROM post_schedule WHERE post_id=? AND status<>'dang'", [id]);
  await logAction(actor, 'bo-hen-gio-bai', id);
}

const STUCK_MS = 5 * 60_000;
/**
 * Cron ngoài có đang thật sự gọi tới không (ghi nhận trong 20 phút gần nhất, bảng attempts có sẵn).
 * Nút Hẹn giờ chỉ hiện khi có, vì hosting cho website ngủ khi vắng khách thì bộ hẹn giờ trong máy chủ không đủ tin cậy.
 */
const BEAT = 'cron:publish-posts';
export async function cronBeat(now = Date.now()) {
  await (await db()).tx(async s => { await s.run('DELETE FROM attempts WHERE id=?', [BEAT]); await s.run('INSERT INTO attempts(id,count,until) VALUES(?,1,?)', [BEAT, now + 20 * 60_000]); });
}
export async function cronAlive(now = Date.now()) {
  return Number((await (await db()).get<{ until: number }>('SELECT until FROM attempts WHERE id=?', [BEAT]))?.until || 0) > now;
}
/** Đăng các bài đã đến giờ. Nhiều tiến trình gọi cùng lúc vẫn an toàn: mỗi bài chỉ một tiến trình nhận được. */
export async function publishDue(now = Date.now()): Promise<{ done: number; failed: number }> {
  const s = await db();
  const due = await s.all<{ post_id: string }>("SELECT post_id FROM post_schedule WHERE (status='cho' AND run_at<=?) OR (status='dang' AND updated_at<?) ORDER BY run_at LIMIT 10", [now, now - STUCK_MS]);
  let done = 0, failed = 0;
  for (const { post_id } of due) {
    const row = await s.tx(async t => {
      const r = await t.get<ScheduleRow>('SELECT * FROM post_schedule WHERE post_id=?' + (t.kind === 'mysql' ? ' FOR UPDATE' : ''), [post_id]);
      if (!r || !((r.status === 'cho' && Number(r.run_at) <= now) || (r.status === 'dang' && Number(r.updated_at) < now - STUCK_MS))) return null;
      await t.run("UPDATE post_schedule SET status='dang', updated_at=? WHERE post_id=?", [Date.now(), post_id]);
      return r;
    });
    if (!row) continue;
    const snap = cleanPost(read(row.json));
    const actor: Actor = { id: row.actor_id || 'system', name: `${row.actor_name || 'Hệ thống'} (hẹn giờ)` };
    let error = 'Không đọc được bài đã hẹn.';
    if (snap) {
      try {
        const cur = (await getWorkingContent()).data.posts.find(p => p.id === post_id);
        const live = (await getContent()).data.posts.find(p => p.id === post_id && p.published);
        const r = await savePost({
          // Bài lên lần đầu: ngày đăng là ngày thật sự lên website (giờ Việt Nam)
          post: { ...snap, published: true, archived: undefined, date: live ? snap.date : vnDay(Number(row.run_at)) },
          base: null, mode: 'publish', session: 'schedule', keepNewerDraft: !!cur && postHash(cur) !== postHash(keepUnknown(cur, snap))
        }, actor);
        error = r.ok ? '' : r.error;
      } catch { error = 'Máy chủ gặp lỗi khi đăng bài.'; }
    }
    await s.run('UPDATE post_schedule SET status=?, error=?, updated_at=? WHERE post_id=?', [error ? 'loi' : 'xong', error.slice(0, 500) || null, Date.now(), post_id]);
    if (error) failed++; else done++;
  }
  return { done, failed };
}

/** Bộ hẹn giờ chạy trong máy chủ: 30 giây một lần (instrumentation.ts). Hosting cho website ngủ thì cần thêm cron gọi /api/cron/publish-posts/. */
export function startPostScheduler() {
  const g = globalThis as { __danavaPostTimer?: ReturnType<typeof setInterval>; __danavaPostBusy?: boolean };
  if (g.__danavaPostTimer) return;
  g.__danavaPostTimer = setInterval(() => {
    if (g.__danavaPostBusy) return;
    g.__danavaPostBusy = true;
    publishDue().catch(() => {}).finally(() => { g.__danavaPostBusy = false; });
  }, 30_000);
  g.__danavaPostTimer.unref?.();
}
