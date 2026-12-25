/**
 * File Excel mẫu để tạo webinar (Quản trị → Webinar & Workshop → Nội dung webinar → "Tải file Excel mẫu" / "Nhập từ Excel").
 * - templateXlsx(): tạo .xlsx ngay trên máy chủ (không thư viện ngoài), bản GỌN cho người mới: trang "Thông tin chung" 10 ô
 *   (Mục | Nội dung | Ví dụ) + 3 trang danh sách (Chương trình, Diễn giả, Hỏi đáp), ví dụ ngắn lấy từ webinar DANAVA Studio.
 *   Phần còn lại (ưu đãi, SEO, tính năng, tài liệu…) sửa trong trình soạn. File mẫu bản cũ (đủ ô) vẫn đọc được.
 * - readWebinarXlsx(buf): đọc lại file (dùng bộ giải nén có giới hạn dung lượng của lib/doc-text.ts) → nội dung thô;
 *   route gọi cleanWebinarInput() kiểm tra như khi lưu tay rồi tạo webinar NHÁP.
 * Ảnh, logo, video không nằm trong file: thêm trong trình sửa sau khi nhập.
 */
import { crc32, deflateRawSync } from 'node:zlib';
import { unescapeXml, zipEntries, zipRead } from './doc-text.ts';
import { BLANK_WEBINAR, STUDIO_WEBINAR, WEBINAR_KIND, WEBINAR_TOPICS, type WebinarContent, type WebinarKind } from './webinar.ts';

/* ───────────── Định nghĩa các ô ───────────── */

type Field = { key: string; label: string; hint: string; get: (c: WebinarContent) => string; set: (r: Raw, v: string) => void; basic?: true; alias?: string };
type Raw = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const DAY_NAMES = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
const lines = (v: string) => v.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
const yes = (v: string) => /^(có|co|x|yes|true|1|bật|bat)$/i.test(v.trim());
const at = (r: Raw, path: string) => path.split('.').slice(0, -1).reduce((o, k) => (o[k] ||= {}), r);
const put = (path: string) => (r: Raw, v: string) => { at(r, path)[path.split('.').pop()!] = v.trim(); };
const putLines = (path: string) => (r: Raw, v: string) => { at(r, path)[path.split('.').pop()!] = lines(v); };
const putYes = (path: string) => (r: Raw, v: string) => { at(r, path)[path.split('.').pop()!] = yes(v); };
const putNum = (path: string) => (r: Raw, v: string) => { if (!String(v).trim()) return; const n = Math.floor(Number(String(v).replace(',', '.'))); if (Number.isFinite(n)) at(r, path)[path.split('.').pop()!] = n; };
/** Excel đổi "20:30" thành số thập phân của ngày (0.854…) → trả lại HH:MM */
const putTime = (path: string) => (r: Raw, v: string) => {
  const n = Number(v);
  const t = Number.isFinite(n) && n > 0 && n < 1 ? `${String(Math.floor(n * 24)).padStart(2, '0')}:${String(Math.round((n * 24 % 1) * 60) % 60).padStart(2, '0')}` : v.trim().replace(/^(\d):/, '0$1:').slice(0, 5);
  at(r, path)[path.split('.').pop()!] = t;
};
const yn = (b: boolean) => (b ? 'Có' : 'Không');

