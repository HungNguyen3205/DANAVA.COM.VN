import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMPAIGN_LIMITS, DEFAULT_THEME, THEME_LIMITS, blankDoc, cleanCampaignDoc, cleanTheme, hasUnpublished, publicState, slugifyCampaign, themeVars, validCampaignSlug, type CampaignDoc
} from '../lib/campaign.ts';
import { CAMPAIGN_TEMPLATES, FIRST_CAMPAIGN, templateById } from '../lib/campaign-templates.ts';
import { newBlock, okVideo, videoEmbed } from '../lib/page-blocks.ts';

const ok = (v: unknown) => { const d = cleanCampaignDoc(v); assert.notEqual(typeof d, 'string', `phải hợp lệ: ${String(d)}`); return d as CampaignDoc; };
const bad = (v: unknown) => assert.equal(typeof cleanCampaignDoc(v), 'string');

test('cleanTheme: màu sai / font lạ / độ đậm lạ bị từ chối, số ngoài giới hạn bị kẹp', () => {
  assert.deepEqual(cleanTheme({}), DEFAULT_THEME);
  for (const c of ['red', '#fff', '#12345g', '#1234567', 'rgb(0,0,0)', '#123456;background:url(x)', 123, null])
    assert.equal(typeof cleanTheme({ accent: c }), 'string', `màu ${String(c)}`);
  assert.equal((cleanTheme({ accent: '#ABCDEF' }) as { accent: string }).accent, '#abcdef');
  assert.equal(typeof cleanTheme({ headingFont: 'comic' }), 'string');
  assert.equal(typeof cleanTheme({ bodyFont: 'toString' }), 'string', 'không nhận khoá của prototype');
  assert.equal(typeof cleanTheme({ bodyFont: '__proto__' }), 'string');
  assert.equal(typeof cleanTheme({ headingWeight: 900 }), 'string');
  assert.equal(typeof cleanTheme({ button: 'circle' }), 'string');
  assert.equal(typeof cleanTheme('x'), 'string');
  assert.equal(typeof cleanTheme([]), 'string');
  const t = cleanTheme({ headingScale: 999, radius: -5, container: 100, spacing: 1e9 });
  assert.ok(typeof t !== 'string');
  assert.equal(t.headingScale, THEME_LIMITS.headingScale[1]);
  assert.equal(t.radius, THEME_LIMITS.radius[0]);
  assert.equal(t.container, THEME_LIMITS.container[0]);
  assert.equal(t.spacing, THEME_LIMITS.spacing[1]);
  const t2 = cleanTheme({ radius: 'NaN', spacing: Infinity });
  assert.ok(typeof t2 !== 'string');
  assert.equal(t2.radius, DEFAULT_THEME.radius);
  assert.equal(t2.spacing, DEFAULT_THEME.spacing);
  // khoá lạ bị bỏ, không lọt vào theme
  const t3 = cleanTheme({ evil: 'x', primary: '#000000' }) as Record<string, unknown>;
  assert.equal('evil' in t3, false);
  // biến CSS luôn có giá trị
  for (const [k, v] of Object.entries(themeVars(DEFAULT_THEME))) assert.ok(k.startsWith('--cp-') && v, k);
});

test('cleanCampaignDoc: giới hạn khối, khối lạ, trùng mã, kích thước', () => {
  ok(blankDoc());
  bad(null); bad('x'); bad({}); bad({ blocks: 'x' });
  const many = Array.from({ length: CAMPAIGN_LIMITS.blocks + 1 }, () => newBlock('text'));
  bad(blankDoc(many));
  ok(blankDoc(many.slice(0, CAMPAIGN_LIMITS.blocks)));
  bad(blankDoc([{ id: 'abcd1234', type: 'script', data: {} } as never]));
  bad(blankDoc([{ ...newBlock('text'), data: { ...newBlock('text').data, onClick: 'x' } }]));
  bad(blankDoc([{ ...newBlock('text'), id: 'x' }]));
  const b = newBlock('text');
  bad(blankDoc([b, { ...newBlock('text'), id: b.id }]));
  bad({ ...blankDoc(), theme: { accent: 'javascript:alert(1)' } });
  // quá dài từng trường → khối không hợp lệ
  bad(blankDoc([{ ...b, data: { ...b.data, title: 'x'.repeat(100_000) } }]));
});

test('cleanCampaignDoc: chuỗi kiểu XSS vẫn chỉ là dữ liệu chữ, đường dẫn xấu bị từ chối', () => {
  const xss = '<script>alert(1)</script><img src=x onerror=alert(1)>';
  const h = newBlock('cHero');
  const d = ok(blankDoc([{ ...h, data: { ...h.data, title: xss } }]));
  assert.equal(d.blocks[0].data.title, xss, 'giữ nguyên dạng chữ, React tự escape khi hiển thị');
  const seo = ok({ ...blankDoc(), seo: { title: xss, description: '"><svg onload=1>', image: '', canonical: '', noindex: 'yes' } });
  assert.equal(seo.seo.title, xss);
  assert.equal(seo.seo.noindex, false, 'noindex chỉ nhận true thật');
  for (const href of ['javascript:alert(1)', 'http://evil.com', '//evil.com', 'data:text/html,x', 'https://evil.com/"onmouseover=1', 'vbscript:x'])
    bad({ ...blankDoc(), sticky: { label: 'x', href } });
  for (const href of ['javascript:alert(1)', '//evil.com', 'http://evil.com'])
    bad(blankDoc([{ ...h, data: { ...h.data, primaryHref: href } }]));
  for (const c of ['javascript:alert(1)', '#neo', 'http://x.com', '//x.com']) bad({ ...blankDoc(), seo: { canonical: c } });
  assert.equal(ok({ ...blankDoc(), seo: { canonical: 'https://danava.com.vn/campaign/x/' } }).seo.canonical, 'https://danava.com.vn/campaign/x/');
  for (const img of ['https://evil.com/a.webp', '/assets/../secret.webp', 'javascript:x', '/assets/a.gif']) bad({ ...blankDoc(), seo: { image: img } });
  bad({ ...blankDoc(), webinarId: "x' OR 1=1 --" });
  assert.equal(ok({ ...blankDoc(), sticky: {} }).sticky.href, '#dang-ky');
  for (const href of ['#dang-ky', '/lien-he/', 'https://danava.com.vn/a?b=1', '']) ok({ ...blankDoc(), sticky: { label: 'x', href } });
});

