import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Database tạm riêng cho file test này — không đụng .data/ hay MySQL production.
process.env.DANAVA_DATA_DIR = mkdtempSync(join(tmpdir(), 'danava-gaps-'));
delete process.env.DANAVA_DB_HOST;

const { GAP_MARK, MarkerFilter, faqId, gapKey, redactPII } = await import('../lib/anna-gaps.ts');
const { recordGap, listGaps, setGapStatus, getGap } = await import('../lib/anna-gaps-db.ts');
const { buildSystem } = await import('../lib/anna-knowledge.ts');
const { initial } = await import('../lib/content.ts');
const { normalizeContent } = await import('../lib/content-defaults.ts');
const { db } = await import('../lib/database.ts');

test('xóa thông tin cá nhân trước khi lưu', () => {
  const s = redactPII('Mình là An, sđt 0905 123 456 hoặc +84 912.345.678, email an.nguyen@gmail.com, CCCD 048123456789, web https://abc.vn/x?y=1. Gói Pro 3 chi nhánh 2026?');
  for (const bad of ['0905', '912', 'an.nguyen', '048123456789', 'abc.vn']) assert.ok(!s.includes(bad), bad);
  assert.match(s, /\[số điện thoại\].*\[số điện thoại\].*\[email\].*\[dãy số\].*\[liên kết\]/);
  assert.ok(s.includes('Gói Pro 3 chi nhánh 2026?'), 'giữ số ngắn có nghĩa');
  assert.equal(gapKey('Gói PRO giá bao nhiêu???'), gapKey('goi pro gia bao nhieu'));
});

test('lọc mã ẩn, kể cả khi mã bị cắt giữa các gói dữ liệu', () => {
  const answer = `Hiện mình chưa có thông tin này, bạn hỏi nhân viên nhé.\n${GAP_MARK}`;
  for (const size of [1, 3, 7, 50]) {
    const f = new MarkerFilter();
    let out = '';
    for (let i = 0; i < answer.length; i += size) out += f.push(answer.slice(i, i + size));
    out += f.end();
    assert.equal(out, 'Hiện mình chưa có thông tin này, bạn hỏi nhân viên nhé.\n', `cỡ ${size}`);
    assert.ok(f.found);
  }
  const g = new MarkerFilter();
  const text = 'Mảng [[x]] và [[CHUA_CO là chữ thường';
  assert.equal(g.push(text) + g.end(), text);
  assert.ok(!g.found);
});

test('hướng dẫn ANNA có quy tắc báo thiếu thông tin', () => {
  const sys = buildSystem(normalizeContent(initial));
  assert.ok(sys.includes(GAP_MARK));
});

test('ghi câu hỏi: gộp câu trùng, đếm lý do, không lưu số điện thoại', async () => {
  await recordGap({ question: 'DANAVA có làm app bán hàng không? gọi 0905123456', reason: 'gap', answer: 'Mình chưa có thông tin.' });
  await recordGap({ question: 'danava co lam app ban hang khong? goi 0905123456', reason: 'gap' });
  await recordGap({ question: 'DANAVA có làm app bán hàng không? gọi 0905123456', reason: 'unhelpful', context: 'Giá website?' });
  const list = await listGaps();
  assert.equal(list.length, 1);
  assert.equal(list[0].gaps, 2);
  assert.equal(list[0].unhelpful, 1);
  assert.equal(list[0].context, 'Giá website?');
  // Bỏ qua trường số (mốc thời gian có thể tình cờ chứa "0905"), chỉ soát chữ đã lưu
  assert.ok(!JSON.stringify(list, (_k, v) => (typeof v === 'number' ? 0 : v)).includes('0905'));
  await recordGap({ question: ' ', reason: 'gap' });
  assert.equal((await listGaps()).length, 1, 'câu rỗng không lưu');
});

test('đã có bài mà khách vẫn chê → tự mở lại', async () => {
  const [g] = await listGaps();
  assert.ok(await setGapStatus(g.key, 'done', 'test', 'FAQ-1'));
  const sql = await db();
  await sql.run('UPDATE anna_gaps SET handled_at=? WHERE k=?', [Date.now() - 120_000, g.key]);
  await recordGap({ question: g.question, reason: 'unhelpful' });
  assert.equal((await getGap(g.key))!.status, 'open');
});

test('tự xóa câu hỏi không hoạt động quá 90 ngày', async () => {
  await recordGap({ question: 'Câu hỏi cũ từ lâu về sự kiện', reason: 'gap' });
  const sql = await db();
  await sql.run('UPDATE anna_gaps SET last_at=? WHERE question=?', [Date.now() - 91 * 86400_000, 'Câu hỏi cũ từ lâu về sự kiện']);
  // Dọn chạy tối đa mỗi giờ: gọi lại với thời gian giả để kích hoạt
  const realNow = Date.now;
  Date.now = () => realNow() + 2 * 3600_000;
  try { await listGaps(); } finally { Date.now = realNow; }
  assert.ok(!(await listGaps()).some(g => g.question.includes('Câu hỏi cũ')));
});

test('mã bài viết từ câu hỏi hợp lệ', async () => {
  const { cleanArticle } = await import('../lib/anna-kb.ts');
  const a = cleanArticle({ id: faqId(), title: 'DANAVA có làm app bán hàng không?', answer: 'Có.', questions: ['x'] });
  assert.equal(typeof a, 'object');
});