/** Các ô của trang "Thông tin chung". basic = có trong file mẫu (gọn cho người mới); các ô còn lại vẫn đọc được từ file mẫu bản cũ. */
export const FIELDS: Field[] = [
  /* — File mẫu: chỉ những ô cần thiết, phần còn lại sửa trong trình soạn sau khi nhập — */
  { basic: true, key: 'title', label: 'Tên webinar *', alias: 'Tiêu đề webinar *', hint: 'Bắt buộc. Vd. Vận hành phòng tập thông minh.', get: c => c.title, set: put('title') },
  { basic: true, key: 'summary', label: 'Giới thiệu ngắn', alias: 'Mô tả ngắn (thẻ danh sách)', hint: '1–2 câu nói webinar về gì.', get: c => c.summary, set: put('summary') },
  { basic: true, key: 'schedule.days', label: 'Ngày diễn ra hàng tuần', alias: 'Lịch: ngày trong tuần', hint: 'Vd. T7, CN. Để trống nếu chưa có lịch.', get: c => c.schedule.days.map(d => DAY_NAMES[d]).join(', '),
    set: (r, v) => { at(r, 'schedule.days').days = [...new Set(v.toUpperCase().replace(/CHỦ NHẬT/g, 'CN').replace(/THỨ\s*(\d)/g, 'T$1').split(/[,;\s]+/).map(x => DAY_NAMES.indexOf(x)).filter(d => d >= 0))].sort(); } },
  { basic: true, key: 'schedule.start', label: 'Giờ bắt đầu', alias: 'Lịch: giờ bắt đầu', hint: 'Vd. 20:30', get: c => c.schedule.start, set: putTime('schedule.start') },
  { basic: true, key: 'schedule.end', label: 'Giờ kết thúc', alias: 'Lịch: giờ kết thúc', hint: 'Vd. 21:15', get: c => c.schedule.end, set: putTime('schedule.end') },
  { basic: true, key: 'schedule.capacity', label: 'Số chỗ mỗi buổi', alias: 'Lịch: số suất mỗi buổi', hint: 'Vd. 20', get: c => String(c.schedule.capacity), set: putNum('schedule.capacity') },
  { basic: true, key: 'format', label: 'Hình thức', hint: 'Vd. Trực tuyến qua Google Meet', get: c => c.format, set: put('format') },
  { basic: true, key: 'hero.highlights', label: 'Điểm nổi bật', alias: 'Đầu trang: điểm nổi bật', hint: 'Mỗi dòng một ý (Alt + Enter để xuống dòng).', get: c => c.hero.highlights.join('\n'), set: putLines('hero.highlights') },
  { basic: true, key: 'benefits', label: 'Người tham gia nhận được', hint: 'Mỗi dòng một ý.', get: c => c.benefits.join('\n'), set: putLines('benefits') },
  { basic: true, key: 'audience', label: 'Ai nên tham gia', hint: 'Mỗi dòng một đối tượng.', get: c => c.audience.join('\n'), set: putLines('audience') },

  /* — Chỉ đọc (file mẫu bản cũ) — */
  { key: 'slug', label: 'Đường dẫn', hint: '', get: () => '', set: (r, v) => { r.__slug = v.trim().toLowerCase(); } },
  { key: 'kind', label: 'Loại', hint: '', get: c => WEBINAR_KIND[c.kind], set: (r, v) => { r.kind = (Object.entries(WEBINAR_KIND).find(([, l]) => l.toLowerCase() === v.trim().toLowerCase())?.[0] || 'webinar') as WebinarKind; } },
  { key: 'durationMin', label: 'Thời lượng (phút)', hint: '', get: c => String(c.durationMin), set: putNum('durationMin') },
  { key: 'topics', label: 'Chủ đề', hint: '', get: () => '', set: (r, v) => { r.topics = lines(v.replace(/;/g, '\n')).map(l => WEBINAR_TOPICS.find(t => t.label.toLowerCase() === l.toLowerCase())?.id).filter(Boolean); } },
  { key: 'featured', label: 'Webinar nổi bật', hint: '', get: () => '', set: putYes('featured') },
  { key: 'hero.kicker', label: 'Đầu trang: dòng nhỏ phía trên', hint: '', get: () => '', set: put('hero.kicker') },
  { key: 'hero.headline', label: 'Đầu trang: tiêu đề lớn', hint: '', get: () => '', set: put('hero.headline') },
  { key: 'hero.sub', label: 'Đầu trang: mô tả', hint: '', get: () => '', set: put('hero.sub') },
  { key: 'hero.primary', label: 'Chữ nút đăng ký', hint: '', get: () => '', set: put('hero.primary') },
  { key: 'hero.secondary.label', label: 'Nút phụ: chữ', hint: '', get: () => '', set: put('hero.secondary.label') },
  { key: 'hero.secondary.href', label: 'Nút phụ: đường dẫn', hint: '', get: () => '', set: put('hero.secondary.href') },
  { key: 'pains.title', label: 'Vấn đề: tiêu đề phần', hint: '', get: () => '', set: put('pains.title') },
  { key: 'pains.items', label: 'Vấn đề khách đang gặp', hint: '', get: () => '', set: putLines('pains.items') },
  { key: 'pains.message', label: 'Vấn đề: thông điệp kết', hint: '', get: () => '', set: put('pains.message') },
  { key: 'features.title', label: 'Tính năng demo: tiêu đề phần', hint: '', get: () => '', set: put('features.title') },
  { key: 'recurring', label: 'Lịch hàng tuần: bật', hint: '', get: () => '', set: putYes('recurring') },
  { key: 'schedule.weeksAhead', label: 'Lịch: tạo trước bao nhiêu tuần', hint: '', get: () => '', set: putNum('schedule.weeksAhead') },
  { key: 'endCta.title', label: 'Cuối trang: tiêu đề kêu gọi', hint: '', get: () => '', set: put('endCta.title') },
  { key: 'endCta.text', label: 'Cuối trang: mô tả', hint: '', get: () => '', set: put('endCta.text') },
  { key: 'offers.enabled', label: 'Ưu đãi: hiện khối', hint: '', get: () => '', set: putYes('offers.enabled') },
  { key: 'offers.title', label: 'Ưu đãi: tiêu đề khối', hint: '', get: () => '', set: put('offers.title') },
  { key: 'recordingUrl', label: 'Link video xem lại', hint: '', get: () => '', set: put('recordingUrl') },
  { key: 'seo.title', label: 'SEO: tiêu đề', hint: '', get: () => '', set: put('seo.title') },
  { key: 'seo.description', label: 'SEO: mô tả', hint: '', get: () => '', set: put('seo.description') }
];

