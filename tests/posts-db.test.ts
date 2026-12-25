import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-posts-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST; delete process.env.GEMINI_API_KEY;
const { closeDb, getContent, getWorkingContent, writeContent } = await import('../lib/database.ts');
const { cleanPost, pendingPosts, postHash, postState, postVersion, postVersions, publishDue, savePost, saveWork, schedulePost, POST_TABLES } = await import('../lib/posts-db.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const A = { id: 'u1', name: 'An' }, B = { id: 'u2', name: 'Bình' };
const fresh = (id: string, o: object = {}) => cleanPost({ id, slug: `bai-${id}`, title: `Bài ${id}`, category: 'Kiến thức', date: '2026-12-19', body: 'Nội dung', published: false, format: 2, ...o })!;
const live = async (id: string) => (await getContent()).data.posts.find(p => p.id === id);
const draft = async (id: string) => (await getWorkingContent()).data.posts.find(p => p.id === id);

test('tự lưu: không đụng bản nháp chung, phát hiện hai phiên, gửi lại không lỗi', async () => {
  const rev0 = (await getWorkingContent()).revision;
  const p = fresh('tu-luu');
  const r1 = await saveWork(p.id, { post: p, brief: { topic: 'x' }, rev: 0, base: '', session: 's1' }, A);
  assert.ok('rev' in r1 && r1.rev === 1);
  // mất phản hồi, gửi lại đúng yêu cầu cũ
  assert.deepEqual(await saveWork(p.id, { post: p, rev: 0, base: '', session: 's1' }, A), r1);
  // phiên khác còn giữ bản cũ → báo, không ghi đè
  const c = await saveWork(p.id, { post: { ...p, body: 'đè' }, rev: 0, base: '', session: 's2' }, B);
  assert.ok('conflict' in c && c.by === 'An');
  const s = await postState(p.id);
  assert.equal(s.post, null); assert.equal(s.work?.post.body, 'Nội dung'); assert.deepEqual(s.brief, { topic: 'x' });
  assert.equal((await getWorkingContent()).revision, rev0, 'tự lưu không làm đổi mã chỉnh sửa của website');
  assert.equal((await pendingPosts()).works[0].isNew, true);
});

test('lưu nháp rồi xuất bản một bài: đúng bài đó, giữ nháp khác, gửi lặp không tạo trùng', async () => {
  // Người khác đang có bản nháp chung chưa xuất bản
  const w = await getWorkingContent();
  await writeContent({ ...w.data, headline: 'NHÁP KHÁC' }, w.revision, { draftOnly: true, actor: B });
  const p = fresh('mot-bai');
  const s = await savePost({ post: p, base: '', mode: 'draft', session: 's1' }, A);
  assert.ok(s.ok);
  assert.equal(await live(p.id), undefined, 'nháp không ra công khai');
  assert.ok((await savePost({ post: p, base: '', mode: 'draft', session: 's1' }, A)).ok);
  assert.equal((await getWorkingContent()).data.posts.filter(x => x.id === p.id).length, 1);
  const n = (await getContent()).data.posts.length;
  const pub = await savePost({ post: { ...p, published: true }, base: s.base, mode: 'publish', session: 's1' }, A);
  assert.ok(pub.ok);
  assert.equal((await live(p.id))?.published, true);
  assert.equal((await getContent()).data.posts.length, n + 1);
  assert.notEqual((await getContent()).data.headline, 'NHÁP KHÁC', 'không kéo theo bản nháp khác lên website');
  assert.equal((await getWorkingContent()).data.headline, 'NHÁP KHÁC', 'bản nháp khác vẫn còn');
  // đổi đường dẫn bài đang công khai → chuyển hướng 301, còn trong cả bản nháp
  const move = await savePost({ post: { ...p, published: true, slug: 'duong-dan-moi' }, base: pub.base, mode: 'publish', session: 's1' }, A);
  assert.ok(move.ok);
  for (const d of [(await getContent()).data, (await getWorkingContent()).data]) assert.ok(d.redirects?.some(r => r.from === '/blogs/bai-mot-bai/' && r.to === '/blogs/duong-dan-moi/'));
  // base cũ → 409, không ghi đè
  const old = await savePost({ post: { ...p, title: 'đè' }, base: s.base, mode: 'draft', session: 's2' }, B);
  assert.ok(!old.ok && old.status === 409);
  assert.equal((await postVersions(p.id)).some(v => v.kind === 'cong-khai'), true);
  const v = (await postVersions(p.id)).find(x => x.kind === 'nhap')!;
  assert.equal((await postVersion(p.id, v.id))?.title, p.title);
});

test('sửa bài cũ không mất trường và không đổi đường dẫn', async () => {
  const o = (await draft('cong-nang-luong'))!;
  const c = cleanPost(JSON.parse(JSON.stringify(o)))!;
  assert.deepEqual(c, o, 'đọc rồi ghi lại không đổi gì');
  const s = await savePost({ post: { ...c, tags: ['Yoga'] }, base: postHash(o), mode: 'draft', session: 's' }, A);
  assert.ok(s.ok);
  assert.deepEqual(await draft('cong-nang-luong'), { ...o, tags: ['Yoga'] });
  assert.equal((await live('cong-nang-luong'))?.tags, undefined, 'bản công khai chưa đổi');
});

test('mọi bài có sẵn đi qua bộ làm sạch không mất gì', async () => {
  for (const p of (await getContent()).data.posts) assert.deepEqual(cleanPost(JSON.parse(JSON.stringify(p))), JSON.parse(JSON.stringify(p)), p.slug);
});

test('chặn đường dẫn trùng, liên kết độc và ký tự điều khiển', async () => {
  const dup = await savePost({ post: fresh('trung', { slug: 'cong-nang-luong' }), base: '', mode: 'draft', session: 's' }, A);
  assert.ok(!dup.ok && /đang được bài/.test(dup.error));
  const cta = await savePost({ post: fresh('doc', { body: ':::cta-demo\ntieu-de: a\nmo-ta: b\nnut: c\nlink: javascript:alert(1)\n:::' }), base: '', mode: 'draft', session: 's' }, A);
  assert.ok(!cta.ok && /không hợp lệ/.test(cta.error));
  assert.equal(cleanPost({ id: 'a1', title: 'a\u0000b\u200bc', body: 'x\r\ny', image: 'https://evil/x.png' })!.title, 'abc');
  assert.equal(cleanPost({ id: '../x' }), null);
});

test('nguồn bài viết: lưu tên + link http(s), chặn link lạ, bài cũ không có nguồn vẫn lưu được', async () => {
  const ok = await savePost({ post: fresh('co-nguon', { sourceName: '  Danang   FantastiCity ', sourceUrl: 'https://www.facebook.com/danangfantasticity' }), base: '', mode: 'draft', session: 's' }, A);
  assert.ok(ok.ok);
  const d = await draft('co-nguon');
  assert.equal(d?.sourceName, 'Danang FantastiCity'); assert.equal(d?.sourceUrl, 'https://www.facebook.com/danangfantasticity');
  const bad = await savePost({ post: fresh('nguon-xau', { sourceName: 'X', sourceUrl: 'javascript:alert(1)' }), base: '', mode: 'draft', session: 's' }, A);
  assert.ok(!bad.ok && /Link nguồn/.test(bad.error));
  assert.equal('sourceName' in fresh('khong-nguon', { sourceName: '', sourceUrl: '' }), false, 'trống thì không ghi trường');
});

test('hẹn giờ: chưa đến giờ không đăng, đến giờ đăng một lần, ngày theo giờ Việt Nam, giữ nháp sửa sau', async () => {
  const p = fresh('hen-gio');
  const s = await savePost({ post: p, base: '', mode: 'draft', session: 's' }, A);
  assert.ok(s.ok);
  const at = Date.parse('2026-12-31T18:30:00Z'); // 01:30 ngày 01/01/2027 giờ Việt Nam
  assert.equal(await schedulePost(p, at, A), null);
  assert.deepEqual(await publishDue(at - 1000), { done: 0, failed: 0 });
  assert.equal(await live(p.id), undefined);
  assert.ok((await savePost({ post: { ...p, body: 'Sửa sau khi hẹn' }, base: s.base, mode: 'draft', session: 's' }, A)).ok);
  assert.deepEqual(await publishDue(at + 1), { done: 1, failed: 0 });
  assert.equal((await live(p.id))?.body, 'Nội dung', 'đăng đúng bản đã hẹn');
  assert.equal((await live(p.id))?.date, '2027-01-01');
  assert.equal((await draft(p.id))?.body, 'Sửa sau khi hẹn');
  assert.deepEqual(await publishDue(at + 2), { done: 0, failed: 0 });
});

test('câu lệnh tạo bảng trong migration giống lib/posts-db.ts', () => {
  const src = readFileSync(new URL('../lib/database.ts', import.meta.url), 'utf8');
  for (const q of [...POST_TABLES.sqlite, ...POST_TABLES.mysql.map(x => x.replace(/ ENGINE=.*/, ''))]) assert.ok(src.includes(q), q.slice(0, 60));
});
