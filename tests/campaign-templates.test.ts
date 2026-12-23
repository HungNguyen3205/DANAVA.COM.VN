import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { CAMPAIGN_CATEGORIES, cleanCampaignDoc, type CampaignDoc } from '../lib/campaign.ts';
import { CAMPAIGN_TEMPLATES, FIRST_CAMPAIGN, SPEAKER_CAMPAIGN, templateById } from '../lib/campaign-templates.ts';

const PLANNED = ['webinar', 'workshop', 'ra-mat', 'studio', 'digital-marketing', 'website', 'setup-gym', 'ai-automation', 'su-kien', 'thu-khach'];

/** Gom mọi chuỗi trong tài liệu (khối + SEO) để soi nội dung */
const strings = (v: unknown, out: string[] = []): string[] => {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) v.forEach(x => strings(x, out));
  else if (v && typeof v === 'object') Object.values(v).forEach(x => strings(x, out));
  return out;
};
/** Đường dẫn ảnh /assets/… trong tài liệu */
const images = (doc: CampaignDoc) => strings(doc).filter(s => /^\/assets\/.+\.(webp|png|jpe?g|svg)$/.test(s));

test('thư viện mẫu: đủ 10 loại đã lên kế hoạch + trang trống, id không trùng', () => {
  const ids = CAMPAIGN_TEMPLATES.map(t => t.id);
  assert.equal(new Set(ids).size, ids.length, 'id mẫu bị trùng');
  for (const id of PLANNED) assert.ok(templateById(id), `thiếu mẫu ${id}`);
  assert.ok(templateById('trong') && templateById('dien-gia'));
  assert.ok(templateById(FIRST_CAMPAIGN.template) && templateById(SPEAKER_CAMPAIGN.template));
});

test('mỗi mẫu: danh mục hợp lệ, tài liệu qua kiểm tra lưu, mã khối không trùng, ảnh có thật', () => {
  for (const t of CAMPAIGN_TEMPLATES) {
    assert.ok((CAMPAIGN_CATEGORIES as readonly string[]).includes(t.category), `mẫu ${t.id}: danh mục "${t.category}" không có trong danh sách`);
    assert.ok(t.label && t.desc, `mẫu ${t.id}: thiếu tên / mô tả`);
    const doc = t.doc();
    const c = cleanCampaignDoc(doc);
    assert.notEqual(typeof c, 'string', `mẫu ${t.id}: ${String(c)}`);
    assert.deepEqual(c, doc, `mẫu ${t.id} không bị đổi khi kiểm tra`);
    const bids = doc.blocks.map(b => b.id);
    assert.equal(new Set(bids).size, bids.length, `mẫu ${t.id}: mã khối trùng`);
    assert.ok(doc.blocks.length >= 1);
    for (const src of images(doc)) assert.ok(existsSync(join(process.cwd(), 'public', src)), `mẫu ${t.id}: ảnh không tồn tại ${src}`);
    assert.notEqual(t.doc().blocks, doc.blocks, 'mỗi lần gọi là bản mới');
  }
});

test('mã khối không trùng giữa các mẫu (dễ truy vết khi sửa)', () => {
  const all = CAMPAIGN_TEMPLATES.flatMap(t => t.doc().blocks.map(b => b.id));
  assert.equal(new Set(all).size, all.length);
});

test('mẫu có form: webinar / workshop dùng form đăng ký webinar, mẫu khác dùng form khách hàng (#dang-ky)', () => {
  const webinarLike = new Set(['webinar', 'dien-gia', 'workshop']);
  for (const t of CAMPAIGN_TEMPLATES) {
    if (t.id === 'trong') continue;
    const types = t.doc().blocks.map(b => b.type);
    if (webinarLike.has(t.id)) assert.ok(types.includes('register'), `mẫu ${t.id} cần khối register`);
    else {
      assert.ok(types.includes('form'), `mẫu ${t.id} cần khối form`);
      assert.ok(!types.includes('register') && !types.includes('schedule'), `mẫu ${t.id} không gắn webinar`);
    }
  }
});

test('mẫu mới không bịa số liệu, đánh giá, lời khen hay giá', () => {
  const NEW = PLANNED.filter(id => !['webinar', 'thu-khach'].includes(id));
  const forbidden = [/%/, /khách hàng hài lòng/i, /★|⭐|\d\s*sao\b/i, /\d[\d.,]*\s*(đ|đồng|vnđ|vnd)\b/i, /\b\d{2,}\+/, /hàng (nghìn|trăm|ngàn)/i, /cam kết (doanh thu|tăng)/i, /\btop\s*\d/i, /số 1\b/i];
  for (const id of NEW) {
    const text = strings(templateById(id)!.doc()).join('\n');
    for (const re of forbidden) assert.ok(!re.test(text), `mẫu ${id} có nội dung cấm: ${re} → ${text.match(re)?.[0]}`);
  }
});
