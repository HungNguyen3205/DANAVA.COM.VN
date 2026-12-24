import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRegistration } from '../lib/webinar.ts';

const base = { name: 'Nguyễn Văn A', phone: '0935917677', sessionId: 'ws_abcdef12', consent: true };

test('form /webinar/ (requireEmail): thiếu email bị chặn ở máy chủ', () => {
  assert.equal(typeof cleanRegistration({ ...base, email: '', requireEmail: true }), 'string');
  assert.equal(typeof cleanRegistration({ ...base, email: '' }), 'object', 'form cũ vẫn cho bỏ trống email');
});

test('lưu nội dung quan tâm, câu hỏi, đồng ý nhận tin (không bắt buộc) và cắt độ dài', () => {
  const r = cleanRegistration({ ...base, email: 'a@b.vn', requireEmail: true, extra: { interest: 'x'.repeat(300), question: '  Hỏi gì  ', marketing: true } });
  assert.ok(typeof r === 'object');
  assert.equal(r.extra.interest?.length, 150);
  assert.equal(r.extra.question, 'Hỏi gì');
  assert.equal(r.extra.marketing, true);
  const r2 = cleanRegistration({ ...base, email: 'a@b.vn', extra: { marketing: 'yes' } });
  assert.ok(typeof r2 === 'object' && r2.extra.marketing === false, 'chỉ true mới là đồng ý');
});

test('đồng ý tham gia vẫn bắt buộc', () => {
  assert.equal(typeof cleanRegistration({ ...base, email: 'a@b.vn', consent: false, requireEmail: true }), 'string');
});
