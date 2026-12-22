/** Tự dịch khi khách xem /en/, /ja/: chỉ dịch câu đang xuất bản, lưu một lần, không dịch trùng, không tin chữ từ trình duyệt. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DANAVA_DATA_DIR = mkdtempSync(join(tmpdir(), 'danava-fill-'));
delete process.env.DANAVA_DB_HOST;
process.env.GEMINI_API_KEY = '';

const database = await import('../lib/database.ts');
const { writeCms, readCms } = await import('../lib/cms-paths.ts');
const { fillTranslations, textPath } = await import('../lib/i18n-fill.ts');
const { localizeSite } = await import('../lib/i18n-server.ts');

async function publish(edit: (d: Awaited<ReturnType<typeof database.getContent>>['data']) => typeof d) {
  const env = await database.getContent();
  const rev = await database.writeContent(edit(env.data), env.revision);
  assert.ok(rev);
}

test('dịch câu vừa sửa chưa có bản dịch, lưu vào bản công khai, lần sau không dịch lại', async () => {
  await publish(d => writeCms(writeCms(d, 'hero.line2', 'Kiến tạo giá trị bền vững'), 'hero.lead', 'Câu mô tả mới cho trang chủ.'));
  const calls: Record<string, string>[] = [];
  const fake = async (_loc: string, items: Record<string, string>) => { calls.push(items); return Object.fromEntries(Object.entries(items).map(([k, v]) => [k, `EN(${v})`])); };
  const r = await fillTranslations('en', ['hero.line2', 'hero.lead', 'hero.primaryHref', 'site.phone', 'khong-hop-le'], Date.now(), fake as never);
  assert.equal(r.added, 2);
  assert.equal(r.pending, 0);
  assert.deepEqual(Object.keys(calls[0]).sort(), ['hero.lead', 'hero.line2'], 'bỏ liên kết, số điện thoại, khóa sai');
  assert.equal(calls[0]['hero.line2'], 'Kiến tạo giá trị bền vững', 'câu lấy từ bản đã xuất bản');
  const { data } = await database.getContent();
  assert.equal(readCms(localizeSite(data, 'en'), 'hero.line2'), 'EN(Kiến tạo giá trị bền vững)');
  const again = await fillTranslations('en', ['hero.line2', 'hero.lead'], Date.now(), fake as never);
  assert.equal(again.added, 0);
  assert.equal(calls.length, 1, 'đã có bản dịch còn đúng → không gọi dịch');
});

test('sửa lại câu tiếng Việt → dịch lại; bản nháp đang soạn không bị đụng', async () => {
  await publish(d => writeCms(d, 'hero.line2', 'Kiến tạo giá trị lâu dài'));
  const env = await database.getContent();
  const draftRev = await database.writeContent(writeCms(env.data, 'hero.kicker', 'Nháp chưa xuất bản'), env.revision, { draftOnly: true });
  const fake = async (_l: string, items: Record<string, string>) => Object.fromEntries(Object.entries(items).map(([k, v]) => [k, `EN2(${v})`]));
  const r = await fillTranslations('en', ['hero.line2', 'hero.kicker'], Date.now(), fake as never);
  assert.equal(r.added, 1, 'chỉ câu đổi; kicker công khai vẫn là chữ cũ đã có bản dịch hoặc là tên riêng');
  const work = await database.getWorkingContent();
  assert.equal(work.revision, draftRev, 'không tăng mã chỉnh sửa → admin không bị báo xung đột');
  assert.equal(readCms(work.data, 'hero.kicker'), 'Nháp chưa xuất bản');
  const pub = await database.getContent();
  assert.equal(readCms(localizeSite(pub.data, 'en'), 'hero.line2'), 'EN2(Kiến tạo giá trị lâu dài)');
});

test('dịch lỗi → giữ tiếng Việt, chờ rồi mới thử lại; không có khóa dịch → không gọi', async () => {
  await publish(d => writeCms(d, 'hero.secondaryLabel', 'Xem các giải pháp'));
  let n = 0;
  const broken = async () => { n++; return {}; };
  const now = Date.now();
  const r = await fillTranslations('ja', ['hero.secondaryLabel'], now, broken as never);
  assert.equal(r.added, 0);
  assert.equal(r.pending, 1);
  await fillTranslations('ja', ['hero.secondaryLabel'], now + 60_000, broken as never);
  assert.equal(n, 1, 'chưa tới 15 phút: không thử lại');
  await fillTranslations('ja', ['hero.secondaryLabel'], now + 16 * 60_000, broken as never);
  assert.equal(n, 2);
  const noKey = await fillTranslations('ja', ['hero.lead'], now);
  assert.equal(noKey.reason, 'no-key');
  assert.ok(!textPath('hero.primaryHref') && textPath('hero.lead'));
});

test('câu đã dịch ở khóa khác (cùng nội dung) → dùng lại bản dịch, không gọi dịch máy', async () => {
  // hero.line2 đã có bản dịch EN2(Kiến tạo giá trị lâu dài) từ test trước; đặt cùng câu vào hero.kicker
  await publish(d => writeCms(d, 'hero.kicker', 'Kiến tạo giá trị lâu dài'));
  const calls: Record<string, string>[] = [];
  const fake = async (_l: string, items: Record<string, string>) => { calls.push(items); return {}; };
  const r = await fillTranslations('en', ['hero.kicker'], Date.now(), fake as never);
  assert.equal(calls.length, 0, 'không gọi dịch máy');
  assert.equal(r.added, 1);
  const { data } = await database.getContent();
  assert.equal(readCms(localizeSite(data, 'en'), 'hero.kicker'), 'EN2(Kiến tạo giá trị lâu dài)');
});

test('đổi thứ tự mục (bản dịch gắn theo vị trí cũ) → vẫn hiện đúng bản dịch theo nội dung câu', async () => {
  const { textHash } = await import('../lib/i18n.ts');
  const { block, withBlock } = await import('../lib/blocks.ts');
  const env = await database.getContent();
  const menu = structuredClone(block(env.data, 'menu')) as { columns: { items: { label: string; desc: string }[] }[] };
  const items = menu.columns[0].items;
  const [a, b] = [items[0], items[1]];
  // Bản dịch lập theo thứ tự cũ
  const i18n = { en: { 'block.menu.columns.0.items.0.desc': { t: 'A-EN', h: textHash(a.desc) }, 'block.menu.columns.0.items.1.desc': { t: 'B-EN', h: textHash(b.desc) } } };
  // Quản trị đổi chỗ hai mục
  [items[0], items[1]] = [b, a];
  const d = { ...withBlock(env.data, 'menu', menu), i18n };
  const en = localizeSite(d, 'en');
  assert.equal(readCms(en, 'block.menu.columns.0.items.0.desc'), 'B-EN');
  assert.equal(readCms(en, 'block.menu.columns.0.items.1.desc'), 'A-EN');
});
