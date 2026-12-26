import test from 'node:test';
import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { docSniff, extractDocText, isDocExt, splitPassages, unescapeXml } from '../lib/doc-text.ts';
import { rankIndexed } from '../lib/anna-kb.ts';
import { passagesOf } from '../lib/anna-docs-db.ts';
import { draftId, toArticles } from '../lib/anna-draft.ts';

/** Dựng file ZIP tối thiểu (đủ cho bộ đọc: không kiểm CRC). */
function zip(files: Record<string, string>, store = false) {
  const locals: Buffer[] = [], centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text, 'utf8'), data = store ? raw : deflateRawSync(raw), nm = Buffer.from(name, 'utf8');
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(store ? 0 : 8, 8); l.writeUInt32LE(data.length, 18); l.writeUInt32LE(raw.length, 22); l.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(store ? 0 : 8, 10); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(offset, 42);
    locals.push(l, nm, data); centrals.push(c, nm);
    offset += 30 + nm.length + data.length;
  }
  const cd = Buffer.concat(centrals), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(Object.keys(files).length, 8); e.writeUInt16LE(Object.keys(files).length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, e]);
}

test('nhận diện loại file theo nội dung', () => {
  assert.ok(isDocExt('pdf') && isDocExt('docx') && !isDocExt('doc') && !isDocExt('exe'));
  assert.ok(docSniff(Buffer.from('%PDF-1.7 ...'), 'pdf'));
  assert.ok(!docSniff(Buffer.from('PK\u0003\u0004'), 'pdf'));
  assert.ok(docSniff(zip({ a: 'b' }), 'docx'));
  assert.ok(!docSniff(Buffer.from([0x4d, 0x5a, 0, 0]), 'txt'));
  assert.equal(unescapeXml('A &amp; B &#7845; &#x1EA1;'), 'A & B ấ ạ');
});

test('đọc chữ Word (.docx)', async () => {
  const xml = '<w:document><w:body><w:p><w:r><w:t>DANAVA Studio quản lý hội viên</w:t></w:r></w:p><w:p><w:r><w:t xml:space="preserve">Gói </w:t></w:r><w:r><w:t>Pro &amp; Max</w:t></w:r><w:r><w:tab/><w:t>cho nhiều cơ sở</w:t></w:r></w:p></w:body></w:document>';
  const r = await extractDocText(zip({ '[Content_Types].xml': '<x/>', 'word/document.xml': xml }), 'docx');
  assert.equal(typeof r, 'object');
  if (typeof r === 'string') return;
  assert.equal(r.text, 'DANAVA Studio quản lý hội viên\nGói Pro & Max cho nhiều cơ sở');
});

test('đọc chữ Excel (.xlsx): chuỗi dùng chung, số, tên trang tính', async () => {
  const r = await extractDocText(zip({
    'xl/workbook.xml': '<workbook><sheets><sheet name="Bảng giá" sheetId="1"/></sheets></workbook>',
    'xl/sharedStrings.xml': '<sst><si><t>Gói</t></si><si><t>Giá tham khảo</t></si><si><r><t>Studio </t></r><r><t>Pro</t></r></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="s"><v>2</v></c><c r="B2"><v>1500000</v></c></row><row r="3"><c r="A3" t="inlineStr"><is><t>Ghi chú dài hơn hai mươi ký tự</t></is></c></row></sheetData></worksheet>'
  }), 'xlsx');
  if (typeof r === 'string') return assert.fail(r);
  assert.equal(r.text, '## Bảng giá\nGói | Giá tham khảo\nStudio Pro | 1500000\nGhi chú dài hơn hai mươi ký tự');
});

test('đọc chữ PowerPoint (.pptx) theo đúng thứ tự trang, bỏ trang trống', async () => {
  const slide = (t: string) => `<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`;
  const r = await extractDocText(zip({
    'ppt/slides/slide10.xml': slide('Trang mười: liên hệ DANAVA'),
    'ppt/slides/slide2.xml': slide('Trang hai: giới thiệu dịch vụ'),
    'ppt/slides/slide3.xml': '<p:sld></p:sld>'
  }, true), 'pptx');
  if (typeof r === 'string') return assert.fail(r);
  assert.equal(r.text, '## Trang 1\nTrang hai: giới thiệu dịch vụ\n\n## Trang 3\nTrang mười: liên hệ DANAVA');
});

