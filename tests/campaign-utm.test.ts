import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanRegistration, sourceLabel, type RegInput } from '../lib/webinar.ts';

const base = { name: 'Nguyễn Văn A', phone: '0935 917 677', sessionId: 'sess_abc123', consent: true };

test('cleanRegistration giữ utm.campaign (slug chiến dịch) và bỏ khoá lạ', () => {
  const r = cleanRegistration({ ...base, utm: { campaign: 'from-operation-to-growth', utm_source: 'facebook', landing: '/campaign/from-operation-to-growth/', hack: 'x', __proto__x: 'y', phone: '0900000000' } }) as RegInput;
  assert.equal(typeof r, 'object');
  assert.equal(r.utm.campaign, 'from-operation-to-growth');
  assert.equal(r.utm.utm_source, 'facebook');
  assert.equal(r.utm.landing, '/campaign/from-operation-to-growth/');
  assert.deepEqual(Object.keys(r.utm).sort(), ['campaign', 'landing', 'utm_source']);
});

test('utm.campaign bị cắt độ dài và bỏ khi không phải chuỗi', () => {
  const long = cleanRegistration({ ...base, utm: { campaign: 'a'.repeat(500) } }) as RegInput;
  assert.equal(long.utm.campaign.length, 120);
  const bad = cleanRegistration({ ...base, utm: { campaign: { x: 1 } } }) as RegInput;
  assert.equal(bad.utm.campaign, undefined);
});

test('dạng lưu khớp truy vấn đếm theo chiến dịch (lib/campaign-db.ts: utm LIKE \'%"campaign":%\')', () => {
  const r = cleanRegistration({ ...base, utm: { campaign: 'fotg', utm_campaign: 'ads-12' } }) as RegInput;
  const stored = JSON.stringify(r.utm);
  assert.ok(stored.includes('"campaign":"fotg"'));
  assert.equal((JSON.parse(stored) as Record<string, string>).campaign, 'fotg');
  // chỉ có utm_campaign (không từ trang chiến dịch) → không bị đếm nhầm
  const other = JSON.stringify((cleanRegistration({ ...base, utm: { utm_campaign: 'ads-12' } }) as RegInput).utm);
  assert.ok(!other.includes('"campaign":'));
  // nhãn nguồn không đổi vì utm.campaign
  assert.equal(sourceLabel({ campaign: 'fotg' }), 'Trực tiếp');
});
