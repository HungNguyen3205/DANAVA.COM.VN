/** Gộp lô dịch (lib/i18n-translate.ts): tiết kiệm lượt gọi Gemini — gói miễn phí tính theo số lần gọi mỗi ngày. Gemini được giả lập. */
import test from 'node:test';
import assert from 'node:assert/strict';

const { translateTexts } = await import('../lib/i18n-translate.ts');
const realFetch = globalThis.fetch;

function fake(status: (model: string) => number = () => 200) {
  const calls: { model: string; size: number }[] = [];
  globalThis.fetch = (async (url: string, init?: { body?: string }) => {
    const model = /models\/([^:]+)/.exec(url)![1];
    const prompt = JSON.parse(init!.body!).contents[0].parts[0].text as string;
    const batch = JSON.parse(prompt.slice(prompt.lastIndexOf('\n{') + 1)) as Record<string, string>;
    calls.push({ model, size: Object.keys(batch).length });
    const code = status(model);
    if (code !== 200) return new Response('{}', { status: code });
    const out = Object.fromEntries(Object.entries(batch).map(([k, v]) => [k, `[en] ${v}`]));
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }), { status: 200 });
  }) as typeof fetch;
  return calls;
}
test.beforeEach(() => { process.env.GEMINI_API_KEY = 'test'; delete process.env.DANAVA_GEMINI_MODEL; });
test.afterEach(() => { globalThis.fetch = realFetch; delete process.env.GEMINI_API_KEY; });

test('một trang ~185 câu ngắn → 1 lượt gọi; câu trùng gửi một lần, dịch cho mọi khóa', async () => {
  const calls = fake();
  const items: Record<string, string> = {};
  for (let i = 0; i < 185; i++) items[`block.x.${i}`] = `Câu số ${i % 150}`; // 35 câu trùng
  const out = await translateTexts('en', items);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].size, 150);
  assert.equal(Object.keys(out).length, 185);
  assert.equal(out['block.x.160'], '[en] Câu số 10');
});

test('câu dài → chia lô theo tổng ký tự (không vượt giới hạn trả lời của model)', async () => {
  const calls = fake();
  const items: Record<string, string> = {};
  for (let i = 0; i < 10; i++) items[`rec.posts.p.${i}`] = `Đoạn ${i} ` + 'chữ '.repeat(1500); // ~6.000 ký tự mỗi câu
  const out = await translateTexts('en', items);
  assert.ok(calls.length >= 3 && calls.length <= 4, String(calls.length));
  assert.equal(Object.keys(out).length, 10);
});

test('model chính hết lượt (429) → lần sau gọi thẳng model dự phòng', async () => {
  process.env.DANAVA_GEMINI_MODEL = 'model-chinh-test';
  const calls = fake(m => (m === 'model-chinh-test' ? 429 : 200));
  await translateTexts('en', { 'txt.a': 'Xin chào' });
  await translateTexts('en', { 'txt.b': 'Tạm biệt' });
  assert.deepEqual(calls.map(c => c.model), ['model-chinh-test', 'gemini-flash-lite-latest', 'gemini-flash-lite-latest']);
});