/** Giá ưu đãi: tự nhập hoặc lấy trực tiếp từ trang Combo phòng tập */
const OFFER_SOURCE: Record<string, string> = { '': 'Tự nhập', 'combo-landing': 'Combo Landing', 'combo-marketing': 'Combo Marketing' };
type Sheet = { basic?: true; name: string; cols: { label: string; width: number }[]; rows: (c: WebinarContent) => string[][]; read: (r: Raw, rows: string[][]) => void };
export const LIST_SHEETS: Sheet[] = [
  { basic: true, name: 'Chương trình', cols: [{ label: 'Số phút', width: 10 }, { label: 'Nội dung', width: 70 }], rows: c => c.agenda.map(a => [String(a.minutes), a.title]),
    read: (r, rows) => { r.agenda = rows.filter(x => x[1]).map(x => ({ minutes: Math.max(1, Math.floor(Number(x[0]) || 5)), title: x[1] })); } },
  { name: 'Tính năng', cols: [{ label: 'Tên tính năng', width: 34 }, { label: 'Mô tả', width: 70 }], rows: c => c.features.items.map(f => [f.title, f.text]),
    read: (r, rows) => { (r.features ||= {}).items = rows.filter(x => x[0]).map(x => ({ title: x[0], text: x[1] || '', image: '' })); } },
  { basic: true, name: 'Diễn giả', cols: [{ label: 'Họ tên', width: 26 }, { label: 'Chức danh', width: 34 }, { label: 'Giới thiệu (mỗi dòng một ý)', width: 60 }], rows: c => c.speakers.map(s => [s.name, s.title, s.bio.join('\n')]),
    read: (r, rows) => { r.speakers = rows.filter(x => x[0]).map(x => ({ name: x[0], title: x[1] || '', image: '', bio: lines(x[2] || '') })); } },
  { basic: true, name: 'Hỏi đáp', cols: [{ label: 'Câu hỏi', width: 46 }, { label: 'Trả lời', width: 70 }], rows: c => c.faq.map(f => [f.q, f.a]),
    read: (r, rows) => { r.faq = rows.filter(x => x[0] && x[1]).map(x => ({ q: x[0], a: x[1] })); } },
  { name: 'Ưu đãi', cols: [{ label: 'Tên ưu đãi', width: 30 }, { label: 'Giá lấy từ (Tự nhập / Combo Landing / Combo Marketing)', width: 26 }, { label: 'Giá (đã công bố)', width: 18 }, { label: 'Ghi chú giá', width: 26 }, { label: 'Đường dẫn', width: 24 }, { label: 'Hiện (Có/Không)', width: 14 }],
    rows: c => c.offers.items.map(o => [o.title, OFFER_SOURCE[o.source || ''], o.price, o.note, o.href, yn(o.enabled)]),
    read: (r, rows) => { (r.offers ||= {}).items = rows.filter(x => x[0]).map(x => ({ title: x[0], source: (Object.entries(OFFER_SOURCE).find(([, l]) => norm(l) === norm(x[1] || ''))?.[0] || '') as '' | 'combo-landing' | 'combo-marketing', price: x[2] || '', note: x[3] || '', href: x[4] || '/', enabled: x[5] ? yes(x[5]) : true })); } },
  { name: 'Tài liệu', cols: [{ label: 'Tên tài liệu', width: 40 }, { label: 'Đường dẫn', width: 60 }], rows: c => c.documents.map(d => [d.title, d.href]),
    read: (r, rows) => { r.documents = rows.filter(x => x[0] && x[1]).map(x => ({ title: x[0], href: x[1] })); } }
];
const MAIN = 'Thông tin chung';

