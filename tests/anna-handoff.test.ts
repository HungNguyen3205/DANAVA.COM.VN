import test from 'node:test';
import assert from 'node:assert/strict';

// Không gọi Gemini thật: fetch giả lập bên dưới.
process.env.GEMINI_API_KEY = 'khoa-gia-lap';

const { HANDOFF_MARK, OTHER_SERVICE, cleanDraft, fallbackDraft, leadMessage, quoteFor, quoteTotal } = await import('../lib/anna-handoff.ts');
const { GAP_MARK, MarkerFilter } = await import('../lib/anna-gaps.ts');
const { summarizeNeed } = await import('../lib/anna-handoff-ai.ts');
const { PRICING } = await import('../lib/site-extras.ts');
const { buildSystem } = await import('../lib/anna-knowledge.ts');
const { initial } = await import('../lib/content.ts');
const { normalizeContent } = await import('../lib/content-defaults.ts');

const IDS = ['studio', 'website', 'marketing'];

test('báo giá cùng nguồn với Báo giá nhanh: gói thấp nhất đủ quy mô', () => {
  const pro = quoteFor(PRICING, 'studio', { members: 300, staff: 5, branches: 1 });
  assert.equal(pro.kind, 'reference');
  if (pro.kind === 'reference') { assert.equal(pro.plan, 'Pro'); assert.equal(pro.total, 5_000_000); assert.equal(quoteTotal(pro.total), '5.000.000 ₫'); }
  const free = quoteFor(PRICING, 'studio', { members: 30, staff: 0, branches: 0 });
  assert.ok(free.kind === 'reference' && quoteTotal(free.total) === 'Miễn phí');
});

test('không có giá thì "Yêu cầu báo giá", không ước lượng', () => {
  assert.deepEqual(quoteFor(PRICING, 'website', { members: 300, staff: 5, branches: 1 }), { kind: 'ask', reason: 'no-table' });
  assert.deepEqual(quoteFor(PRICING, 'studio', { members: 0, staff: 0, branches: 0 }), { kind: 'ask', reason: 'need-scale' });
  assert.deepEqual(quoteFor(PRICING, 'studio', { members: 100, staff: 3, branches: 9 }), { kind: 'ask', reason: 'over' });
  assert.deepEqual(quoteFor({ ...PRICING, enabled: false }, 'studio', { members: 100, staff: 3, branches: 1 }), { kind: 'ask', reason: 'no-table' });
  assert.deepEqual(quoteFor(null, 'studio', { members: 100, staff: 3, branches: 1 }), { kind: 'ask', reason: 'no-table' });
});

test('làm sạch bản tóm tắt: dịch vụ lạ → Khác, số lạ → 0, xóa thông tin cá nhân', () => {
  const d = cleanDraft({ serviceId: 'hack', summary: '- Khách cần app, gọi 0905 123 456 hoặc a@b.vn', members: -5, staff: '12', branches: 'nhiều' }, IDS);
  assert.equal(d.serviceId, OTHER_SERVICE);
  assert.deepEqual([d.members, d.staff, d.branches], [0, 12, 0]);
  assert.ok(!d.summary.includes('0905') && !d.summary.includes('a@b.vn'));
  assert.equal(cleanDraft({ serviceId: 'studio', summary: 'x'.repeat(5000) }, IDS).summary.length, 1200);
  assert.equal(cleanDraft(null, IDS).summary, '');
});

test('AI lỗi: ghép nguyên văn câu khách hỏi (4 câu gần nhất) để khách tự sửa', () => {
  const d = fallbackDraft(['câu 1', 'câu 2', 'phòng gym 2 chi nhánh', 'sđt 0912345678', 'cần báo giá']);
  assert.equal(d.serviceId, OTHER_SERVICE);
  assert.equal(d.summary.split('\n').length, 4);
  assert.ok(!d.summary.includes('câu 1') && d.summary.includes('- cần báo giá') && !d.summary.includes('0912345678'));
});

test('nội dung gửi nhân viên: đúng những gì khách xác nhận + giá khách đã thấy', () => {
  const draft = { serviceId: 'studio', summary: '- Khách mở phòng Pilates mới', members: 300, staff: 5, branches: 0 };
  const m = leadMessage(draft, 'DANAVA Studio', quoteFor(PRICING, 'studio', draft));
  assert.match(m, /Dịch vụ: DANAVA Studio/);
  assert.match(m, /Quy mô: 300 hội viên, 5 nhân sự/);
  assert.ok(!m.includes('chi nhánh'), 'không ghi số 0');
  assert.match(m, /Khách mở phòng Pilates mới/);
  assert.match(m, /Gói Pro — 5\.000\.000 ₫ \(cần nhân viên xác nhận\)/);
  assert.match(leadMessage({ ...draft, serviceId: 'website' }, 'Website', { kind: 'ask', reason: 'no-table' }), /khách yêu cầu báo giá/);
});

