/**
 * Bảo toàn dữ liệu khi soạn bài (Quản trị → Bài viết):
 *  - bài cũ (format trống) mở ra / sửa thông tin → body y nguyên; sửa nội dung → dạng khối không mất chữ, ảnh, đề mục; hoàn tác về đúng bài cũ
 *  - bài dạng khối đủ mọi loại khối: mở → body y nguyên; sửa một đoạn → các khối khác ghi ra y nguyên
 *  - chèn ảnh đúng chỗ (tiếng Việt), khung ảnh trống
 *  - lưu nháp bài đang công khai, quyền chỉ lưu nháp, đổi đường dẫn / tiêu đề bài đang công khai
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Post } from '../lib/content.ts';
import { blockText, blocksOf, parseArticleBody, parseBlocks, serializeBlocks, tocOf, type ArticleBlock } from '../lib/article.ts';
import { editItems, editMeta, emptyHistory, openDoc, record, stamp, stepHistory, toItems, toPost, type Doc } from '../components/admin/post/postDocCore.ts';
import { insertAt, type Item } from '../components/admin/post/placeTools.ts';
import { can } from '../lib/permissions.ts';

const dir = mkdtempSync(join(tmpdir(), 'danava-preserve-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST; delete process.env.GEMINI_API_KEY;
const { closeDb, getContent, getWorkingContent, writeContent } = await import('../lib/database.ts');
const { cleanPost, postHash, savePost } = await import('../lib/posts-db.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const legacy = (id: string, body: string): Post => ({ id, slug: `bai-${id}`, title: `Bài ${id}`, category: 'Kiến thức', date: '2024-04-16', body, published: true, source: 'wordpress', excerpt: 'Tóm tắt', image: '/assets/blog/bia.webp' });

/* Bài cũ thật thường gặp: chữ hoa làm đề mục, đánh số, ảnh liền nhau, trích dẫn, khoảng trắng lạ và chữ trùng ký hiệu của dạng khối. */
const LEGACY_BODIES = [
  'BẠN ĐÃ BAO GIỜ ĐỌC “BẢN HƯỚNG DẪN” CHƯA?\n\nĐoạn mở đầu có dấu: Đà Nẵng, tháng 5.\n\n![Sân khấu chính](/assets/blog/a.webp)\n![Khán giả](/assets/blog/b.jpg)\n\n1. Giới thiệu\nNội dung mục một.\n\n2. Lịch trình\n- Sáng: khai mạc\n- Chiều: hội thảo\n* Tối: giao lưu\n\n> Câu trích dẫn của diễn giả\n\n“Câu nói trong ngoặc kép”',
  '   Dòng có khoảng trắng đầu   \n\n\n\nDòng sau ba dòng trống\t\n## Đề mục Markdown\n### Đề mục phụ\nBước 1: Chuẩn bị\nBước 2- Thực hiện\nI. Phần một\n1.1 Mục con\n1.2 Mục con hai',
  'Chữ **đậm giả** và *nghiêng giả* không được hiểu là định dạng.\n:::meo\nkhông phải khung mẹo\n:::\n- [ ] không phải checklist\n- [x] cũng không\n![x](y)\n![ảnh ngoài](https://example.com/a.png)\n[liên kết](/lien-he/) giữ nguyên chữ\n\\ gạch chéo và \\* sao thoát\n| không | phải | bảng |\n? không phải câu hỏi\n— không phải nguồn\n#### bốn dấu thăng\n# một dấu thăng',
  '![Ảnh 1](/assets/a.webp)\n\n![Ảnh 2](/assets/b.png)\nĐoạn giữa hai nhóm ảnh\n![Ảnh \"3\"](/assets/c.jpeg)\nĐỀ MỤC VIẾT HOA\nĐỀ MỤC VIẾT HOA\nđoạn cuối không dấu chấm',
  'Một dòng duy nhất'
];

