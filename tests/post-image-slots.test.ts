import test from 'node:test';
import assert from 'node:assert/strict';
import { blockText, parseBlocks, serializeBlocks, type ArticleBlock } from '../lib/article.ts';
import { cleanImageSpots, insertSlots, resolveSpots, MAX_SPOTS } from '../lib/post-image-slots.ts';
import { POST_TEMPLATES, placeBlocks, templateOutline } from '../lib/post-templates.ts';
import { strangeNumbers } from '../lib/post-ai.ts';

let n = 0;
const it = (b: ArticleBlock) => ({ key: `k${n++}`, b });
const doc = () => [
  it({ t: 'p', text: 'Mở bài' }),
  it({ t: 'h', level: 2, text: 'Chuẩn bị' }), it({ t: 'p', text: 'Đoạn chuẩn bị' }),
  it({ t: 'h', level: 2, text: 'Bước 1: Tạo gói' }), it({ t: 'images', images: [{ src: '/assets/a.webp', alt: 'a', caption: '' }] }),
  it({ t: 'h', level: 3, text: 'Lưu ý' }), it({ t: 'p', text: 'x' })
];

test('khung bài: ba khung chính có đủ chỗ đặt ảnh, kêu gọi hành động, giữ id cũ', () => {
  const ids = POST_TEMPLATES.map(t => t.id);
  for (const id of ['huong-dan', 'checklist', 'so-sanh', 'case-study', 'tru-cot', 'su-kien']) assert.ok(ids.includes(id), id);
  assert.equal(new Set(ids).size, ids.length);
  for (const name of ['Bài kiến thức SEO', 'Bài hướng dẫn từng bước', 'Bài sự kiện / giới thiệu dịch vụ']) {
    const t = POST_TEMPLATES.find(x => x.name === name)!;
    assert.ok(t, name);
    const slots = t.blocks.filter(b => b.t === 'images');
    assert.ok(slots.length >= 3, `${name}: chỗ ảnh`);
    assert.ok(slots.every(b => b.t === 'images' && b.images.length === 0 && b.hint && b.hint.length <= 200 && b.ratio), `${name}: chỗ ảnh rỗng có gợi ý và khung ảnh`);
    assert.equal(t.blocks.at(-1)!.t, 'cta', `${name}: CTA cuối bài`);
    assert.ok(t.blocks.some(b => b.t === 'faq') && t.blocks.some(b => b.t === 'note'), `${name}: hỏi đáp + khung`);
    assert.ok(t.blocks.filter(b => b.t === 'h' && b.level === 2).length >= 3, `${name}: đề mục`);
  }
  for (const t of POST_TEMPLATES) {
    // Lưu rồi đọc lại không mất chỗ ảnh
    assert.deepEqual(parseBlocks(serializeBlocks(t.blocks)), t.blocks, t.id);
    const all = t.blocks.map(b => (b.t === 'images' ? b.hint || '' : b.t === 'cta' ? `${b.title} ${b.text} ${b.label}` : blockText(b))).join('\n');
    assert.deepEqual(strangeNumbers(all, ''), [], `${t.id}: không có số liệu dựng sẵn`);
    assert.ok(!/\d+\s?(%|lần|khách hàng|hội viên|triệu|năm kinh nghiệm)/i.test(all), `${t.id}: không có kết quả bịa`);
    assert.ok(t.blocks.filter(b => b.t === 'quote').every(b => b.t === 'quote' && b.text.startsWith('[cần') && b.cite.startsWith('[cần')), `${t.id}: trích dẫn chỉ là chỗ trống`);
    assert.ok(!/https?:\/\//.test(all), t.id);
  }
});

test('xem trước khung: đề mục, chỗ ảnh, khung, CTA', () => {
  const rows = templateOutline(POST_TEMPLATES.find(t => t.id === 'huong-dan')!.blocks);
  assert.ok(rows.some(r => r.kind === 'anh' && /bước 1/i.test(r.text) && r.size?.includes('1200×675')));
  assert.ok(rows.some(r => r.kind === 'h2') && rows.at(-1)!.kind === 'cta');
  assert.ok(!rows.some((r, i) => r.kind === 'doan' && rows[i + 1]?.kind === 'doan'));
});

test('đặt khung: cuối bài, sau khối đang chọn, thay toàn bộ; bài trống thì dùng luôn', () => {
  const items = doc(), fresh = [it({ t: 'h', level: 2, text: 'Mới' })];
  assert.deepEqual(placeBlocks(items, fresh, 'cuoi').items.map(x => x.key), [...items, ...fresh].map(x => x.key));
  const mid = placeBlocks(items, fresh, 'tai-cho', items[2].key);
  assert.equal(mid.where, 'tai-cho'); assert.equal(mid.items[3], fresh[0]); assert.equal(mid.items.length, items.length + 1);
  const gone = placeBlocks(items, fresh, 'tai-cho', 'khong-co');
  assert.equal(gone.where, 'cuoi'); assert.equal(gone.items.length, items.length + 1);
  assert.deepEqual(placeBlocks(items, fresh, 'thay').items, fresh);
  const empty = placeBlocks([it({ t: 'p', text: '  ' })], fresh, 'cuoi');
  assert.equal(empty.where, 'thay'); assert.deepEqual(empty.items, fresh);
  assert.equal(items.length, 7); // không sửa mảng gốc
});

test('đầu ra AI chỗ ảnh: bỏ đề mục không có thật, link, phần đã có ảnh, trùng; tối đa 8', () => {
  const blocks = doc().map(x => x.b);
  const r = cleanImageSpots({ spots: [
    { afterHeading: 'Chuẩn bị', hint: 'Ảnh  bàn quầy lễ tân đã sắp xếp', ratio: '4:3' },
    { afterHeading: 'Chuẩn bị', hint: 'trùng đề mục' },
    { afterHeading: 'Không có mục này', hint: 'x' },
    { afterHeading: 'Bước 1: Tạo gói', hint: 'đã có ảnh' },
    { afterHeading: 'Lưu ý', hint: 'Ảnh tại https://evil.vn/a.jpg' },
    { afterHeading: 'Lưu ý', hint: 'xem anh.png' },
    { afterHeading: 'Lưu ý', hint: '' },
    { afterHeading: 'Lưu ý', hint: 'Ảnh <b>chụp</b> màn hình [ghi chú]' },
    { afterHeading: '', hint: 'Ảnh mở bài', ratio: '21:9' },
    'rác', null
  ] }, blocks);
  assert.deepEqual(r, [
    { afterHeading: 'Chuẩn bị', hint: 'Ảnh bàn quầy lễ tân đã sắp xếp', ratio: '4:3' },
    { afterHeading: 'Lưu ý', hint: 'Ảnh chụp màn hình ghi chú', ratio: '16:9' },
    { afterHeading: '', hint: 'Ảnh mở bài', ratio: '16:9' }
  ]);
  assert.deepEqual(cleanImageSpots({ spots: [{ afterHeading: 'Chuẩn bị', hint: 'Tăng 40% khách' }] }, blocks, h => strangeNumbers(h, '').length > 0), []);
  assert.deepEqual(cleanImageSpots(null, blocks), []);
  assert.deepEqual(cleanImageSpots({ spots: [{ afterHeading: '', hint: 'mở bài' }] }, [{ t: 'h', level: 2, text: 'A' }]), []);
  const many: ArticleBlock[] = Array.from({ length: 12 }, (_, i) => ({ t: 'h', level: 2, text: `Mục ${i}` }));
  assert.equal(cleanImageSpots({ spots: many.map(b => ({ afterHeading: (b as { text: string }).text, hint: 'ảnh' })) }, many).length, MAX_SPOTS);
});

test('chèn chỗ ảnh: ngay dưới đề mục theo khóa, đề mục đổi thì không chèn, không chèn trùng', () => {
  const items = doc();
  const targets = resolveSpots(items, [{ afterHeading: 'Chuẩn bị', hint: 'A', ratio: '3:4' }, { afterHeading: 'Chuẩn bị', hint: 'B' }, { afterHeading: '', hint: 'Mở' }, { afterHeading: 'Lưu ý', hint: 'C' }]);
  assert.deepEqual(targets.map(t => t.key), [items[1].key, items[1].key, items[0].key, items[5].key]);
  // Người soạn đổi chữ đề mục "Lưu ý" trong lúc chờ
  const edited = items.map(x => (x.key === items[5].key ? { ...x, b: { t: 'h' as const, level: 3 as const, text: 'Lưu ý mới' } } : x));
  const r = insertSlots(edited, targets, it);
  assert.deepEqual(r.results, ['ok', 'ok', 'ok', 'doi']);
  const kinds = r.items.map(x => (x.b.t === 'images' ? `img:${x.b.hint ?? ''}` : x.b.t));
  assert.deepEqual(kinds.slice(0, 6), ['p', 'img:Mở', 'h', 'img:A', 'img:B', 'p']);
  assert.equal(r.items.length, edited.length + 3);
  assert.deepEqual(r.items.filter(x => x.b.t === 'images' && !x.b.images.length).map(x => x.b.t === 'images' && x.b.ratio), ['16:9', '3:4', '16:9']);
  assert.ok(r.items.filter(x => x.b.t === 'images' && x.b.images.length).length === 1); // ảnh có sẵn giữ nguyên
  const again = insertSlots(r.items, targets.slice(0, 1), it);
  assert.deepEqual(again.results, ['co-roi']); assert.equal(again.items, r.items);
  const deleted = insertSlots(items.filter(x => x.key !== items[1].key), targets.slice(0, 1), it);
  assert.deepEqual(deleted.results, ['doi']);
  assert.equal(resolveSpots(items, [{ afterHeading: 'Không có', hint: 'x' }])[0].key, '');
});
