/** Kiểm tra luồng blog bằng HTTP với database SQLite tạm, không chạm dữ liệu production. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const directory = await mkdtemp(join(tmpdir(), 'danava-blog-http-'));
const password = process.env.DANAVA_QA_PASSWORD || randomBytes(24).toString('hex');
const salt = randomBytes(16).toString('hex');
const hash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
const base = 'http://127.0.0.1:4191';
let server, logs = '', cookie = '', csrf = '';

async function start() {
  const args = process.argv.includes('--dev') ? ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '4191'] : ['server.cjs'];
  server = spawn(process.execPath, args, {
    env: { ...process.env, DANAVA_DATA_DIR: directory, DANAVA_DB_HOST: '', GEMINI_API_KEY: '', ANTHROPIC_API_KEY: '', DANAVA_ADMIN_PASSWORD_HASH: hash, DANAVA_HOSTNAME: '127.0.0.1', PORT: '4191', SITE_URL: base },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  server.stdout.on('data', value => { logs += value; });
  server.stderr.on('data', value => { logs += value; });
  for (let n = 0; n < 100; n++) {
    try { if ((await fetch(base + '/api/admin/session/', { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
    if (server.exitCode !== null) break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw Error('Không khởi động được máy kiểm tra: ' + logs.slice(-2000));
}
async function stop() {
  if (server && server.exitCode === null) await new Promise(resolve => {
    const child = server, timer = setTimeout(() => child.kill('SIGKILL'), 3000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
    child.kill('SIGTERM');
  });
}
const request = (path, options = {}, auth = true) => fetch(base + path, {
  ...options, signal: AbortSignal.timeout(30_000),
  headers: { ...(auth && cookie ? { cookie } : {}), ...(options.method ? { origin: base } : {}), ...options.headers }
});
async function put(path, data, { method = 'PUT', token = true } = {}) {
  return request(path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { 'x-csrf-token': csrf } : {}) }, body: JSON.stringify(data) });
}
async function read(path) { const response = await request(path); assert.equal(response.status, 200, path); return response.json(); }
async function ok(response) { const value = await response.json(); assert.equal(response.status, 200, JSON.stringify(value)); return value; }
async function login() {
  const response = await request('/api/admin/session/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) }, false);
  assert.equal(response.status, 200);
  cookie = response.headers.get('set-cookie').split(';')[0];
  csrf = (await response.json()).csrf;
}

try {
  await start();
  assert.equal((await request('/api/admin/blog-layout/')).status, 401);
  await login();
  console.log('Đã đăng nhập máy kiểm tra cục bộ; kiểm tra lưu/xuất bản bố cục.');
  let config = await read('/api/admin/blog-layout/');
  assert.equal(config.layout.mode, 'magazine');
  assert.equal((await put('/api/admin/blog-layout/', { mode: 'draft', layout: {}, revision: config.revision }, { token: false })).status, 403);
  assert.equal((await put('/api/admin/blog-layout/', { mode: 'publish', layout: { columns: 100 }, revision: config.revision })).status, 400);

  const original = await read('/api/admin/content/');
  const other = structuredClone(original.data);
  other.headline = 'DRAFT_ONLY_HEADLINE_BLOG_TEST';
  other.posts.push({ id: 'unrelated-draft-grid', slug: 'unrelated-draft-grid', title: 'DRAFT_ONLY_POST_GRID', category: 'Kiểm thử', date: '2026-12-21', body: 'Nội dung chưa duyệt', published: true });
  await ok(await put('/api/admin/content/', { data: other, revision: original.revision, mode: 'draft' }));

  config = await read('/api/admin/blog-layout/');
  const layout = { ...config.layout, mode: 'grid', columns: 4, gap: 'airy', imageRatio: '4-3', showDate: false };
  config = await ok(await put('/api/admin/blog-layout/', { mode: 'draft', layout, revision: config.revision }));
  let html = await request('/blogs/', {}, false).then(r => r.text());
  assert.ok(html.includes('data-blog-layout="magazine"'), 'lưu nháp không thay giao diện công khai');
  const stale = config.revision;
  config = await ok(await put('/api/admin/blog-layout/', { mode: 'publish', layout, revision: config.revision }));
  assert.equal((await put('/api/admin/blog-layout/', { mode: 'publish', layout, revision: stale })).status, 409);
  html = await request('/blogs/', {}, false).then(r => r.text());
  assert.ok(html.includes('data-blog-layout="grid"'));
  assert.ok(html.includes('--blog-columns:4'));
  assert.ok(html.includes('data-blog-date="false"'));
  assert.ok(!html.includes('href="/blogs/unrelated-draft-grid/"'));
  const live = await read('/api/admin/content/?published=1');
  assert.equal(live.data.headline, original.data.headline);
  assert.ok(!live.data.posts.some(p => p.id === 'unrelated-draft-grid'));
  assert.equal((await read('/api/admin/content/')).data.headline, other.headline);

  const post = { id: randomUUID(), slug: 'kiem-thu-tao-blog-grid', title: 'Bài kiểm thử xuất bản grid', category: 'Website', topicId: 'website', date: '2026-12-21', body: 'Nội dung bài kiểm thử được render từ máy chủ.', image: '/assets/blog/post-11941-cover.webp', published: false };
  console.log('Bố cục và cách giữ bản nháp đạt; kiểm tra tạo/đăng bài.');
  const saved = await ok(await put('/api/admin/posts/', { action: 'save', post, base: '', session: 'blog-grid-integration' }, { method: 'POST' }));
  assert.equal((await request(`/blogs/${post.slug}/`, {}, false)).status, 404);
  const published = await ok(await put('/api/admin/posts/', { action: 'publish', post: { ...saved.post, published: true }, base: saved.base, session: 'blog-grid-integration' }, { method: 'POST' }));
  assert.equal(published.live, true);
  const publishedAgain = await ok(await put('/api/admin/posts/', { action: 'publish', post: published.post, base: published.base, session: 'blog-grid-integration' }, { method: 'POST' }));
  assert.equal(publishedAgain.post.id, post.id);
  assert.equal((await read('/api/admin/content/?published=1')).data.posts.filter(p => p.id === post.id).length, 1);
  html = await request('/blogs/', {}, false).then(r => r.text());
  assert.ok(html.includes(`href="/blogs/${post.slug}/"`), 'bài vừa đăng xuất hiện ở Blogs');
  assert.ok(html.includes('data-blog-layout="grid"'), 'đăng bài không làm mất cấu hình');
  const detail = await request(`/blogs/${post.slug}/`, {}, false).then(r => r.text());
  assert.ok(detail.includes('Nội dung bài kiểm thử được render từ máy chủ.'));
  assert.ok(detail.includes('application/ld+json'));
  const sitemap = await request('/sitemap.xml', {}, false).then(r => r.text());
  assert.ok(sitemap.includes(`/blogs/${post.slug}/`));
  assert.ok(!sitemap.includes('/blogs/unrelated-draft-grid/'));
  const search = await request('/blogs/?q=kiem+thu', {}, false).then(r => r.text());
  assert.ok(search.includes('data-blog-layout="grid"'));

  await stop(); await start(); await login();
  config = await read('/api/admin/blog-layout/');
  assert.deepEqual(config.published, layout, 'bố cục còn sau khi khởi động lại');
  assert.equal((await request(`/blogs/${post.slug}/`, {}, false)).status, 200);
  console.log('PASS: tạo nháp → xuất bản → Blogs/chi tiết/sitemap; grid dùng chung; CSRF, revision, giữ nháp khác và lưu bền sau restart.');
  if (process.argv.includes('--keep')) {
    console.log(`LOCAL_QA_READY ${base} (database thử nghiệm; dừng bằng Ctrl+C)`);
    await new Promise(resolve => { process.once('SIGINT', resolve); process.once('SIGTERM', resolve); });
  }
} catch (error) {
  console.error(error);
    console.error(logs.slice(0, 7000));
    console.error(logs.slice(-1500));
  process.exitCode = 1;
} finally {
  await stop();
  await rm(directory, { recursive: true, force: true });
}