/** Chữ người đọc thấy của bài cũ, theo đúng cách trang công khai đang đọc. */
const legacyView = (body: string) => parseArticleBody(body).blocks.map(o => (o.type === 'images' ? o.images!.map(i => `[${i.src}|${i.alt}]`).join(' ') : o.items ? o.items.join('\n') : o.text!));
const blockView = (blocks: ArticleBlock[]) => blocks.map(b => (b.t === 'images' ? b.images.map(i => `[${i.src}|${i.caption}]`).join(' ') : blockText(b)));

test('bài cũ: mở rồi ghi ra không đổi gì (body, format, mọi trường)', () => {
  for (const body of LEGACY_BODIES) {
    const p = legacy('cu', body), d = openDoc(p);
    assert.equal(d.touched, false);
    assert.deepEqual(toPost(d), p);
    assert.equal(toPost(d).format, undefined);
    assert.equal(stamp(toPost(d)), stamp(p), 'mở bài không báo "chưa lưu"');
  }
});

test('bài cũ: sửa tiêu đề, danh mục, ảnh bìa, tóm tắt, SEO, đường dẫn, thẻ → body giữ y nguyên, vẫn là bài cũ', () => {
  for (const body of LEGACY_BODIES) {
    const p = legacy('cu', body);
    let d = openDoc(p);
    for (const patch of [{ title: 'Tiêu đề mới' }, { topicId: 'su-kien' }, { image: '/assets/blog/bia-moi.webp' }, { excerpt: 'Tóm tắt mới' }, { seoTitle: 'SEO', seoDescription: 'Mô tả' }, { slug: 'duong-dan-moi' }, { tags: ['Yoga', 'Đà Nẵng'] }] as Partial<Post>[]) d = editMeta(d, patch);
    const out = toPost(d);
    assert.equal(d.touched, false);
    assert.equal(out.body, body);
    assert.equal('format' in out, false);
    assert.equal(out.title, 'Tiêu đề mới'); assert.deepEqual(out.tags, ['Yoga', 'Đà Nẵng']);
  }
});

test('bài cũ: sửa nội dung → dạng khối, không mất chữ / ảnh / đề mục / neo; hoàn tác về đúng bài cũ', () => {
  for (const body of LEGACY_BODIES) {
    const p = legacy('cu', body), d0 = openDoc(p);
    // sửa đoạn văn đầu tiên (thêm chữ ở cuối)
    const at = d0.items.findIndex(i => i.b.t === 'p');
    const d1 = editItems(d0, items => items.map((x, i) => (i === at && x.b.t === 'p' ? { ...x, b: { ...x.b, text: x.b.text + ' (đã sửa)' } } : x)))!;
    assert.ok(d1 && d1.touched);
    const out = toPost(d1);
    assert.equal(out.format, 2);
    const got = blockView(parseBlocks(out.body)), want = legacyView(body);
    // khối rỗng của bài cũ (vd. "> " trống) không có chữ để giữ
    const shown = want.filter(Boolean);
    assert.equal(got.length, shown.length, body.slice(0, 40));
    assert.deepEqual(got, shown.map((x, i) => (i === at ? x + ' (đã sửa)' : x)), body.slice(0, 40));
    assert.deepEqual(tocOf(parseBlocks(out.body)).map(({ index: _i, ...t }) => t), parseArticleBody(body).toc, 'đề mục và id neo giữ nguyên');
    assert.equal(out.title, p.title); assert.equal(out.slug, p.slug); assert.equal(out.image, p.image);

    // hoàn tác: về đúng Doc ban đầu → ghi ra đúng bài cũ (body cũ, không format)
    const h = record(emptyHistory(), d0, '', 1000);
    const back = stepHistory(h, d1, 'undo')!;
    assert.equal(back.doc, d0);
    assert.deepEqual(toPost(back.doc), p);
    const again = stepHistory(back.h, back.doc, 'redo')!;
    assert.deepEqual(toPost(again.doc), out);
  }
});

