import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeInline, inlineText, parseInline } from '../lib/article.ts';
import {
  isRichSafe, normalizeRuns, parseRich, pastedRuns, removeLink, replaceRange, sliceStored, runsText, serializeLossy, serializeRuns, setLink, snapOffset,
  splitStoredAt, storedRange, toggleMark, type Run
} from '../lib/inline-edit.ts';

const ok = (r: ReturnType<typeof toggleMark>) => { assert.ok(!('error' in r), 'error' in r ? r.error : ''); return r as Exclude<typeof r, { error: string }>; };

// Chữ do trình soạn hiện tại / escapeInline / thanh công cụ cũ tạo ra
const ROUND = [
  '', 'Chữ thường', 'Đào tạo nhân sự vận hành phòng tập — ưu đãi 30%',
  '**Đậm** và *nghiêng* trong một câu.',
  'Mở đầu **đậm giữa** kết',
  '**a *b* c**', '***b* c**', '**a***b*', '**a** *b*', '*a* **b**',
  '[DANAVA](/lien-he/)', '[**Đăng ký** ngay](https://danava.com.vn/lien-he/)', '**[liên kết đậm](/giai-phap/)**', '**[*x*](/h)**',
  'Giá \\*từ\\* 5', 'a\\\\b', 'dấu \\[ngoặc\\] vuông', escapeInline('5 * 3 = 15 và [ghi chú]'),
  'Xem [mục 2](#muc-2), gọi [hotline](tel:+84901234567) hoặc [email](mailto:a@b.vn).',
  'Dòng một\nDòng **hai**', 'Tiếng Việt tổ hợp: Vie\u0302\u0323t Nam **đe\u0302\u0301n**', '😀 **emoji** 👍',
  '**liền**[kề](/a)*nhau*', 'a * b', '5*3', 'giá [cũ',
  // Cú pháp "lạ" nhưng tái tạo y nguyên: ô soạn hiện đúng như trang công khai
  '***x***', '\\a thoát thừa', '[[a](/x)](/y)', '*a**b*',
];

test('round-trip y nguyên cho chữ do trình soạn tạo', () => {
  for (const x of ROUND) {
    const p = parseRich(x);
    assert.ok(p.safe, `phải an toàn: ${JSON.stringify(x)}`);
    assert.equal(serializeRuns(p.runs, p.style), x);
    assert.equal(runsText(p.runs), inlineText(x));
  }
});

test('cú pháp mô hình không giữ được → unsafe (dùng lại textarea), không làm phẳng', () => {
  for (const x of ['[x](javascript:alert)', '[x](data:text/html,1)', '[x]()', 'chữ \\* lẫn *nghiêng* lẫn *', '[a](/x)[b](/x)']) {
    const p = parseRich(x);
    assert.equal(p.safe, false, `phải unsafe: ${x}`);
    assert.equal(isRichSafe(x), false);
  }
});

test('ghi ra luôn đọc lại đúng mô hình; tổ hợp không ghi được → null', () => {
  const runs: Run[] = [{ text: 'Giá ' }, { text: '5*3', b: true }, { text: ' [mới]', i: true }];
  const s = serializeRuns(runs)!;
  assert.ok(s);
  assert.equal(inlineText(s), 'Giá 5*3 [mới]');
  // vừa đậm vừa nghiêng cả phần: cú pháp không có cách viết
  assert.equal(serializeRuns([{ text: 'x', b: true, i: true }]), null);
  assert.equal(serializeRuns([{ text: 'a', i: true }, { text: 'b', b: true }]), null);
  // lossy: chữ nhìn thấy không đổi
  const l = serializeLossy([{ text: 'a ', b: true }, { text: 'x', b: true, i: true }]);
  assert.equal(l.lost, true);
  assert.equal(inlineText(l.text), 'a x');
});

test('chuẩn hóa khoảng trắng ở mép nghiêng / đầu đậm, không đổi chữ', () => {
  const n = normalizeRuns([{ text: 'a' }, { text: ' nghiêng ', i: true }, { text: ' đậm', b: true }]);
  assert.equal(runsText(n), 'a nghiêng  đậm');
  assert.equal(serializeRuns(n), 'a *nghiêng*  **đậm**');
});

