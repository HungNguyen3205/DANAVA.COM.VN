import test from 'node:test';
import assert from 'node:assert/strict';
import { applyUploads, cropsMuch, insertAt, nearestGap, placeUploads, replaceImage, type Item, type UpFile } from '../components/admin/post/placeTools.ts';

let n = 0;
const fresh = () => `n${n++}`;
const p = (key: string, text: string): Item => ({ key, b: { t: 'p', text } });
const img = (key: string): Item => ({ key, b: { t: 'images', images: [] } });
const texts = (l: Item[]) => l.map(x => (x.b.t === 'p' ? x.b.text : x.b.t === 'images' ? `[${x.key}]` : x.b.t));

test('tách đoạn tại con trỏ: A|B → A, ảnh, B; không mất chữ', () => {
  const l = [p('a', 'Đoạn đầu. Đoạn sau.')];
  const r = insertAt(l, { key: 'a', pos: 10 }, [img('X')], fresh);
  assert.deepEqual(texts(r), ['Đoạn đầu.', '[X]', 'Đoạn sau.']);
  assert.equal(r[0].key, 'a'); // phần trước giữ khóa cũ
  assert.notEqual(r[2].key, 'a');
});
test('con trỏ ở đầu → chèn trước; ở cuối → chèn sau; khối không phải đoạn → sau khối', () => {
  const l = [p('a', 'Chữ'), { key: 'h', b: { t: 'h', level: 2, text: 'Đề mục' } } as Item];
  assert.deepEqual(texts(insertAt(l, { key: 'a', pos: 0 }, [img('X')], fresh)), ['[X]', 'Chữ', 'h']);
  assert.deepEqual(texts(insertAt(l, { key: 'a', pos: 3 }, [img('X')], fresh)), ['Chữ', '[X]', 'h']);
  assert.deepEqual(texts(insertAt(l, { key: 'h', pos: 2 }, [img('X')], fresh)), ['Chữ', 'h', '[X]']);
  assert.deepEqual(texts(insertAt(l, { key: 'h', side: 'before' }, [img('X')], fresh)), ['Chữ', '[X]', 'h']);
  assert.equal(insertAt(l, { key: 'mat', side: 'after' }, [img('X')], fresh), l); // không tìm thấy: không tự chèn xuống cuối
});
test('chèn liên tiếp đúng thứ tự A → X → B → Y → C', () => {
  let l = [p('a', 'A B C')];
  l = insertAt(l, { key: 'a', pos: 1 }, [img('X')], fresh);
  const b = l[2].key;
  l = insertAt(l, { key: b, pos: 1 }, [img('Y')], fresh);
  assert.deepEqual(texts(l), ['A', '[X]', 'B', '[Y]', 'C']);
});

const up = (id: string, state: UpFile['state'], src?: string, extra: Partial<UpFile> = {}): UpFile => ({ id, block: 'X', name: id, preview: '', state, src, ...extra });
test('nhiều file xong lệch thứ tự: ảnh vẫn theo thứ tự chọn', () => {
  // file 3 xong trước: chưa đặt (còn file 1, 2 đang tải)
  let files = [up('1', 'dang'), up('2', 'dang'), up('3', 'xong', '/c')];
  let r = placeUploads([], files);
  assert.deepEqual(r.placed, []);
  // file 1 xong → đặt 1; 3 vẫn chờ 2
  files = [up('1', 'xong', '/a'), up('2', 'dang'), up('3', 'xong', '/c')];
  r = placeUploads([], files);
  assert.deepEqual(r.images.map(x => x.src), ['/a']);
  files = files.map(f => (r.placed.includes(f.id) ? { ...f, placed: true } : f));
  // file 2 xong → đặt 2 rồi 3
  files[1] = up('2', 'xong', '/b');
  r = placeUploads(r.images, files);
  assert.deepEqual(r.images.map(x => x.src), ['/a', '/b', '/c']);
});
test('file lỗi không chặn file sau; Thử lại thành công thì vào đúng chỗ cũ', () => {
  let files = [up('1', 'xong', '/a'), up('2', 'loi'), up('3', 'xong', '/c')];
  let r = placeUploads([{ src: '/cu', alt: '', caption: '' }], files);
  assert.deepEqual(r.images.map(x => x.src), ['/cu', '/a', '/c']);
  files = files.map(f => (r.placed.includes(f.id) ? { ...f, placed: true } : f));
  files[1] = up('2', 'xong', '/b');
  r = placeUploads(r.images, files);
  assert.deepEqual(r.images.map(x => x.src), ['/cu', '/a', '/b', '/c']);
});
test('khối giữ chỗ đã bị xóa / hoàn tác → bỏ kết quả, không chèn lại', () => {
  const files = [up('1', 'xong', '/a')];
  assert.equal(applyUploads([p('a', 'Chữ')], 'X', files), null);
  const ok = applyUploads([p('a', 'Chữ'), { key: 'X', b: { t: 'images', images: [], hint: 'Ảnh đội ngũ', ratio: '16:9' } }], 'X', files)!;
  const b = ok.items[1].b;
  assert.ok(b.t === 'images' && b.images[0].src === '/a' && b.hint === undefined && b.ratio === '16:9'); // lấp chỗ đặt ảnh: bỏ gợi ý, giữ khung
  assert.equal(ok.items[0].b.t, 'p');
});
test('thay ảnh giữ vị trí, mô tả; ảnh cũ không còn → null', () => {
  const l: Item[] = [{ key: 'X', b: { t: 'images', images: [{ src: '/a', alt: 'A', caption: 'c' }, { src: '/b', alt: 'B', caption: '' }] } }];
  const r = replaceImage(l, 'X', '/b', 1, '/moi')!;
  assert.deepEqual(r[0].b.t === 'images' && r[0].b.images[1], { src: '/moi', alt: 'B', caption: '' });
  assert.equal(replaceImage(l, 'X', '/khong-co', 0, '/moi'), null);
});
test('khe gần nhất và ảnh lệch khung', () => {
  assert.equal(nearestGap([100, 200, 300], 50), 0);
  assert.equal(nearestGap([100, 200, 300], 250), 2);
  assert.equal(nearestGap([100, 200, 300], 999), 3);
  assert.equal(cropsMuch(1600, 900, 1200, 675), false);
  assert.equal(cropsMuch(1000, 1000, 1200, 675), true);
});
