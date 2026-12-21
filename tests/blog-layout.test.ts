import test from 'node:test';
import assert from 'node:assert/strict';
import { blogLayout, DEFAULT_BLOG_LAYOUT, planBlogLayout, validBlogLayout } from '../lib/blog-layout.ts';
import { initial, validateContent } from '../lib/content.ts';
import { normalizeContent } from '../lib/content-defaults.ts';

test('bố cục blog: dữ liệu cũ giữ giao diện mặc định và không thêm dữ liệu khi đọc', () => {
  const data = structuredClone(initial);
  assert.equal(data.blogLayout, undefined);
  assert.equal(validateContent(data), true);
  assert.deepEqual(blogLayout(data.blogLayout), DEFAULT_BLOG_LAYOUT);
  assert.equal(normalizeContent(data).blogLayout, undefined);
  assert.deepEqual(blogLayout({ columns: 4 }), { ...DEFAULT_BLOG_LAYOUT, columns: 4 });
});

test('bố cục blog: chỉ nhận cấu hình hợp lệ, không nhận CSS/khóa tùy ý', () => {
  for (const bad of [null, [], 'grid', { columns: 0 }, { columns: 20 }, { columns: '4' }, { mode: 'html' },
    { gap: 'url(javascript:1)' }, { imageRatio: '100vw' }, { showDate: 'false' }, { css: 'body{}' }, { featuredPostId: 'x'.repeat(101) }]) {
    assert.equal(validBlogLayout(bad), false, JSON.stringify(bad));
    assert.deepEqual(blogLayout(bad as never), DEFAULT_BLOG_LAYOUT);
    assert.equal(validateContent({ ...initial, blogLayout: bad }), false);
  }
  for (const mode of ['magazine', 'grid', 'list'] as const) {
    const layout = { ...DEFAULT_BLOG_LAYOUT, mode, columns: 4 as const, showExcerpt: false, imageRatio: 'square' as const };
    assert.equal(validBlogLayout(layout), true);
    assert.equal(validateContent({ ...initial, blogLayout: layout }), true);
  }
});

test('xuất bản bố cục không xuất bản bài nháp hoặc chỉnh sửa chưa đăng ở khu vực khác', () => {
  const published = structuredClone(initial);
  const working = structuredClone(published);
  working.headline = 'Chỉ có trong bản nháp';
  working.posts.push({ id: 'draft-only', slug: 'bai-chua-dang', title: 'Bài chưa đăng', category: '', date: '2026-12-21', body: 'Nội dung', published: false });
  working.posts[0].title = 'Tiêu đề sửa chưa đăng';
  const layout = blogLayout({ columns: 4, mode: 'grid' });
  const plan = planBlogLayout(published, working, layout);
  assert.deepEqual(plan.data.posts, published.posts);
  assert.equal(plan.data.headline, published.headline);
  assert.deepEqual(plan.keepDraft?.posts, working.posts);
  assert.equal(plan.keepDraft?.headline, working.headline);
  assert.deepEqual(plan.data.blogLayout, layout);
  assert.deepEqual(plan.keepDraft?.blogLayout, layout);
  assert.equal(published.blogLayout, undefined, 'không sửa dữ liệu nguồn');
  assert.equal(working.blogLayout, undefined);
  assert.equal(planBlogLayout(published, published, layout).keepDraft, null, 'không tạo nháp dư khi chỉ đổi bố cục');
});

test('cột bên bài viết: quảng cáo chỉ nhận đường dẫn an toàn, tối đa 2 ô', () => {
  const ad = { title: 'Dùng thử DANAVA Studio', text: 'Quản lý hội viên trên một nền tảng.', button: 'Đăng ký', href: '/lien-he/', image: '', tone: 'navy' as const };
  const ok = (sidebar: unknown) => validBlogLayout({ sidebar });
  assert.equal(ok({ ads: [], search: true, topics: true, latest: true }), true);
  assert.equal(ok({ ads: [ad, { ...ad, image: '/assets/qc.webp', button: '', href: 'https://danava.vn/', tone: 'orange' }], search: false, topics: true, latest: false }), true);
  for (const bad of [
    { ...ad, href: 'javascript:alert(1)' }, { ...ad, href: '//evil.vn' }, { ...ad, href: 'http://evil.vn' }, { ...ad, image: 'data:image/png;base64,x' },
    { ...ad, tone: 'red' }, { ...ad, title: 'x'.repeat(91) }, { ...ad, title: '', image: '' }, { ...ad, button: '', image: '' }, { ...ad, html: '<b>' }
  ]) assert.equal(ok({ ads: [bad], search: true, topics: true, latest: true }), false, JSON.stringify(bad));
  assert.equal(ok({ ads: [ad, ad, ad], search: true, topics: true, latest: true }), false);
  assert.equal(ok({ ads: [], search: 'yes', topics: true, latest: true }), false);
  assert.equal(validateContent({ ...initial, blogLayout: { sidebar: { ads: [ad], search: true, topics: true, latest: true } } }), true);
});