test('bật/tắt đậm, nghiêng trên vùng chọn', () => {
  const p = parseRich('Xin chào thế giới');
  let r = ok(toggleMark(p.runs, 4, 8, 'b'));
  assert.equal(r.text, 'Xin **chào** thế giới');
  r = ok(toggleMark(r.runs, 4, 8, 'b'));
  assert.equal(r.text, 'Xin chào thế giới');
  r = ok(toggleMark(parseRich('**Xin chào thế giới**').runs, 4, 8, 'i'));
  assert.equal(r.text, '**Xin *chào* thế giới**');
  // vùng chọn kèm khoảng trắng ở mép: khoảng trắng đẩy ra ngoài
  r = ok(toggleMark(p.runs, 3, 9, 'i'));
  assert.equal(r.text, 'Xin *chào* thế giới');
  // một phần đã đậm → thêm cho cả vùng
  r = ok(toggleMark(parseRich('**Xin** chào').runs, 0, 8, 'b'));
  assert.equal(r.text, '**Xin chào**');
  assert.ok('error' in toggleMark(p.runs, 2, 2, 'b'));
  assert.ok('error' in toggleMark(parseRich('**đậm**').runs, 0, 3, 'i')); // giới hạn cú pháp: báo lỗi, không ghi bậy
  // ký tự đặc biệt trong chữ được thoát khi cần
  r = ok(toggleMark(parseRich('a*b c').runs, 4, 5, 'b'));
  assert.equal(inlineText(r.text), 'a*b c');
  assert.deepEqual(parseInline(r.text).filter(x => x.k === 'b').length, 1);
});

test('liên kết chỉ nhận đường dẫn an toàn', () => {
  const p = parseRich('Liên hệ chúng tôi');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'vbscript:x', '//evil.com', 'https://a.vn/(x)', '']) assert.ok('error' in setLink(p.runs, 0, 7, bad), bad);
  let r = ok(setLink(p.runs, 0, 7, '/lien-he/'));
  assert.equal(r.text, '[Liên hệ](/lien-he/) chúng tôi');
  r = ok(setLink(p.runs, 17, 17, 'https://danava.com.vn/', ' tại đây'));
  assert.equal(inlineText(r.text), 'Liên hệ chúng tôi tại đây');
  r = ok(removeLink(parseRich('[Liên hệ](/lien-he/) chúng tôi').runs, 3, 3));
  assert.equal(r.text, 'Liên hệ chúng tôi');
  r = ok(setLink(parseRich('**Đăng ký** ngay').runs, 0, 8, '/lien-he/'));
  assert.equal(inlineText(r.text), 'Đăng ký ngay');
  assert.equal(parseInline(r.text)[0].k === 'a' || parseInline(r.text)[0].k === 'b', true);
});

test('splitStoredAt: cả hai bên hợp lệ, giữ đủ chữ, đóng/mở lại ký hiệu', () => {
  const cases: [string, number][] = [
    ['Mở đầu **đậm giữa** kết', 10], ['Mở đầu **đậm giữa** kết', 7], ['[**Đăng ký** ngay](/a)', 4], ['**a *bc* d**', 3],
    ['Chữ thường dài', 4], ['Giá \\*từ\\* 5', 6], ['Vie\u0302\u0323t Nam', 3], ['😀 **emoji**', 1],
  ];
  for (const [x, at] of cases) {
    const r = splitStoredAt(x, at);
    assert.ok(r, x);
    const [l, rr] = r!;
    assert.equal(inlineText(l) + inlineText(rr), inlineText(x), x);
    assert.ok(isRichSafe(l) && isRichSafe(rr), `${x} → ${l} | ${rr}`);
  }
  assert.deepEqual(splitStoredAt('Mở đầu **đậm giữa** kết', 11), ['Mở đầu **đậm **', '**giữa** kết']);
  assert.deepEqual(splitStoredAt('Mở đầu **đậm giữa** kết', 11, true), ['Mở đầu **đậm**', '**giữa** kết']);
  assert.deepEqual(sliceStored('Mở đầu **đậm giữa** kết', 7, 11, true), ['Mở đầu', '**giữa** kết']);
  // chữ thoát ký tự giữ nguyên cách thoát ở hai bên
  assert.deepEqual(splitStoredAt('a\\\\b \\*c', 3), ['a\\\\b', ' \\*c']);
  assert.deepEqual(splitStoredAt('a\\\\b \\*c', 2), ['a\\\\', 'b \\*c']);
  assert.deepEqual(splitStoredAt('abc', 0), ['', 'abc']);
  assert.deepEqual(splitStoredAt('abc', 9), ['abc', '']);
  assert.equal(splitStoredAt('[x](javascript:1)', 1), null);
});

test('tiếng Việt dạng tổ hợp (NFD) và dựng sẵn (NFC) không bị đổi hay cắt đôi', () => {
  const nfd = 'Vie\u0302\u0323t Nam'.normalize('NFD'), nfc = nfd.normalize('NFC');
  for (const x of [nfd, nfc, `**${nfd}**`]) assert.equal(serializeRuns(parseRich(x).runs), x); // không tự chuẩn hóa
  assert.equal(snapOffset(nfd, 3), 5); // giữa "e" và dấu → sau cụm
  assert.equal(snapOffset('😀a', 1), 2); // không tách cặp surrogate
  const [l, r] = splitStoredAt(nfd, 3)!;
  assert.equal(l, nfd.slice(0, 5));
  assert.equal(r, 't Nam');
  const t = ok(toggleMark(parseRich(nfd).runs, 0, nfd.indexOf(' '), 'b'));
  assert.equal(t.text, `**${nfd.slice(0, nfd.indexOf(' '))}**${nfd.slice(nfd.indexOf(' '))}`);
});