test('file hỏng, file rỗng chữ và file ZIP độc bị từ chối', async () => {
  assert.equal(typeof await extractDocText(Buffer.from('PK\u0003\u0004 hỏng'), 'docx'), 'string');
  assert.equal(typeof await extractDocText(Buffer.from('   \n  '), 'txt'), 'string');
  const bomb = zip({ 'word/document.xml': `<w:t>${'a'.repeat(90 * 1024 * 1024)}</w:t>` });
  assert.equal(await extractDocText(bomb, 'docx'), 'File giải nén ra quá lớn.');
});

test('PDF có lớp chữ đọc được (unpdf)', async () => {
  // PDF tối thiểu một trang, chữ Latin (font chuẩn Helvetica)
  const objs = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    null,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ];
  const stream = 'BT /F1 12 Tf 20 100 Td (DANAVA Studio membership software) Tj ET';
  objs[3] = `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
  let pdf = '%PDF-1.4\n';
  const offs: number[] = [];
  objs.forEach((o, i) => { offs.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offs.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const r = await extractDocText(Buffer.from(pdf, 'latin1'), 'pdf');
  if (typeof r === 'string') return assert.fail(r);
  assert.match(r.text, /DANAVA Studio membership software/);
});

test('chia đoạn: không vượt cỡ, không mất chữ', () => {
  const text = Array.from({ length: 40 }, (_, i) => `Đoạn ${i}. ${'Nội dung chi tiết về dịch vụ. '.repeat(i % 7 + 1)}`).join('\n\n') + '\n\n' + 'x'.repeat(2500);
  const parts = splitPassages(text, 900);
  assert.ok(parts.length > 5);
  assert.ok(parts.every(p => p.length <= 900), String(Math.max(...parts.map(p => p.length))));
  assert.equal(parts.join(' ').replace(/\s+/g, ''), text.replace(/\s+/g, ''));
});

test('tìm đoạn tài liệu theo câu hỏi', () => {
  const ps = passagesOf({ id: 'a'.repeat(32), name: 'Hồ sơ năng lực DANAVA 2026.pdf', body: 'DANAVA tổ chức sự kiện workshop, hội thảo cho doanh nghiệp tại Đà Nẵng.\n\nDANAVA Go là nền tảng quản lý vé cho nhà xe khách.' });
  assert.equal(ps[0].name, 'Hồ sơ năng lực DANAVA 2026');
  const hit = rankIndexed(ps, 'nha xe khach quan ly ve', 2, 1.5);
  assert.ok(hit.length && ps[hit[0].index].text.includes('nhà xe'));
  assert.deepEqual(rankIndexed(ps, 'thời tiết hôm nay', 2, 1.5), []);
});

test('AI soạn bài: chuẩn hoá kết quả, bài thiếu nội dung bị bỏ, mặc định nội bộ', () => {
  const doc = { id: 'abcdef0123456789abcdef0123456789', name: 'Bảng giá 2026.xlsx' };
  assert.equal(draftId(doc.id, 3), 'DOC-ABCDEF-03');
  const list = toArticles([
    { title: 'Gói Pro giá bao nhiêu?', questions: ['gia goi pro'], answer: 'Gói Pro ...', audience: 'internal', product: 'DANAVA Studio', tags: ['Giá'] },
    { title: '', answer: 'thiếu tiêu đề' },
    { title: 'Có app hội viên không?', questions: [], answer: 'Có.', audience: 'public' },
    { title: 'Không rõ phạm vi', answer: 'Trả lời', audience: 'khác' },
    'rác'
  ], doc, 5);
  assert.deepEqual(list.map(a => [a.id, a.audience]), [['DOC-ABCDEF-05', 'internal'], ['DOC-ABCDEF-06', 'public'], ['DOC-ABCDEF-07', 'internal']]);
  assert.equal(list[0].product, 'danava-studio');
  assert.equal(list[0].sourceRef, 'Tài liệu: Bảng giá 2026.xlsx');
  assert.deepEqual(toArticles({ not: 'array' }, doc), []);
});