/* ───────────── Ghi .xlsx ───────────── */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const colName = (i: number) => String.fromCharCode(65 + i);
const cell = (ref: string, v: string, style: number) => v === '' ? `<c r="${ref}" s="${style}"/>` : `<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;

function sheetXml(cols: number[], rows: { cells: string[]; styles: number[]; height?: number }[]) {
  const body = rows.map((r, i) => `<row r="${i + 1}"${r.height ? ` ht="${r.height}" customHeight="1"` : ''}>${r.cells.map((v, j) => cell(`${colName(j)}${i + 1}`, v, r.styles[j] ?? 0)).join('')}</row>`).join('');
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData></worksheet>`;
}

/* style: 0 thường · 1 tiêu đề cột (đậm, nền cam) · 2 ô nội dung (xuống dòng, dạng chữ) · 3 nhãn (đậm) · 4 hướng dẫn (xám nghiêng) */
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FF13244F"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF667085"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF26B1D"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border/><border><left style="thin"><color rgb="FFE4E7EC"/></left><right style="thin"><color rgb="FFE4E7EC"/></right><top style="thin"><color rgb="FFE4E7EC"/></top><bottom style="thin"><color rgb="FFE4E7EC"/></bottom></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf><xf numFmtId="0" fontId="3" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>
</styleSheet>`;

/** Gói zip tối giản (deflate) cho .xlsx */
function zip(files: { name: string; data: Buffer }[]): Buffer {
  const parts: Buffer[] = [], central: Buffer[] = [];
  let off = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8'), body = deflateRawSync(f.data), crc = crc32(f.data) >>> 0;
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(8, 8); h.writeUInt16LE(0, 10); h.writeUInt16LE(0x21, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(f.data.length, 22); h.writeUInt16LE(name.length, 26); h.writeUInt16LE(0, 28);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(8, 10); c.writeUInt16LE(0, 12); c.writeUInt16LE(0x21, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(f.data.length, 24); c.writeUInt16LE(name.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, name, body); central.push(c, name); off += 30 + name.length + body.length;
  }
  const cd = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, end]);
}

/** File mẫu: điền sẵn nội dung webinar DANAVA Studio để thấy cách ghi; người dùng sửa / xoá rồi nhập lại. */
export function templateXlsx(sample: WebinarContent = STUDIO_WEBINAR): Buffer {
  const sheets: { name: string; xml: string }[] = [];
  // Ví dụ ngắn gọn: mỗi danh sách giữ tối đa 3 dòng để người mới nhìn là hiểu cách ghi
  const short: WebinarContent = { ...sample, hero: { ...sample.hero, highlights: sample.hero.highlights.slice(0, 3) }, benefits: sample.benefits.slice(0, 3), audience: sample.audience.slice(0, 3),
    agenda: sample.agenda.slice(0, 4), speakers: sample.speakers.slice(0, 1).map(x => ({ ...x, bio: x.bio.slice(0, 2) })), faq: sample.faq.slice(0, 3) };
  const mainRows = [{ cells: ['Mục', 'Nội dung (sửa cột này)', 'Ví dụ / hướng dẫn'], styles: [1, 1, 1], height: 22 },
    ...FIELDS.filter(f => f.basic).map(f => ({ cells: [f.label, f.get(short), f.hint], styles: [3, 2, 4] }))];
  sheets.push({ name: MAIN, xml: sheetXml([28, 64, 40], mainRows) });
  for (const s of LIST_SHEETS.filter(x => x.basic)) {
    sheets.push({ name: s.name, xml: sheetXml(s.cols.map(c => c.width), [{ cells: s.cols.map(c => c.label), styles: s.cols.map(() => 1), height: 22 }, ...s.rows(short).map(r => ({ cells: r, styles: r.map(() => 2) }))]) });
  }
  const files = [
    { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>` },
    { name: '_rels/.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>` },
    { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>` },
    { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
    { name: 'xl/styles.xml', data: STYLES },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: s.xml }))
  ];
  return zip(files.map(f => ({ name: f.name, data: Buffer.from(f.data, 'utf8') })));
}

/* ───────────── Đọc .xlsx ───────────── */

const textOf = (xml: string) => unescapeXml((xml.match(/<t\b[^>]*>[\s\S]*?<\/t>/g) || []).map(t => t.replace(/<[^>]+>/g, '')).join(''));
const colIndex = (ref: string) => [...(ref.match(/^[A-Z]+/)?.[0] || 'A')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
const norm = (s: string) => s.normalize('NFC').replace(/\*/g, '').replace(/\s+/g, ' ').trim().toLowerCase();

/** Trả về bảng chữ theo tên trang tính (giữ đúng cột, kể cả ô trống). */
function readSheets(buf: Buffer): Map<string, string[][]> {
  const entries = zipEntries(buf);
  const budget = { left: 20 * 1024 * 1024 };
  const read = (name: string) => { const e = entries.find(x => x.name === name); return e ? zipRead(buf, e, budget).toString('utf8') : ''; };
  const shared = (read('xl/sharedStrings.xml').match(/<si>[\s\S]*?<\/si>/g) || []).map(si => textOf(si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')));
  const rels = new Map([...read('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\b[^>]*>/g)].map(m => [m[0].match(/\bId="([^"]+)"/)?.[1] || '', (m[0].match(/\bTarget="([^"]+)"/)?.[1] || '').replace(/^\/?(xl\/)?/, 'xl/')]));
  const out = new Map<string, string[][]>();
  for (const m of read('xl/workbook.xml').matchAll(/<sheet\b[^>]*>/g)) {
    const name = unescapeXml(m[0].match(/\bname="([^"]*)"/)?.[1] || ''), rid = m[0].match(/\br:id="([^"]+)"/)?.[1] || '';
    const xml = read(rels.get(rid) || '');
    const rows: string[][] = [];
    for (const row of xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
      const cells: string[] = [];
      for (const c of row.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const ref = c.match(/\br="([A-Z]+)\d+"/)?.[1] || colName(cells.length), type = c.match(/\bt="(\w+)"/)?.[1];
        let v = '';
        if (type === 'inlineStr') v = textOf(c.match(/<is>([\s\S]*?)<\/is>/)?.[1] || '');
        else { const raw = unescapeXml(c.match(/<v>([\s\S]*?)<\/v>/)?.[1] || ''); v = type === 's' ? shared[Number(raw)] ?? '' : raw; }
        cells[colIndex(ref)] = v.replace(/\r\n/g, '\n').trim();
      }
      rows.push(Array.from(cells, x => x ?? ''));
    }
    out.set(norm(name), rows);
  }
  return out;
}

/** Đọc file người dùng tải lên → { content thô, slug } hoặc lỗi (chuỗi tiếng Việt). */
export function readWebinarXlsx(buf: Buffer): { raw: Raw; slug: string } | string {
  let sheets: Map<string, string[][]>;
  try { sheets = readSheets(buf); } catch { return 'Không đọc được file. Hãy dùng file Excel (.xlsx) tải từ nút "Tải file Excel mẫu".'; }
  const main = sheets.get(norm(MAIN));
  if (!main) return `File thiếu trang "${MAIN}". Hãy dùng file mẫu và giữ nguyên tên các trang.`;
  const raw: Raw = { hero: { secondary: {} }, pains: {}, features: {}, schedule: {}, endCta: {}, offers: {}, seo: {} };
  const byLabel = new Map(FIELDS.flatMap(f => [[norm(f.label), f] as const, ...(f.alias ? [[norm(f.alias), f] as const] : [])]));
  for (const row of main.slice(1)) {
    const f = byLabel.get(norm(row[0] || ''));
    if (f && row[1] !== undefined) f.set(raw, row[1] || '');
  }
  for (const s of LIST_SHEETS) {
    const rows = sheets.get(norm(s.name));
    if (rows) s.read(raw, rows.slice(1).filter(r => r.some(Boolean)));
  }
  const slug = String(raw.__slug || '');
  delete raw.__slug;
  // Ô bỏ trống → lấy từ ô khác hoặc mặc định, để người mới chỉ cần điền vài ô vẫn nhập được
  if (!raw.hero.headline) raw.hero.headline = raw.title || '';
  if (!raw.hero.sub) raw.hero.sub = raw.summary || '';
  if (!raw.seo.title) raw.seo.title = raw.title || '';
  if (!raw.seo.description) raw.seo.description = raw.summary || '';
  if (!raw.hero.secondary.href) raw.hero.secondary.href = '/';
  const sch = raw.schedule, def = BLANK_WEBINAR.schedule;
  const hasDays = Array.isArray(sch.days) && sch.days.length > 0;
  if (raw.recurring === undefined) raw.recurring = hasDays;
  if (!hasDays && !Object.keys(sch).some(k => k !== 'days')) delete raw.schedule; // không ghi lịch → giữ lịch mặc định, chưa bật
  else {
    raw.schedule = { ...def, ...sch, days: hasDays ? sch.days : def.days };
    if (!raw.schedule.start) raw.schedule.start = def.start;
    if (!raw.schedule.end) raw.schedule.end = def.end;
  }
  if (raw.durationMin === undefined && raw.schedule?.start && raw.schedule?.end) {
    const m = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
    const d = m(raw.schedule.end) - m(raw.schedule.start);
    if (d > 0) raw.durationMin = d;
  }
  return { raw, slug };
}
