import test from 'node:test';
import assert from 'node:assert/strict';
import { COMBO, comboError, visiblePlans, vnd, vndK } from '../lib/combo-gym.ts';
import { block, savedBlock, withBlock } from '../lib/blocks.ts';
import { contentError, initial, validateContent } from '../lib/content.ts';

test('combo phòng tập: mặc định hợp lệ, đúng giá đề xuất và chưa lưu gì khi đọc', () => {
  assert.equal(comboError(COMBO), '');
  const data = structuredClone(initial);
  assert.equal(savedBlock(data, 'combo'), undefined);
  const c = block(data, 'combo');
  assert.equal(c.landing.price, 500_000);
  assert.equal(c.landing.maintain, 1_000_000);
  assert.deepEqual(c.plans.map(p => [p.id, p.price]), [['start', 1_990_000], ['growth', 2_999_000], ['premium', 5_999_000]]);
  assert.equal(c.plans.filter(p => p.highlight).map(p => p.id).join(), 'growth');
  // Mỗi gói đủ ô cho từng dòng so sánh
  for (const p of c.plans) assert.equal(p.compare.length, c.compareRows.length, p.id);
});

test('combo phòng tập: quản trị viên sửa giá, ẩn gói, đổi thứ tự → lưu được', () => {
  const plans = [{ ...COMBO.plans[2], price: 6_500_000 }, { ...COMBO.plans[0], visible: false }, COMBO.plans[1]];
  const data = withBlock(structuredClone(initial), 'combo', { ...COMBO, plans });
  assert.equal(validateContent(data), true);
  assert.deepEqual(visiblePlans(block(data, 'combo')).map(p => p.id), ['premium', 'growth']);
  assert.equal(block(data, 'combo').plans[0].price, 6_500_000);
});

test('combo phòng tập: chặn giá sai, mã trùng, ảnh ngoài thư viện, khóa lạ', () => {
  const bad = (combo: unknown) => withBlock(structuredClone(initial), 'combo', combo);
  const price = bad({ ...COMBO, plans: [{ ...COMBO.plans[0], price: 1990.5 }] });
  assert.equal(validateContent(price), false);
  assert.match(contentError(price) || '', /Combo phòng tập.*giá/);
  assert.equal(validateContent(bad({ ...COMBO, plans: [COMBO.plans[0], { ...COMBO.plans[1], id: 'start' }] })), false);
  assert.equal(validateContent(bad({ ...COMBO, hero: { ...COMBO.hero, image: 'https://evil.example/x.png' } })), false);
  assert.equal(validateContent(bad({ ...COMBO, studioUrl: 'javascript:alert(1)' })), false);
  assert.equal(validateContent(bad({ ...COMBO, extra: 1 })), false);
  assert.equal(validateContent(bad({ ...COMBO, plans: [{ ...COMBO.plans[0], price: '1990000' }] })), false);
});

test('combo phòng tập: định dạng giá', () => {
  assert.equal(vnd(1_990_000), '1.990.000');
  assert.equal(vndK(2_999_000), '2.999K');
  assert.equal(vndK(500_000), '500K');
});

test('combo phòng tập: hệ sinh thái, quy trình, ảnh, logo sửa được; dữ liệu lưu trước đó (chưa có các ô này) vẫn hợp lệ', () => {
  // Bản lưu cũ: không có logos/chips/eco/flow/values/shots/app → vẫn lưu được, khi đọc lấy mặc định
  const old: Record<string, unknown> = structuredClone(COMBO);
  for (const k of ['logos', 'chips', 'eco', 'flow', 'values', 'shots', 'app']) delete old[k];
  const legacy = withBlock(structuredClone(initial), 'combo', old);
  assert.ok(validateContent(legacy), contentError(legacy) || '');
  assert.equal(block(legacy, 'combo').eco.length, 3);
  assert.equal(block(legacy, 'combo').flow.length, 5);

  const v = structuredClone(COMBO);
  v.eco[0].title = 'Marketing đa kênh'; v.eco[0].items.push('Livestream');
  v.flow.pop(); v.values = ['Một giá trị'];
  v.shots = [{ src: '/assets/uploads/anh-moi.webp', title: 'Ảnh mới' }];
  v.logos = ['kien-gym']; v.chips = ['Check-in QR', ''];
  const data = withBlock(structuredClone(initial), 'combo', v);
  assert.ok(validateContent(data), contentError(data) || '');
  assert.equal(block(data, 'combo').eco[0].items.at(-1), 'Livestream');

  const bad = structuredClone(COMBO); bad.shots[0].src = 'https://example.com/x.webp';
  assert.match(comboError(bad), /Thư viện/);
  const many = structuredClone(COMBO); many.chips = ['a', 'b', 'c', 'd'];
  assert.match(comboError(many), /quá nhiều/);
});