test('bài cũ có sẵn trong dữ liệu mẫu: mở / sửa thông tin không đổi body; sửa nội dung không mất chữ', async () => {
  const { initial } = await import('../lib/content.ts');
  for (const p of initial.posts.filter(x => x.format !== 2)) {
    assert.deepEqual(toPost(openDoc(p)), p, p.slug);
    assert.equal(toPost(editMeta(openDoc(p), { title: 'Khác' })).body, p.body, p.slug);
    const d = editItems(openDoc(p), items => [...items])!; // "sửa" không đổi chữ: vẫn chuyển dạng khối
    const out = toPost(d);
    assert.deepEqual(blockView(parseBlocks(out.body)), legacyView(p.body).filter(Boolean), p.slug);
  }
});

test('lịch sử hoàn tác: gõ liền cùng tag gộp một bước, khác tag / quá 1,2 giây thành bước mới; bước mới xóa phần làm lại', () => {
  const a = openDoc(legacy('h', 'A')), b = editMeta(a, { title: 'b' }), c = editMeta(b, { title: 'c' }), e = editMeta(c, { title: 'e' });
  let h = record(emptyHistory(), a, 'go', 1000);
  h = record(h, b, 'go', 1500);
  assert.equal(h.past.length, 1, 'gộp');
  h = record(h, c, 'go', 3000);
  assert.equal(h.past.length, 2, 'quá 1,2 giây');
  const u = stepHistory(h, e, 'undo')!;
  assert.equal(u.doc, c); assert.equal(u.h.future.length, 1);
  assert.equal(record(u.h, c, '', 4000).future.length, 0);
  assert.equal(stepHistory(emptyHistory(), a, 'undo'), null);
  assert.equal(editItems(a, items => items), null, 'không đổi khối → không tạo bước');
  assert.equal(editItems(a, () => [])!.items.length, 1, 'xóa hết → còn một đoạn trống');
});

/* ------------------------------------------------------------ Bài dạng khối */
const ALL: ArticleBlock[] = [
  { t: 'h', level: 2, text: 'Giới thiệu sự kiện' },
  { t: 'p', text: 'Đoạn **đậm**, *nghiêng* và [liên kết](/lien-he/).\nDòng hai có dấu: ừ, ỡ, ặ.' },
  { t: 'p', text: '1. Không phải danh sách\n# không phải đề mục\n::: ba chấm' },
  { t: 'h', level: 3, text: 'Lịch trình' },
  { t: 'ul', items: ['Sáng', '[ ] không phải checklist'] },
  { t: 'ol', items: ['Bước đầu', 'Bước sau'] },
  { t: 'check', items: ['Mang giày', 'Mang nước'] },
  { t: 'images', images: [{ src: '/assets/a.webp', alt: 'Sân [khấu]', caption: 'Chú "thích"' }, { src: '/assets/b.png', alt: '', caption: '' }] },
  { t: 'images', images: [{ src: '/assets/c.jpg', alt: 'c', caption: 'Ảnh khung' }], layout: 'trai', ratio: '4:3', hint: 'Ảnh khán giả' },
  { t: 'images', images: [], ratio: '16:9', hint: 'Poster sự kiện 1200×675' },
  { t: 'table', rows: [['Hạng mục', 'Giá | VNĐ'], ['Vé', '200.000'], ['', 'x']] },
  { t: 'quote', text: 'Câu nói\n— dòng có gạch', cite: 'Nguyễn Văn A', url: 'https://example.com/x' },
  { t: 'quote', text: 'Không nguồn', cite: '', url: '' },
  { t: 'note', kind: 'meo', text: 'Mẹo\n:::' }, { t: 'note', kind: 'vi-du', text: 'Ví dụ' }, { t: 'note', kind: 'kiem-tra', text: 'Kiểm tra lại giờ' },
  { t: 'faq', items: [{ q: 'Hỏi gì?', a: 'Trả lời\n? không phải câu hỏi' }, { q: 'Hai?', a: '' }] },
  { t: 'cta', kind: 'tu-van', title: 'Cần tư vấn?', text: 'Mô tả: có dấu hai chấm', label: 'Liên hệ', href: '/lien-he/' },
  { t: 'cta', kind: 'giai-phap', title: 'Giải pháp', text: 'Xem', label: 'Xem', href: '/giai-phap/' },
  { t: 'cta', kind: 'demo', title: 'Demo', text: 'Thử', label: 'Đăng ký', href: '/lien-he/?service=danava-studio' }
];
const v2 = (body: string): Post => ({ ...legacy('khoi', body), format: 2 });

