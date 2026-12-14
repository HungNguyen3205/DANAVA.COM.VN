import test from 'node:test';
import assert from 'node:assert/strict';
import { KB_SEED, articlesForPrompt, cleanArticle, fold, inEffect, kbStatus, searchArticles, usableArticles, vnToday, type KbArticle, type KbRecord } from '../lib/anna-kb.ts';

const live = (a: KbArticle, version = 1) => ({ ...a, version, reviewedBy: 'Chủ website', reviewedAt: 0 });
const rec = (a: KbArticle, approved = true): KbRecord => ({ draft: a, live: approved ? live(a) : null, updatedAt: 0, updatedBy: 'x' });
const seed = (id: string) => KB_SEED.find(a => a.id === id)!;

test('cleanArticle: kiểm tra mã, tiêu đề, câu trả lời, ngày', () => {
  const ok = { id: 'studio-003', title: ' Thử ', answer: 'Trả lời', product: 'danava-studio', questions: 'a\n\na\nb', tags: ['Pilates', ''] };
  const a = cleanArticle(ok);
  assert.equal(typeof a, 'object');
  if (typeof a === 'string') return;
  assert.equal(a.id, 'STUDIO-003');
  assert.equal(a.title, 'Thử');
  assert.equal(a.audience, 'public');
  assert.deepEqual(a.questions, ['a', 'b']);
  assert.deepEqual(a.tags, ['pilates']);
  assert.equal(typeof cleanArticle({ ...ok, id: 'x' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, id: 'A B' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, title: '' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, answer: '  ' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, product: 'Có dấu' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, effectiveFrom: '2026-12-31', expiresAt: '2026-01-01' }), 'string');
  assert.equal(typeof cleanArticle({ ...ok, expiresAt: '31/12/2026' }), 'string');
  assert.equal(typeof cleanArticle(null), 'string');
});

test('bộ bài mẫu đều hợp lệ và đúng phạm vi', () => {
  assert.equal(KB_SEED.length, 8);
  for (const a of KB_SEED) assert.deepEqual(cleanArticle(a), a, a.id);
  assert.deepEqual(KB_SEED.filter(a => a.audience === 'internal').map(a => a.id).sort(), ['SALES-001', 'SUPPORT-001']);
});

test('kbStatus: nháp / đã duyệt / có sửa chờ duyệt', () => {
  const a = seed('WEB-001');
  assert.equal(kbStatus({ draft: a, live: null }), 'draft');
  assert.equal(kbStatus({ draft: a, live: live(a, 3) }), 'approved');
  assert.equal(kbStatus({ draft: { ...a, answer: a.answer + ' thêm' }, live: live(a) }), 'changed');
});

test('usableArticles: chỉ bản đã duyệt, công khai, còn hiệu lực', () => {
  const today = '2026-12-13';
  const records = [
    rec(seed('COMPANY-001')),
    rec(seed('WEB-001'), false),
    rec(seed('SALES-001')),
    rec({ ...seed('EVENT-001'), expiresAt: '2026-12-12' }),
    rec({ ...seed('GO-001'), effectiveFrom: '2026-12-14' }),
    rec({ ...seed('STUDIO-002'), expiresAt: today })
  ];
  assert.deepEqual(usableArticles(records, 'public', today).map(a => a.id), ['COMPANY-001', 'STUDIO-002']);
  assert.deepEqual(usableArticles(records, 'all', today).map(a => a.id), ['COMPANY-001', 'SALES-001', 'STUDIO-002']);
  // Bản sửa chưa duyệt không lọt ra: ANNA vẫn dùng bản đã duyệt
  const changed: KbRecord = { ...rec(seed('WEB-001')), draft: { ...seed('WEB-001'), answer: 'BẢN NHÁP' } };
  assert.notEqual(usableArticles([changed], 'public', today)[0].answer, 'BẢN NHÁP');
});

test('inEffect và vnToday theo giờ Việt Nam', () => {
  assert.equal(vnToday(Date.UTC(2026, 11, 12, 18, 0)), '2026-12-13');
  assert.ok(inEffect({ effectiveFrom: '', expiresAt: '' }, '2026-12-13'));
  assert.ok(!inEffect({ effectiveFrom: '', expiresAt: '2026-12-12' }, '2026-12-13'));
});

test('tìm kiếm không phân biệt dấu, trả đúng bài', () => {
  assert.equal(fold('Đà Nẵng, Pilates!'), 'da nang pilates');
  const pub = usableArticles(KB_SEED.map(a => rec(a)), 'public');
  const top = (q: string) => searchArticles(pub, q)[0]?.article.id;
  assert.equal(top('toi co 2 co so pilates thi dung goi nao'), 'STUDIO-001');
  assert.equal(top('Tôi có 2 cơ sở Pilates thì dùng gói nào?'), 'STUDIO-001');
  assert.equal(top('lam website can chuan bi gi'), 'WEB-001');
  assert.equal(top('nhà xe khách dùng DANAVA Go được không'), 'GO-001');
  assert.deepEqual(searchArticles(pub, 'thời tiết hôm nay thế nào'), []);
  assert.deepEqual(searchArticles(pub, ''), []);
  // Bài nội bộ không bao giờ được tìm thấy ở phía công khai
  assert.ok(!searchArticles(pub, 'bàn giao khách cho sales').some(h => h.article.audience === 'internal'));
});

test('articlesForPrompt có tiêu đề, mã và câu trả lời chuẩn', () => {
  const s = articlesForPrompt([seed('WEB-001')]);
  assert.match(s, /\[WEB-001\]/);
  assert.ok(s.includes(seed('WEB-001').answer));
});
