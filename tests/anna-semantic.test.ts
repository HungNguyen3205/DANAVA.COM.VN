import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Database tạm riêng cho file test này — không đụng .data/ hay MySQL production. Không gọi Gemini thật: fetch giả lập bên dưới.
process.env.DANAVA_DATA_DIR = mkdtempSync(join(tmpdir(), 'danava-sem-'));
delete process.env.DANAVA_DB_HOST;
process.env.GEMINI_API_KEY = 'khoa-gia-lap';

const { KB_SEED } = await import('../lib/anna-kb.ts');
const { saveDraft, approveArticle } = await import('../lib/anna-kb-db.ts');
const { cosine, normalize, documentVectors, EMBED_DIMS } = await import('../lib/gemini-embed.ts');
const { retrieve, fuse } = await import('../lib/anna-retrieve.ts');
const { db } = await import('../lib/database.ts');

/**
 * Gemini giả lập: vector theo "khái niệm" chứ không theo chữ — câu nói khác nhau nhưng cùng ý cho vector gần nhau,
 * giống cách embedding thật hoạt động. Ghi lại các request để kiểm tra định dạng.
 */
const CONCEPTS: [number, RegExp][] = [
  [0, /chi nhánh|nhiều cơ sở|2 cơ sở|hai cơ sở|chuỗi/i],
  [1, /website|trang web|landing/i],
  [2, /sự kiện|workshop|hội thảo|tiệc/i],
  [3, /nhà xe|xe khách|vé xe|bến/i],
  [4, /phòng tập|gym|pilates|yoga|studio/i]
];
function fakeVector(text: string) {
  const v = new Array(EMBED_DIMS).fill(0.001);
  for (const [i, rx] of CONCEPTS) if (rx.test(text)) v[i] = 1;
  return v;
}
const calls: { body: any }[] = [];
let mode: 'ok' | 'old-format' | 'quota' = 'ok';
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  const u = String(url);
  if (!u.includes(':batchEmbedContents')) return realFetch(url, init);
  const body = JSON.parse(String(init?.body));
  calls.push({ body });
  if (mode === 'quota') return new Response('{}', { status: 429 });
  if (mode === 'old-format' && body.requests[0].embedContentConfig) return new Response('{"error":{"message":"Unknown name"}}', { status: 400 });
  return Response.json({ embeddings: body.requests.map((r: any) => ({ values: fakeVector(r.content.parts[0].text).map(x => x * 3) })) });
}) as typeof fetch;

for (const a of KB_SEED) { await saveDraft(a, 'test'); await approveArticle(a.id, 'test'); }

test('chuẩn hoá vector và cosine', () => {
  const v = normalize([3, 4]);
  assert.ok(Math.abs(v[0] - 0.6) < 1e-6 && Math.abs(v[1] - 0.8) < 1e-6);
  assert.ok(Math.abs(cosine(v, v) - 1) < 1e-6);
});

test('hợp nhất xếp hạng: mục đứng đầu cả hai bảng lên đầu', () => {
  const r = fuse([{ index: 2, score: 0.9 }, { index: 5, score: 0.7 }], [{ index: 5, score: 9 }, { index: 1, score: 4 }], 3);
  assert.deepEqual(r.map(x => x.index), [5, 2, 1]);
  assert.equal(r[0].score, 0.7);
});

test('tìm theo NGHĨA: câu hỏi không trùng chữ vẫn ra đúng bài', async () => {
  mode = 'ok'; calls.length = 0;
  const r = await retrieve('phòng tập của em có 2 chi nhánh thì xài gói nào');
  assert.equal(r.mode, 'semantic');
  assert.equal(r.articles[0]?.article.id, 'STUDIO-001');
  assert.ok(r.articles.every(h => h.article.audience === 'public'), 'không bao giờ trả bài nội bộ');
  // Định dạng request theo tài liệu tham chiếu hiện hành
  const req = calls.find(c => c.body.requests[0].embedContentConfig?.taskType === 'RETRIEVAL_QUERY');
  assert.ok(req, 'có request câu hỏi RETRIEVAL_QUERY');
  assert.equal(req!.body.requests[0].embedContentConfig.outputDimensionality, 768);
  assert.ok(calls.some(c => c.body.requests[0].embedContentConfig?.taskType === 'RETRIEVAL_DOCUMENT'));
  const r2 = await retrieve('em muốn mở bán vé cho nhà xe');
  assert.equal(r2.articles[0]?.article.id, 'GO-001');
});

test('vector tài liệu được lưu lại, lần sau không gọi Gemini nữa', async () => {
  mode = 'ok';
  const sql = await db();
  const n = Number((await sql.get<{ n: number }>('SELECT COUNT(*) AS n FROM anna_vectors'))?.n);
  assert.ok(n >= 6, `đã lưu ${n} vector`);
  calls.length = 0;
  await retrieve('phòng tập của em có 2 chi nhánh thì xài gói nào');
  assert.equal(calls.length, 0, 'câu hỏi và tài liệu đều đã có trong bộ nhớ đệm');
});

test('API chỉ nhận định dạng cũ: tự thử lại', async () => {
  mode = 'old-format'; calls.length = 0;
  const [v] = await documentVectors(['Một đoạn mới về tổ chức workshop'], 'k');
  assert.ok(v && v.length === EMBED_DIMS);
  assert.equal(calls.length, 2);
  assert.equal(calls[1].body.requests[0].taskType, 'RETRIEVAL_DOCUMENT');
});

test('Gemini hết lượt miễn phí: tự lùi về tìm theo chữ, ANNA vẫn có tài liệu', async () => {
  mode = 'quota';
  const r = await retrieve('lam website can chuan bi nhung gi');
  assert.equal(r.mode, 'keyword');
  assert.equal(r.articles[0]?.article.id, 'WEB-001');
});

test('mảnh chi tiết website liên quan được chọn kèm câu hỏi', async () => {
  mode = 'ok';
  const site = [
    { title: 'Dịch vụ Thiết kế website', text: '### Thiết kế website\nQuy trình: khảo sát, thiết kế giao diện, lập trình, bàn giao.' },
    { title: 'Dịch vụ Tổ chức sự kiện', text: '### Tổ chức sự kiện\nPhạm vi: workshop, hội thảo, lễ ra mắt.' },
    { title: 'Sản phẩm DANAVA GO', text: '### DANAVA GO\nĐặt vé xe khách, quản lý ghế cho nhà xe.' }
  ];
  const r = await retrieve('bên mình làm trang web cho công ty theo các bước nào', { site });
  assert.equal(r.site[0]?.chunk.title, 'Dịch vụ Thiết kế website');
  mode = 'quota';
  const k = await retrieve('quy trinh thiet ke website the nao', { site });
  assert.equal(k.mode, 'keyword');
  assert.equal(k.site[0]?.chunk.title, 'Dịch vụ Thiết kế website');
});
