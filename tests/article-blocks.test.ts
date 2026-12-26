import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, type Post } from '../lib/content.ts';
import { normalizeContent } from '../lib/content-defaults.ts';
import { blockText, escapeInline, inlineText, legacyToBlocks, linksOf, parseArticleBody, parseBlocks, parseInline, safeHref, serializeBlocks, tocOf, type ArticleBlock } from '../lib/article.ts';
import { MAIN_TOPICS, applyTaxonomy, reviewList, taxonomyReady, topicChoices } from '../lib/blog-taxonomy.ts';
import { checkPost, emptyBrief } from '../lib/post-check.ts';

const all: ArticleBlock[] = [
  { t: 'p', text: 'Đoạn **đậm**, *nghiêng* và [liên kết](/lien-he/).\nDòng hai' },
  { t: 'p', text: '1. Không phải danh sách\n# không phải đề mục\n\\ gạch chéo\n::: ba chấm\n> không trích' },
  { t: 'h', level: 2, text: '1. Đề mục [A]' }, { t: 'h', level: 3, text: 'CHỮ HOA TOÀN BỘ' },
  { t: 'ul', items: ['một', '[ ] không phải checklist', '1.1 mục con'] }, { t: 'ul', items: ['danh sách khác'] },
  { t: 'ol', items: ['đầu', 'sau'] }, { t: 'check', items: ['việc 1', 'việc 2'] },
  { t: 'images', images: [{ src: '/assets/a.webp', alt: 'Phòng [tập] \\ A', caption: 'Chú "thích"' }, { src: '/assets/b.png', alt: '', caption: '' }] },
  { t: 'images', images: [{ src: '/assets/c.jpg', alt: 'c', caption: '' }] },
  { t: 'table', rows: [['Tiêu chí', 'A | B'], ['Giá', ''], ['', 'x']] },
  { t: 'quote', text: 'Câu nói\n— dòng có gạch', cite: 'Nguyễn A', url: 'https://example.com/x' }, { t: 'quote', text: 'Không nguồn', cite: '', url: '' },
  { t: 'note', kind: 'meo', text: 'Mẹo\n- ý 1\n:::' },
  { t: 'faq', items: [{ q: 'Hỏi gì?', a: 'Trả lời\n? không phải câu hỏi' }, { q: 'Hai?', a: '' }] },
  { t: 'cta', kind: 'demo', title: 'Xem thử', text: 'Mô tả: có dấu hai chấm', label: 'Đăng ký', href: '/lien-he/' }
];

test('khối → chữ → khối giữ nguyên, kể cả chữ trùng ký hiệu định dạng', () => {
  assert.deepEqual(parseBlocks(serializeBlocks(all)), all);
  const once = serializeBlocks(all);
  assert.equal(serializeBlocks(parseBlocks(once)), once);
});

test('chuyển mọi bài cũ sang khối không mất chữ, đề mục hay liên kết neo', () => {
  for (const p of initial.posts) {
    const old = parseArticleBody(p.body), next = parseBlocks(serializeBlocks(legacyToBlocks(p.body)));
    assert.deepEqual(tocOf(next).map(({ index: _i, ...t }) => t), old.toc, p.slug);
    assert.equal(next.length, old.blocks.length, p.slug);
    next.forEach((b, i) => {
      const o = old.blocks[i];
      if (o.type === 'images') assert.deepEqual(b.t === 'images' && b.images.map(x => [x.src, x.alt, x.caption]), o.images!.map(x => [x.src, x.alt, x.alt]));
      else assert.equal(blockText(b), o.items ? o.items.join('\n') : o.text, `${p.slug} khối ${i}`);
    });
  }
});

test('chữ có ký hiệu trong bài cũ được thoát đúng', () => {
  for (const s of ['2 * 3 * 4', '[TEAM TUMY]', '**không đậm ở bài cũ**', '[a](https://x.vn)', 'a\\*b', '*nghiêng*']) assert.equal(inlineText(escapeInline(s)), s);
  assert.equal(escapeInline('CẢM ƠN [TEAM TUMY]'), 'CẢM ƠN [TEAM TUMY]');
});

test('liên kết và HTML không an toàn không bao giờ thành mã chạy được', () => {
  for (const h of ['javascript:alert(1)', 'JaVaScript:alert(1)', 'data:text/html,x', '//evil.com', 'vbscript:x', '/a"onclick=', 'https://a b']) assert.equal(safeHref(h), '', h);
  for (const h of ['/lien-he/', 'https://a.vn/x?y=1', 'mailto:a@b.vn', 'tel:+84901', '#muc']) assert.equal(safeHref(h), h);
  assert.equal(parseInline('[bấm](javascript:alert)').some(n => n.k === 'a'), false);
  assert.deepEqual(parseInline('<img src=x onerror=alert(1)>'), [{ k: 't', v: '<img src=x onerror=alert(1)>' }]);
  assert.equal(linksOf(parseBlocks('[x](javascript:1) và [y](/a/)')).length, 1);
});

