import test from 'node:test';
import assert from 'node:assert/strict';
import { classifySource, cleanCampaign, normalizeStored, DIRECT } from '../lib/traffic-source.ts';

test('nguồn truy cập: mã link giới thiệu, quảng cáo, referrer, trực tiếp', () => {
  const own = 'danava.com.vn';
  assert.equal(classifySource('zalo-oa', '', own), 'Giới thiệu: zalo-oa');
  assert.equal(classifySource('facebook', 'https://l.facebook.com/', own), 'Facebook');
  assert.equal(classifySource('', 'https://m.facebook.com/story', own), 'Facebook');
  assert.equal(classifySource('', 'https://www.google.com.vn/', own), 'Google');
  assert.equal(classifySource('', 'https://chat.zalo.me/', own), 'Zalo');
  assert.equal(classifySource('', 'https://danava.com.vn/doi-ngu/', own), DIRECT, 'từ chính website = trực tiếp');
  assert.equal(classifySource('', '', own), DIRECT);
  assert.equal(classifySource('', 'not a url', own), DIRECT);
  assert.equal(classifySource('', 'https://blog.example.org/a', own), 'blog.example.org');
  // mã bẩn bị bỏ; dữ liệu cũ (tên miền thô) được gom đúng
  assert.equal(cleanCampaign('<script>'), '');
  assert.equal(cleanCampaign(' Chi-Nga '), 'chi-nga');
  assert.equal(normalizeStored('l.facebook.com'), 'Facebook');
  assert.equal(normalizeStored('Trực tiếp'), DIRECT);
  assert.equal(normalizeStored('Giới thiệu: zalo-oa'), 'Giới thiệu: zalo-oa');
});