test('bài khối đủ mọi loại khối: mở → body y nguyên; sửa một đoạn → các khối khác ghi ra y nguyên', () => {
  const body = serializeBlocks(ALL), p = v2(body);
  assert.deepEqual(parseBlocks(body), ALL);
  const d = openDoc(p);
  assert.deepEqual(toPost(d), p);
  const at = 1;
  const d1 = editItems(d, items => items.map((x, i) => (i === at ? { ...x, b: { t: 'p' as const, text: 'Đoạn đã sửa.' } } : x)))!;
  const after = parseBlocks(toPost(d1).body);
  assert.equal(after.length, ALL.length);
  after.forEach((b, i) => { if (i !== at) assert.equal(serializeBlocks([b]), serializeBlocks([ALL[i]]), `khối ${i} (${ALL[i].t})`); });
  assert.deepEqual(after[at], { t: 'p', text: 'Đoạn đã sửa.' });
});

test('bài khối viết tay / bản cũ (chưa chuẩn hóa): mở rồi ghi ra không đổi body khi chưa sửa', () => {
  const body = '* một\n* hai\n\n1) đầu\n2) sau\n\nĐoạn có cách   ở cuối   \n\n\n\n# Đề mục một dấu\n\n|a|b|\n|---|---|\n|1|2|';
  const p = v2(body), d = openDoc(p);
  assert.equal(toPost(d).body, body, 'chỉ mở bài không được viết lại body');
  assert.equal(stamp(toPost(d)), stamp(p), 'mở bài không báo "chưa lưu"');
  // sửa thật thì mới chuẩn hóa, nội dung vẫn đủ
  const out = toPost(editItems(d, items => [...items])!);
  assert.deepEqual(parseBlocks(out.body).map(blockText), parseBlocks(body).map(blockText));
});

test('bài khối: nơi đổi khối mà quên đánh dấu touched vẫn được ghi lại (không mất chữ âm thầm); sửa thông tin giữ body', () => {
  const body = '* một\n* hai', d = openDoc(v2(body));
  assert.equal(toPost(editMeta(d, { title: 'Mới' })).body, body);
  const changed: Doc = { ...d, items: [...d.items, ...toItems([{ t: 'p', text: 'Thêm' }])] };
  assert.equal(toPost(changed).body, '- một\n- hai\n\nThêm');
  // phục hồi phiên bản (dialogs.tsx): Doc dựng mới từ bài khối → ghi lại từ khối, nội dung y nguyên
  const restored: Doc = { post: v2(body), items: toItems(blocksOf(v2(body))), touched: true };
  assert.deepEqual(parseBlocks(toPost(restored).body), parseBlocks(body));
});

/* --------------------------------------------------------- Chèn ảnh đúng chỗ */
let k = 0;
const fresh = () => `n${k++}`;
const para = (key: string, text: string): Item => ({ key, b: { t: 'p', text } });
const pic = (key: string, src: string): Item => ({ key, b: { t: 'images', images: [{ src, alt: key, caption: '' }] } });

