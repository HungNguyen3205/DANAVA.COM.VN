import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-reactions-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb, db, migrationStatus } = await import('../lib/database.ts');
const R = await import('../lib/post-reactions.ts');
const D = await import('../lib/post-reactions-db.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const V1 = '3f2b8c1e-7a4d-4e2f-9b6a-1c2d3e4f5a6b';
const V2 = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';

test('bấm cảm xúc: bấm lại đúng cái đang chọn là bỏ, chọn cái khác là đổi', () => {
  assert.equal(R.nextReaction(null, 'like'), 'like');
  assert.equal(R.nextReaction('like', 'like'), null);
  assert.equal(R.nextReaction('like', 'love'), 'love');
  let c = R.emptyCounts();
  c = R.applyReaction(c, null, 'like');
  assert.deepEqual(c, { like: 1, love: 0, useful: 0, wow: 0, total: 1 });
  c = R.applyReaction(c, 'like', 'wow');
  assert.deepEqual(c, { like: 0, love: 0, useful: 0, wow: 1, total: 1 });
  c = R.applyReaction(c, 'wow', null);
  assert.equal(c.total, 0);
  assert.equal(R.applyReaction(R.emptyCounts(), 'like', null).like, 0, 'không bao giờ âm');
  assert.deepEqual(R.countsFromRows([{ reaction: 'like', n: '3' }, { reaction: 'love', n: 2 }, { reaction: 'hack', n: 9 }]), { like: 3, love: 2, useful: 0, wow: 0, total: 5 });
});

test('kiểm tra dữ liệu gửi lên: slug, mã khách, loại cảm xúc', () => {
  assert.deepEqual(R.parseReactionBody({ slug: 'bai-viet-1', visitor: V1.toUpperCase(), reaction: 'like' }), { slug: 'bai-viet-1', visitor: V1, reaction: 'like' });
  assert.deepEqual(R.parseReactionBody({ slug: 'bai-viet-1', visitor: V1, reaction: null }), { slug: 'bai-viet-1', visitor: V1, reaction: null });
  for (const bad of [null, [], 'x', { slug: '../etc', visitor: V1, reaction: 'like' }, { slug: 'Bai-Viet', visitor: V1, reaction: 'like' }, { slug: 'a'.repeat(151), visitor: V1, reaction: 'like' },
    { slug: 'ok', visitor: 'khong-phai-uuid', reaction: 'like' }, { slug: 'ok', visitor: V1, reaction: 'angry' }, { slug: 'ok', visitor: V1 }]) {
    assert.equal(R.parseReactionBody(bad), null, JSON.stringify(bad));
  }
  const posts = [{ id: 'p1', slug: 'da-dang', published: true }, { id: 'p2', slug: 'ban-nhap', published: false }, { id: 'p3', slug: 'luu-tru', published: true, archived: true }];
  assert.equal(R.publishedPostId(posts, 'da-dang'), 'p1');
  assert.equal(R.publishedPostId(posts, 'ban-nhap'), '', 'bài nháp không nhận cảm xúc');
  assert.equal(R.publishedPostId(posts, 'luu-tru'), '', 'bài lưu trữ không nhận cảm xúc');
  assert.equal(R.publishedPostId(posts, 'khong-co'), '');
  assert.equal(R.publishedPostId(posts, 'DA-DANG'), '');
});

test('đường dẫn trong bảng visits → slug bài (có / không dấu / cuối, /en, /ja)', () => {
  assert.equal(R.blogSlugOfPath('/blogs/abc-1'), 'abc-1');
  assert.equal(R.blogSlugOfPath('/blogs/abc-1/'), 'abc-1');
  assert.equal(R.blogSlugOfPath('/en/blogs/abc-1/'), 'abc-1');
  assert.equal(R.blogSlugOfPath('/ja/blogs/abc-1'), 'abc-1');
  assert.equal(R.blogSlugOfPath('/blogs/'), '');
  assert.equal(R.blogSlugOfPath('/blogs/doc/abc'), '');
  assert.equal(R.blogSlugOfPath('/fr/blogs/abc'), '');
});

test('migration tạo bảng post_reactions; mỗi khách một cảm xúc mỗi bài, chỉ lưu mã băm', async () => {
  const status = await migrationStatus();
  assert.ok(status.applied.some(m => m.version === 20 && m.name === 'cam-xuc-bai-viet'));
  const k1 = D.visitorKey(V1), k2 = D.visitorKey(V2);
  assert.match(k1, /^[0-9a-f]{64}$/);
  assert.notEqual(k1, k2);
  assert.equal(D.visitorKey(V1.toUpperCase()), k1);
  assert.ok(!k1.includes(V1.replace(/-/g, '')));

  let out = await D.setReaction('post-a', k1, 'like');
  assert.deepEqual(out, { counts: { like: 1, love: 0, useful: 0, wow: 0, total: 1 }, mine: 'like' });
  out = await D.setReaction('post-a', k1, 'like');
  assert.equal(out.counts.total, 1, 'bấm lại cùng khách không cộng thêm');
  out = await D.setReaction('post-a', k1, 'love');
  assert.deepEqual(out, { counts: { like: 0, love: 1, useful: 0, wow: 0, total: 1 }, mine: 'love' });
  out = await D.setReaction('post-a', k2, 'like');
  assert.equal(out.counts.total, 2);
  assert.equal(out.mine, 'like');
  await D.setReaction('post-b', k1, 'wow');
  assert.equal((await D.reactionCounts('post-a')).total, 2, 'bài khác không ảnh hưởng');
  out = await D.setReaction('post-a', k1, null);
  assert.deepEqual(out, { counts: { like: 1, love: 0, useful: 0, wow: 0, total: 1 }, mine: null });
  assert.equal(await D.myReaction('post-a', k2), 'like');
  assert.equal(await D.myReaction('post-a', k1), null);

  const rows = await (await db()).all<Record<string, unknown>>('SELECT * FROM post_reactions');
  assert.deepEqual(Object.keys(rows[0]).sort(), ['created_at', 'post_id', 'reaction', 'updated_at', 'visitor'], 'không có cột IP / trình duyệt');
  assert.ok(rows.every(r => r.visitor !== V1 && r.visitor !== V2));
});

test('lượt xem bài đếm từ bảng visits, gộp mọi biến thể đường dẫn, có bộ nhớ đệm', async () => {
  const sql = await db();
  const now = Date.now();
  const paths = ['/blogs/bai-a', '/blogs/bai-a/', '/en/blogs/bai-a', '/blogs/bai-b/', '/blogs/', '/gioi-thieu/'];
  for (const [i, p] of paths.entries()) await sql.run('INSERT INTO visits(id,visitor,session,path,source,started,last,seconds) VALUES(?,?,?,?,?,?,?,0)', [`v${i}`, 'x', 's', p, 'direct', now, now]);
  D.resetBlogViewsCache();
  assert.equal(await D.blogViews('bai-a', now), 3);
  assert.equal(await D.blogViews('bai-b', now), 1);
  assert.equal(await D.blogViews('chua-co-ai-xem', now), 0);
  await sql.run('INSERT INTO visits(id,visitor,session,path,source,started,last,seconds) VALUES(?,?,?,?,?,?,?,0)', ['v99', 'x', 's', '/blogs/bai-a/', 'direct', now, now]);
  assert.equal(await D.blogViews('bai-a', now + 1000), 3, 'trong 5 phút dùng số đã đệm');
  assert.equal(await D.blogViews('bai-a', now + 6 * 60_000), 4, 'hết hạn thì đọc lại');
});
