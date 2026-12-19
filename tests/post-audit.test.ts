import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-audit-test-'));
process.env.DANAVA_DATA_DIR = dir; process.env.SITE_URL = 'https://danava.com.vn';
delete process.env.DANAVA_DB_HOST; delete process.env.DANAVA_AUDIT_ORIGIN; delete process.env.DANAVA_AUDIT_KEY; delete process.env.GEMINI_API_KEY;
const { closeDb, getContent } = await import('../lib/database.ts');
const { savePost, cleanPost, postHash } = await import('../lib/posts-db.ts');
const { auditState, claimAudit, finishAudit, importAudit, ownUrl, readCsv, readLighthouse, readSeonaut, requestAudit } = await import('../lib/post-audit.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const A = { id: 'u1', name: 'An' };
const post = (await getContent()).data.posts.find(p => p.published)!;
const URL1 = `https://danava.com.vn/blogs/${post.slug}/`;
const report = (o: object = {}) => ({
  lighthouseVersion: '13.9.1', requestedUrl: URL1, finalDisplayedUrl: URL1, fetchTime: new Date(Date.now() - 60_000).toISOString(), configSettings: { formFactor: 'mobile' },
  categories: { seo: { title: 'SEO', score: 0.83, auditRefs: ['is-crawlable', 'image-alt', 'hreflang', 'structured-data', 'bad', 'na'].map(id => ({ id })) }, performance: { title: 'Hiệu suất', score: null, auditRefs: [{ id: 'largest-contentful-paint' }] } },
  audits: {
    'is-crawlable': { id: 'is-crawlable', title: 'Bị chặn', score: 0, scoreDisplayMode: 'binary', description: 'Xem [hướng dẫn](https://developer.chrome.com/x).', details: { items: [{ source: '<meta name="robots" content="noindex">' }] } },
    'image-alt': { id: 'image-alt', title: 'Thiếu alt', score: 0.5, scoreDisplayMode: 'numeric', description: '', details: { items: [{ node: { snippet: '<img src="a">' } }] } },
    hreflang: { id: 'hreflang', title: 'ok', score: 1, scoreDisplayMode: 'binary' },
    'structured-data': { id: 'structured-data', title: 'Dữ liệu có cấu trúc hợp lệ', score: null, scoreDisplayMode: 'manual' },
    bad: { id: 'bad', title: 'x', score: null, scoreDisplayMode: 'error' }, na: { id: 'na', title: 'x', score: null, scoreDisplayMode: 'notApplicable' },
    'largest-contentful-paint': { id: 'largest-contentful-paint', title: 'LCP', score: 0.4, scoreDisplayMode: 'numeric', displayValue: '3,8 giây' }
  }, ...o
});

test('chỉ nhận địa chỉ bài viết trên website đã cấu hình', () => {
  assert.equal(ownUrl(URL1.slice(0, -1)), URL1);
  for (const u of ['http://danava.com.vn/blogs/a/', 'https://danava.com.vn.evil.com/blogs/a/', 'https://u:p@danava.com.vn/blogs/a/', 'http://127.0.0.1/blogs/a/', 'https://danava.com.vn/admin/', 'javascript:1', null]) assert.equal(ownUrl(u), '', String(u));
});

test('đọc báo cáo Lighthouse: không tính mục thủ công, mục lỗi, mục không áp dụng là đạt', () => {
  const r = readLighthouse(report());
  assert.ok(typeof r !== 'string');
  assert.deepEqual(r.scores.map(s => s.score), [83, null]);
  assert.equal(r.passed, 1); assert.equal(r.broken, 1); assert.deepEqual(r.manual, ['Dữ liệu có cấu trúc hợp lệ']);
  assert.deepEqual(r.findings.map(f => [f.id, f.severity]), [['is-crawlable', 'cao'], ['image-alt', 'nhe']]);
  assert.equal(r.findings[0].hint, 'Xem hướng dẫn.'); assert.equal(r.findings[0].help, 'https://developer.chrome.com/x');
  assert.ok(r.findings[0].evidence[0].includes('noindex')); assert.equal(r.metrics[0].value, '3,8 giây');
});

test('từ chối báo cáo lỗi, trang lạ, trang đã chuyển hướng', () => {
  assert.match(String(readLighthouse({})), /không phải báo cáo/);
  assert.match(String(readLighthouse(report({ runtimeError: { code: 'NO_FCP', message: 'Trang trắng' } }))), /Trang trắng/);
  assert.match(String(readLighthouse(report({ requestedUrl: 'https://khac.vn/blogs/a/' }))), /không thuộc/);
  assert.match(String(readLighthouse(report({ finalDisplayedUrl: 'https://danava.com.vn/' }))), /chuyển hướng/);
  assert.match(String(readLighthouse(report({ fetchTime: '' }))), /thời gian/);
});

test('hàng đợi: chưa cấu hình, chờ, đang chạy, hoàn tất, bài đổi sau khi kiểm tra', async () => {
  assert.match(String(await requestAudit(post.id, A)), /chưa được cấu hình/);
  assert.deepEqual((await auditState(post.id)).audits, []);
  process.env.DANAVA_AUDIT_KEY = 'k'.repeat(32);
  assert.match(String(await requestAudit('khong-co', A)), /đang công khai/);
  assert.equal(await requestAudit(post.id, A), null); assert.equal(await requestAudit(post.id, A), null);
  let s = await auditState(post.id);
  assert.equal(s.audits.length, 1, 'bấm lặp không tạo thêm yêu cầu'); assert.equal(s.audits[0].status, 'cho'); assert.equal(s.alive, false);
  const job = await claimAudit();
  assert.equal(job?.url, URL1); assert.equal(await claimAudit(), null, 'một việc chỉ một máy nhận');
  s = await auditState(post.id); assert.equal(s.audits[0].status, 'dang'); assert.equal(s.alive, true); assert.equal(s.audits[0].result, null);
  assert.equal(await finishAudit(job!.id, report()), true); assert.equal(await finishAudit(job!.id, report()), false, 'gửi lặp bị bỏ qua');
  s = await auditState(post.id); assert.equal(s.audits[0].status, 'xong'); assert.equal(s.audits[0].changed, false); assert.equal(s.audits[0].result?.passed, 1);
  const r = await savePost({ post: cleanPost({ ...post, title: post.title + ' (sửa)' })!, base: postHash((await getContent()).data.posts.find(p => p.id === post.id)), mode: 'publish', session: 's' }, A);
  assert.ok(r.ok); assert.equal((await auditState(post.id)).audits[0].changed, true);
});

test('máy kiểm tra báo lỗi hoặc im lặng: trạng thái Lỗi, vẫn giữ kết quả cũ', async () => {
  await requestAudit(post.id, A); const j = await claimAudit();
  await finishAudit(j!.id, null, 'Không mở được trình duyệt');
  let s = await auditState(post.id);
  assert.deepEqual(s.audits.map(a => a.status), ['loi', 'xong']); assert.equal(s.audits[0].error, 'Không mở được trình duyệt');
  await requestAudit(post.id, A); const k = await claimAudit();
  s = await auditState(post.id, Date.now() + 16 * 60_000);
  assert.equal(s.audits[0].status, 'loi'); assert.match(s.audits[0].error, /15 phút/);
  assert.equal(await finishAudit(k!.id, report()), false);
  // báo cáo của trang khác không được ghi là hoàn tất
  await requestAudit(post.id, A); const m = await claimAudit();
  await finishAudit(m!.id, report({ requestedUrl: 'https://danava.com.vn/blogs/bai-khac/', finalDisplayedUrl: 'https://danava.com.vn/blogs/bai-khac/' }));
  assert.equal((await auditState(post.id)).audits[0].status, 'loi');
});

test('CSV SEOnaut: đúng cột thật, ô có dấu phẩy và xuống dòng, từ chối tệp lạ', async () => {
  assert.deepEqual(readCsv('\ufeffa,"b, ""c""\nd"\r\n1,2'), [['a', 'b, "c"\nd'], ['1', '2']]);
  const head = 'Status Code,URL,Redirect URL,Content Type,Canonical,Lang,Title,Title Length,Description,Description Length,Robots,Header 1,Header 2,Size,Nº of words,Depth,TTFB';
  const csv = `${head}\n200,${URL1},,text/html,${URL1},vi,"Tiêu đề, có phẩy",16,,0,index,H1,,10.0 KB,900,2,120 ms\n200,https://khac.vn/blogs/a/,,,,,,,,,,,,,,,\n`;
  const r = await importAudit('danava.csv', csv, A);
  assert.deepEqual(r, { saved: 1, skipped: 0 });
  const a = (await auditState(post.id)).audits.find(x => x.tool === 'seonaut-trang')!;
  assert.equal(a.result?.atKind, 'nhap'); assert.equal(a.result?.passed, null); assert.deepEqual(a.result?.findings.map(f => f.id), ['desc']);
  const i = readSeonaut(`URL,Issue Type,Priority\n${URL1},Pages with long title,Warning\n${URL1},URLs returning status code 50x,Critical\n`, 'x.csv');
  assert.ok(typeof i !== 'string' && i.tool === 'seonaut-loi'); assert.deepEqual(i.results[0].findings.map(f => f.severity), ['nhe', 'cao']);
  assert.match(String(readSeonaut('URL,Issue Type,Priority\nhttps://danava.com.vn/,x,Alert', 'x')), /chưa chứng minh/);
  assert.ok('error' in await importAudit('a.csv', 'Tên,Tuổi\nAn,3', A)); assert.ok('error' in await importAudit('a.json', '{"x":1}', A));
});