test('tách đoạn tiếng Việt tại mọi vị trí con trỏ: chữ trước + chữ sau = câu gốc', () => {
  const s = 'Xin chào các bạn, hôm nay trời đẹp.';
  assert.equal(s, s.normalize('NFC'));
  for (let pos = 1; pos < s.length; pos++) {
    const r = insertAt([para('a', s)], { key: 'a', pos }, [pic('X', '/assets/x.webp')], fresh);
    const texts = r.map(x => (x.b.t === 'p' ? x.b.text : '[X]'));
    const head = s.slice(0, pos).trimEnd(), tail = s.slice(pos).trimStart();
    assert.deepEqual(texts, [head, '[X]', tail].filter(Boolean), `pos ${pos}`);
    if (!/\s/.test(s[pos - 1]) && !/\s/.test(s[pos])) assert.equal(head + tail, s, `pos ${pos}`);
    else assert.equal(`${head} ${tail}`.trim(), s, `pos ${pos}`);
  }
  // ngay sau chữ có dấu
  for (const after of ['chào', 'bạn', 'đẹp']) {
    const pos = s.indexOf(after) + after.length;
    const r = insertAt([para('a', s)], { key: 'a', pos }, [pic('X', '/assets/x.webp')], fresh);
    assert.equal((r[0].b as { text: string }).text, s.slice(0, pos), after);
  }
});

test('A, B, C + ảnh X giữa A/B, Y giữa B/C → ghi ra → đọc lại vẫn A X B Y C', () => {
  let l: Item[] = [para('a', 'Đoạn A có dấu. Đoạn B ở giữa. Đoạn C cuối.')];
  l = insertAt(l, { key: 'a', pos: 'Đoạn A có dấu.'.length }, [pic('X', '/assets/x.webp')], fresh);
  const b = l[2].key;
  l = insertAt(l, { key: b, pos: 'Đoạn B ở giữa.'.length }, [pic('Y', '/assets/y.webp')], fresh);
  const back = parseBlocks(serializeBlocks(l.map(i => i.b)));
  assert.deepEqual(back.map(x => (x.t === 'p' ? x.text : x.t === 'images' ? x.images[0].src : x.t)), ['Đoạn A có dấu.', '/assets/x.webp', 'Đoạn B ở giữa.', '/assets/y.webp', 'Đoạn C cuối.']);
  // cũng đúng khi đi qua toàn bộ luồng của trình soạn (bài cũ → sửa → lưu → mở lại)
  const d = editItems(openDoc(legacy('anh', 'Đoạn A có dấu. Đoạn B ở giữa. Đoạn C cuối.')), () => l)!;
  assert.deepEqual(blocksOf(toPost(d)), back);
});

test('khung ảnh chưa có ảnh (chỉ gợi ý): giữ qua ghi/đọc, không có chữ hiển thị, không có ảnh để trang công khai hiện', () => {
  const slot: ArticleBlock = { t: 'images', images: [], hint: 'Ảnh sân khấu', ratio: '16:9', layout: 'giua' };
  const back = parseBlocks(serializeBlocks([{ t: 'p', text: 'Trước' }, slot, { t: 'p', text: 'Sau' }]));
  assert.deepEqual(back[1], slot);
  assert.equal(blockText(back[1]), '');
  assert.equal(back[1].t === 'images' && back[1].images.filter(i => i.src).length, 0, 'ArticleBlocks.tsx chỉ hiện ảnh có src');
  // khung không gợi ý, không ảnh → bỏ hẳn
  assert.equal(serializeBlocks([{ t: 'images', images: [], ratio: '1:1' }]), '');
});

/* ----------------------------------------------------- Lưu, xuất bản, quyền */
const A = { id: 'u1', name: 'An' };
const strip = (posts: Post[], id: string) => JSON.stringify(posts.filter(p => p.id !== id));