test('năm danh mục: dùng lại mã cũ, không đổi bài, chạy lại không đổi gì thêm', () => {
  const d = normalizeContent(structuredClone(initial));
  assert.equal(taxonomyReady(d), false);
  const review = reviewList(d);
  assert.ok(review.length > 0 && review.every(r => d.posts.find(p => p.id === r.id)!.topicId !== 'luu-tru'));
  assert.equal(review.find(r => r.id === 'wp-13136')!.suggest, '', 'bài lễ hội pháo hoa không được đoán bừa');
  const next = applyTaxonomy(d);
  assert.equal(taxonomyReady(next), true);
  assert.deepEqual(next.topics!.slice(0, 5).map(t => t.slug), MAIN_TOPICS.map(t => t.slug));
  assert.deepEqual(next.posts, d.posts, 'không chọn bài nào thì không bài nào đổi');
  assert.deepEqual(applyTaxonomy(next), next);
  const moved = applyTaxonomy(d, { 'cong-nang-luong': { topicId: 'yoga-wellness', kind: 'tin-danava' }, 'wp-13136': { topicId: 'khong-co' } });
  const p = moved.posts.find(x => x.id === 'cong-nang-luong')!, o = d.posts.find(x => x.id === 'cong-nang-luong')!;
  assert.deepEqual({ ...p, topicId: o.topicId, kind: undefined }, { ...o, kind: undefined });
  assert.equal(moved.posts.find(x => x.id === 'wp-13136')!.topicId, 'du-lich-su-kien');
  assert.equal(topicChoices(next).length, 5);
  assert.equal(topicChoices(next, 'tin-hoat-dong').length, 6);
});

test('kiểm tra bài: tách lỗi chặn và khuyến nghị, không chặn vì bài ngắn', () => {
  const d = normalizeContent(structuredClone(initial));
  const p: Post = { id: 'x1', slug: 'bai-moi', title: 'Bài mới', category: 'Kiến thức', date: '2026-12-19', body: 'Ngắn thôi.', published: false, format: 2 };
  assert.equal(checkPost(p, d, emptyBrief()).some(f => f.level === 'chan'), false);
  assert.ok(checkPost({ ...p, slug: d.posts[0].slug, title: '' }, d, emptyBrief()).filter(f => f.level === 'chan').length >= 2);
  const f = checkPost({ ...p, body: 'Tăng 40% doanh thu.\n\n![](/assets/a.webp)\n\n> Hay quá\n\nXem [bài](/blogs/khong-ton-tai/) và [cần số liệu]' }, d, emptyBrief()).map(x => x.id);
  for (const id of ['claims', 'alt-1', 'cite-2', 'need-3', 'link-/blogs/khong-ton-tai/']) assert.ok(f.includes(id), id);
});

test('khối ảnh có bố cục và chỗ đặt ảnh: lưu → đọc lại giữ đúng vị trí, bản trơn không đổi', async () => {
  const { serializeBlocks, parseBlocks } = await import('../lib/article.ts');
  const blocks = [
    { t: 'p', text: 'A' },
    { t: 'images', images: [{ src: '/assets/x.webp', alt: 'X', caption: 'Ảnh X' }], layout: 'trai' },
    { t: 'p', text: 'B' },
    { t: 'images', images: [], hint: 'Ảnh lớp tập buổi sáng', ratio: '16:9' },
    { t: 'p', text: 'C' },
    { t: 'images', images: [{ src: '/assets/y.webp', alt: 'Y', caption: '' }] },
  ] as const;
  const text = serializeBlocks(blocks as never);
  assert.deepEqual(parseBlocks(text), blocks);
  assert.ok(text.includes('![Y](/assets/y.webp)') && !text.includes(':::anh\n![Y]'));
  // Khối ảnh trống không gợi ý vẫn bị bỏ khi lưu
  assert.equal(serializeBlocks([{ t: 'images', images: [] }]), '');
  // Bố cục lạ bị bỏ qua, không lỗi
  assert.deepEqual(parseBlocks(':::anh\nbo-cuc: xyz\n![Z](/assets/z.webp)\n:::'), [{ t: 'images', images: [{ src: '/assets/z.webp', alt: 'Z', caption: '' }] }]);
});
