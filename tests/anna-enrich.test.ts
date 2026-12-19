import test from 'node:test';
import assert from 'node:assert/strict';

const { applyKeys, autoId, blankArticle, enrichArticle } = await import('../lib/anna-enrich.ts');
const { articlesForPrompt, cleanArticle } = await import('../lib/anna-kb.ts');

const article = { ...blankArticle('BAI-TEST-001'), title: 'App hội viên làm được gì?', answer: 'Hội viên xem gói tập và đặt lịch trên 2 nền tảng.' };
const keys = { questions: ['App có đặt lịch được không?', 'app co dat lich duoc khong', 'Giá 500.000 phải không?'], tags: ['App hội viên', 'Đặt lịch'], product: 'DANAVA Studio' };

test('mã bài tự sinh hợp lệ; chỉ cần tiêu đề và nội dung', () => {
  for (let i = 0; i < 200; i++) assert.equal(typeof cleanArticle({ ...article, id: autoId() }), 'object');
  assert.equal(cleanArticle({ id: autoId(), title: 'A' }), 'Thiếu nội dung bài.');
});

test('khóa AI: giữ nguyên tiêu đề + nội dung, bỏ câu có số không nằm trong bài', () => {
  const a = applyKeys(article, keys);
  assert.equal(a.title, article.title);
  assert.equal(a.answer, article.answer);
  assert.deepEqual(a.questions, ['App có đặt lịch được không?', 'app co dat lich duoc khong']);
  assert.deepEqual(a.tags, ['app hoi vien', 'dat lich']);
  assert.equal(a.product, 'danava-studio');
});

test('tạo lại khóa: thay phần của AI, giữ câu hỏi người viết và câu thật của khách', () => {
  const first = applyKeys({ ...article, questions: ['Câu thật của khách?'], tags: ['rieng'] }, keys);
  const again = applyKeys(cleanArticle(first) as typeof first, { questions: ['Câu mới của AI?'], tags: ['moi'], product: 'website' });
  assert.deepEqual(again.questions, ['Câu thật của khách?', 'Câu mới của AI?']);
  assert.deepEqual(again.tags, ['rieng', 'moi']);
  assert.equal(again.product, 'danava-studio', 'không đổi nhóm đã có');
});

test('kết quả AI sai khuôn thì bài giữ nguyên', () => {
  for (const bad of [null, [], 'x', { questions: 5 }, { questions: [1, null], tags: {} }]) assert.equal(applyKeys(article, bad), article);
});

test('gọi Gemini: không có khóa, lỗi, quá tải → không làm hỏng việc lưu bài', async () => {
  const real = globalThis.fetch;
  const urls: string[] = [];
  let reply: () => Response = () => new Response('{}', { status: 500 });
  globalThis.fetch = (async (u: string) => { urls.push(String(u)); return reply(); }) as typeof fetch;
  try {
    assert.equal(await enrichArticle(article, ''), null);
    assert.equal(urls.length, 0, 'không có khóa thì không gọi');
    assert.equal(await enrichArticle(article, 'khoa-gia'), null);
    reply = () => new Response('{}', { status: 429 });
    urls.length = 0;
    assert.equal(await enrichArticle(article, 'khoa-gia'), null);
    assert.equal(urls.length, 2, 'quá tải thì thử model còn lại');
    assert.ok(urls.every(u => !u.includes('khoa-gia')), 'khóa không nằm trong địa chỉ');
    reply = () => Response.json({ candidates: [{ content: { parts: [{ text: 'không phải json' }] } }] });
    assert.equal(await enrichArticle(article, 'khoa-gia'), null);
    reply = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify(keys) }] } }] });
    assert.equal((await enrichArticle(article, 'khoa-gia'))?.questions.length, 2);
  } finally { globalThis.fetch = real; }
});

test('tài liệu cho AI: chỉ kèm liên kết khách mở được, bỏ ghi chú nguồn nội bộ', () => {
  const s = articlesForPrompt([{ ...article, sourceRef: '/giai-phap/danava-studio/ · bảng giá (cần gắn)' }, { ...article, sourceRef: 'Checklist (cần gắn)' }]);
  assert.ok(s.includes('Trang xem thêm: /giai-phap/danava-studio/'));
  assert.ok(!s.includes('cần gắn'));
});