test('lưu nháp bài đang công khai: bản công khai và các bài khác không đổi', async () => {
  // Database test còn trống: ghi một lần dữ liệu mẫu (lần ghi đầu chuẩn hóa NFC cả kho như database thật đã có sẵn bản ghi)
  const seed = await getContent();
  if (!seed.revision) assert.ok(await writeContent(seed.data, 0, { actor: A }));
  const liveBefore = await getContent(), workBefore = await getWorkingContent();
  const o = workBefore.data.posts.find(p => p.id === 'cong-nang-luong')!;
  const pub = liveBefore.data.posts.find(p => p.id === o.id)!;
  assert.ok(pub.published);
  // người dùng sửa nội dung trong trình soạn → bài chuyển dạng khối
  const d = editItems(editMeta(openDoc(o), { title: 'Tiêu đề nháp' }), items => [...items, { key: 'z', b: { t: 'p', text: 'Đoạn thêm.' } }])!;
  const r = await savePost({ post: cleanPost(toPost(d))!, base: postHash(o), mode: 'draft', session: 's' }, A);
  assert.ok(r.ok, !r.ok ? r.error : '');
  const liveAfter = await getContent(), workAfter = await getWorkingContent();
  assert.deepEqual(liveAfter.data.posts.find(p => p.id === o.id), pub, 'bản công khai y nguyên');
  assert.equal(strip(liveAfter.data.posts, o.id), strip(liveBefore.data.posts, o.id), 'bài công khai khác không đổi');
  assert.equal(strip(workAfter.data.posts, o.id), strip(workBefore.data.posts, o.id), 'bản nháp bài khác không đổi');
  const nd = workAfter.data.posts.find(p => p.id === o.id)!;
  assert.equal(nd.title, 'Tiêu đề nháp'); assert.equal(nd.format, 2); assert.equal(nd.slug, o.slug);
  assert.ok(nd.body.endsWith('Đoạn thêm.'));
});

test('bài cũ đang công khai: đổi tiêu đề không đổi đường dẫn; đổi đường dẫn khi xuất bản tạo chuyển hướng 301', async () => {
  const o = (await getWorkingContent()).data.posts.find(p => p.id === 'thien-tra')!;
  const t = await savePost({ post: cleanPost(toPost(editMeta(openDoc(o), { title: 'Thiền trà — tiêu đề mới' })))!, base: postHash(o), mode: 'publish', session: 's' }, A);
  assert.ok(t.ok, !t.ok ? t.error : '');
  const live1 = (await getContent()).data.posts.find(p => p.id === o.id)!;
  assert.equal(live1.slug, o.slug); assert.equal(live1.title, 'Thiền trà — tiêu đề mới');
  assert.equal(live1.body, o.body, 'chỉ sửa tiêu đề: body bài cũ y nguyên');
  assert.equal(live1.format, undefined);
  const m = await savePost({ post: { ...t.post, slug: 'thien-tra-moi' }, base: t.base, mode: 'publish', session: 's' }, A);
  assert.ok(m.ok, !m.ok ? m.error : '');
  for (const d of [(await getContent()).data, (await getWorkingContent()).data]) assert.ok(d.redirects?.some(r => r.from === `/blogs/${o.slug}/` && r.to === '/blogs/thien-tra-moi/' && r.auto === true), 'có chuyển hướng tự động (proxy.ts trả 301)');
});

test('quyền: tài khoản chỉ lưu nháp (writer) không có quyền xuất bản; route POST chặn mọi action khác "save"', async () => {
  assert.equal(can('writer', 'content.draft'), true);
  assert.equal(can('writer', 'content.publish'), false);
  assert.equal(can('editor', 'content.publish'), true);
  // route handler import '@/…' và next/server nên không nạp được trong node --test: kiểm tra mã nguồn của chốt chặn
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../app/api/admin/posts/route.ts', import.meta.url), 'utf8');
  assert.match(src, /if \(v\.action !== 'save' && !can\(user\.role, 'content\.publish'\)\) return bad\([^)]*403\)/);
  const post = src.slice(src.indexOf('export async function POST'));
  assert.ok(post.indexOf("can(user.role, 'content.publish')") < post.indexOf('savePost('), 'kiểm tra quyền trước khi lưu');
});