test('storedRange: chỉ trả vị trí khi cắt không vỡ ký hiệu', () => {
  assert.deepEqual(storedRange('Xin **chào** bạn', 0, 3), { start: 0, end: 3 });
  assert.deepEqual(storedRange('Xin **chào** bạn', 4, 8), { start: 4, end: 12 });
  assert.equal(storedRange('Xin **chào** bạn', 5, 7), null);
  assert.deepEqual(storedRange('Xin **chào** bạn', 9, 12), { start: 13, end: 16 });
});

test('dán / thay chữ', () => {
  const p = parseRich('Đầu **đậm** cuối');
  const r = replaceRange(p.runs, 4, 4, pastedRuns('dán **x** ', { b: false, i: false, href: '' }));
  assert.equal(inlineText(r.text), 'Đầu dán x đậm cuối');
  assert.ok(isRichSafe(r.text));
  const q = replaceRange(p.runs, 5, 5, pastedRuns('[*]', { b: true, i: false, href: '' }));
  assert.equal(inlineText(q.text), 'Đầu đ[*]ậm cuối');
});

test('placeTools.insertAt với vị trí nhìn thấy: tách đoạn có định dạng không vỡ ký hiệu', async () => {
  const { insertAt } = await import('../components/admin/post/placeTools.ts');
  let n = 0;
  const fresh = () => `k${++n}`;
  const l = [{ key: 'a', b: { t: 'p' as const, text: 'Mở đầu **đậm giữa** kết' } }];
  const img = { key: 'img', b: { t: 'images' as const, images: [] } };
  const r = insertAt(l, { key: 'a', pos: 11, vis: true }, [img], fresh);
  assert.deepEqual(r.map(x => (x.b.t === 'p' ? x.b.text : '[ảnh]')), ['Mở đầu **đậm**', '[ảnh]', '**giữa** kết']);
  // đầu / cuối đoạn → chèn trước / sau, không tạo đoạn rỗng
  assert.deepEqual(insertAt(l, { key: 'a', pos: 0, vis: true }, [img], fresh).map(x => x.key), ['img', 'a']);
  assert.deepEqual(insertAt(l, { key: 'a', pos: 99, vis: true }, [img], fresh).map(x => x.key), ['a', 'img']);
  // chữ mô hình không giữ được → chèn sau đoạn, chữ giữ nguyên
  const bad = [{ key: 'a', b: { t: 'p' as const, text: '[x](javascript:alert) đuôi' } }];
  const r2 = insertAt(bad, { key: 'a', pos: 3, vis: true }, [img], fresh);
  assert.deepEqual(r2.map(x => x.key), ['a', 'img']);
  assert.equal((r2[0].b as { text: string }).text, '[x](javascript:alert) đuôi');
});

test('ghi lossy luôn giữ nguyên chữ nhìn thấy và ra cú pháp đọc lại được (ngẫu nhiên)', () => {
  const pool = ['a', 'Đ', 'ệ', ' ', '*', '[', ']', '\\', '(', ')', 'x', '😀'];
  let seed = 7;
  const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  for (let k = 0; k < 400; k++) {
    const runs: Run[] = Array.from({ length: 1 + rnd(5) }, () => ({
      text: Array.from({ length: 1 + rnd(4) }, () => pool[rnd(pool.length)]).join(''),
      ...(rnd(2) ? { b: true as const } : {}), ...(rnd(3) === 0 ? { i: true as const } : {}), ...(rnd(4) === 0 ? { href: '/lien-he/' } : {}),
    }));
    const { text } = serializeLossy(runs);
    assert.equal(inlineText(text), runsText(runs), JSON.stringify(runs));
    const strict = serializeRuns(runs);
    if (strict !== null) assert.ok(isRichSafe(strict), strict);
  }
});

test('xuống dòng: ký hiệu không vắt qua dòng; ghép đoạn theo mô hình', async () => {
  const { joinStored } = await import('../lib/inline-edit.ts');
  assert.equal(serializeRuns([{ text: 'a\nb', b: true }]), '**a**\n**b**');
  assert.equal(parseRich('**a\nb**').safe, false); // đậm vắt dòng: giữ textarea
  assert.ok(parseRich('Dòng **một**\nDòng *hai*').safe);
  // "*a" + "b*" ghép thô sẽ thành nghiêng; ghép theo mô hình giữ đúng chữ
  const j = joinStored('giá *a', 'b* nhé');
  assert.equal(inlineText(j.text), 'giá *a b* nhé');
  assert.equal(joinStored('**Đầu**', 'cuối').text, '**Đầu** cuối');
  assert.equal(joinStored('', 'cuối').text, 'cuối');
});