test('publicState: nháp, đang chạy, hẹn giờ trước/sau, tạm dừng, lưu trữ', () => {
  const now = 1_000_000, P = {};
  assert.equal(publicState({ status: 'draft', publishAt: null, published: null }, now), 'hidden');
  assert.equal(publicState({ status: 'active', publishAt: null, published: null }, now), 'hidden', 'chưa có bản xuất bản → ẩn dù trạng thái lạ');
  assert.equal(publicState({ status: 'draft', publishAt: null, published: P }, now), 'hidden');
  assert.equal(publicState({ status: 'active', publishAt: null, published: P }, now), 'live');
  assert.equal(publicState({ status: 'scheduled', publishAt: now + 1, published: P }, now), 'hidden');
  assert.equal(publicState({ status: 'scheduled', publishAt: now, published: P }, now), 'live');
  assert.equal(publicState({ status: 'scheduled', publishAt: now - 1, published: P }, now), 'live');
  assert.equal(publicState({ status: 'scheduled', publishAt: null, published: P }, now), 'hidden');
  assert.equal(publicState({ status: 'paused', publishAt: null, published: P }, now), 'paused');
  assert.equal(publicState({ status: 'archived', publishAt: null, published: P }, now), 'hidden');
});

test('hasUnpublished', () => {
  assert.equal(hasUnpublished({ version: 1, publishedVersion: null }), true);
  assert.equal(hasUnpublished({ version: 3, publishedVersion: 3 }), false);
  assert.equal(hasUnpublished({ version: 4, publishedVersion: 3 }), true);
});

test('slug chiến dịch: tiếng Việt có dấu, giới hạn độ dài', () => {
  assert.equal(slugifyCampaign('Từ Vận Hành Đến Tăng Trưởng 2026!'), 'tu-van-hanh-den-tang-truong-2026');
  assert.equal(slugifyCampaign('  Ưu đãi — Đặc biệt ĐÀ NẴNG  '), 'uu-dai-dac-biet-da-nang');
  assert.equal(slugifyCampaign('Nghỉ dưỡng & Spa / Yoga'), 'nghi-duong-spa-yoga');
  assert.equal(slugifyCampaign('x'.repeat(200)).length, 80);
  assert.ok(validCampaignSlug(slugifyCampaign('Hội thảo Gym Huế')));
  for (const s of ['from-operation-to-growth', 'abc', 'a1-b2']) assert.equal(validCampaignSlug(s), true, s);
  for (const s of ['ab', 'Abc', 'a--b', '-abc', 'abc-', 'a b c', 'đà-nẵng', '../x', 'a'.repeat(81), 123, null]) assert.equal(validCampaignSlug(s), false, String(s));
});

test('video: chỉ YouTube / Vimeo https và mp4 trong thư viện', () => {
  const good = ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://vimeo.com/123456789', 'https://player.vimeo.com/video/123456789', '/assets/video/intro.mp4', ''];
  for (const v of good) assert.equal(okVideo(v), true, v);
  const evil = ['javascript:alert(1)', 'http://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://evil.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ"><script>', '/assets/../x.mp4', 'https://evil.com/a.mp4', '<iframe src="x">', 'https://vimeo.com/abc'];
  for (const v of evil) { assert.equal(okVideo(v), false, v); assert.equal(videoEmbed(v), null, v); }
  assert.deepEqual(videoEmbed('https://youtu.be/dQw4w9WgXcQ'), { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0' });
  assert.deepEqual(videoEmbed('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10'), { kind: 'iframe', src: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0' });
  assert.deepEqual(videoEmbed('https://vimeo.com/123456789'), { kind: 'iframe', src: 'https://player.vimeo.com/video/123456789' });
  assert.deepEqual(videoEmbed('/assets/video/intro.mp4'), { kind: 'file', src: '/assets/video/intro.mp4' });
  assert.equal(videoEmbed(''), null);
});

test('mọi mẫu chiến dịch qua cleanCampaignDoc nguyên vẹn', () => {
  assert.ok(CAMPAIGN_TEMPLATES.length >= 1);
  for (const t of CAMPAIGN_TEMPLATES) {
    const doc = t.doc();
    const c = cleanCampaignDoc(doc);
    assert.notEqual(typeof c, 'string', `mẫu ${t.id}: ${String(c)}`);
    assert.deepEqual(c, doc, `mẫu ${t.id} không bị đổi khi kiểm tra`);
    // gọi lại cho bản mới (không dùng chung tham chiếu)
    assert.notEqual(t.doc().blocks, doc.blocks);
    // khối có mã cố định → không trùng
    assert.equal(new Set(doc.blocks.map(b => b.id)).size, doc.blocks.length);
  }
  assert.ok(templateById(FIRST_CAMPAIGN.template));
  assert.ok(validCampaignSlug(FIRST_CAMPAIGN.slug));
});