test('lọc cả mã chuyển nhân viên lẫn mã thiếu thông tin, kể cả khi bị cắt giữa các gói dữ liệu', () => {
  const answer = `Bạn để lại liên hệ để nhân viên gọi nhé.\n${GAP_MARK}\n${HANDOFF_MARK}`;
  for (const size of [1, 2, 5, 13, 200]) {
    const gap = new MarkerFilter(), handoff = new MarkerFilter(HANDOFF_MARK);
    let out = '';
    for (let i = 0; i < answer.length; i += size) out += gap.push(handoff.push(answer.slice(i, i + size)));
    out += gap.push(handoff.end()) + gap.end();
    assert.ok(!out.includes('[['), `cỡ ${size}: ${out}`);
    assert.ok(out.startsWith('Bạn để lại liên hệ để nhân viên gọi nhé.'));
    assert.ok(gap.found && handoff.found, `cỡ ${size}`);
  }
});

test('quy tắc ANNA: có mã chuyển nhân viên, không tự nhận là đã gửi', () => {
  const system = buildSystem(normalizeContent(initial));
  assert.ok(system.includes(HANDOFF_MARK));
  assert.match(system, /Không bao giờ nói là đã ghi nhận hoặc đã chuyển yêu cầu/);
  assert.match(system, /Không hỏi tên, số điện thoại hay email trong khung chat/);
});

/* ---------- AI tóm tắt nhu cầu (Gemini giả lập) ---------- */
let reply: () => Response = () => new Response('{}', { status: 500 });
const calls: any[] = [];
globalThis.fetch = (async (url: string | URL, init?: RequestInit) => {
  assert.match(String(url), /:generateContent$/);
  calls.push(JSON.parse(String(init?.body)));
  return reply();
}) as typeof fetch;
const services = [{ id: 'studio', title: 'DANAVA Studio' }, { id: 'website', title: 'Thiết kế website' }];
const turns = [
  { q: 'Mình mở phòng Pilates 2 chi nhánh khoảng 400 hội viên, số mình 0905123456', a: 'Gói Premium phù hợp…', sig: 'x' },
  { q: 'Cho mình báo giá chính thức', a: 'Bạn để lại liên hệ nhé.', sig: 'y' }
];

test('AI tóm tắt: gửi đúng khuôn JSON, kết quả được làm sạch', async () => {
  calls.length = 0;
  reply = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ serviceId: 'studio', summary: '- Khách có phòng Pilates 2 chi nhánh, SĐT 0905123456\n- Cần báo giá chính thức', members: 400, staff: 0, branches: 2 }) }] } }] });
  const r = await summarizeNeed(turns, services, 'khoa-gia-lap');
  assert.equal(r.ai, true);
  assert.deepEqual([r.draft.serviceId, r.draft.members, r.draft.branches], ['studio', 400, 2]);
  assert.ok(!r.draft.summary.includes('0905123456'), 'xóa số điện thoại AI lỡ chép');
  const body = calls[0];
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.deepEqual(body.generationConfig.responseSchema.properties.serviceId.enum, ['studio', 'website', OTHER_SERVICE]);
  assert.match(body.contents[0].parts[0].text, /<hoi_thoai>[\s\S]*Khách: Mình mở phòng Pilates/);
});

test('AI lỗi / hết lượt: vẫn có bản nháp từ câu khách hỏi', async () => {
  reply = () => new Response('{}', { status: 500 });
  const r = await summarizeNeed(turns, services, 'khoa-gia-lap');
  assert.equal(r.ai, false);
  assert.match(r.draft.summary, /Cho mình báo giá chính thức/);
  reply = () => Response.json({ candidates: [{ content: { parts: [{ text: 'không phải JSON' }] } }] });
  assert.equal((await summarizeNeed(turns, services, 'khoa-gia-lap')).ai, false);
});

test('không có khóa Gemini (nhánh Anthropic): không gọi thêm AI', async () => {
  calls.length = 0;
  const saved = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    const r = await summarizeNeed(turns, services, 'khoa-khac');
    assert.equal(r.ai, false);
    assert.equal(calls.length, 0);
  } finally { process.env.GEMINI_API_KEY = saved; }
});
