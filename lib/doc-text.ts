/**
 * Đọc chữ trong tài liệu ngay trên máy chủ (không gửi file đi đâu): PDF (unpdf), Word/Excel/PowerPoint (.docx/.xlsx/.pptx —
 * là file ZIP chứa XML, đọc bằng zlib có sẵn), TXT/MD/CSV. Dùng cho Kho tài liệu ANNA (lib/anna-docs-db.ts).
 * Không hỗ trợ .doc/.xls/.ppt đời cũ và PDF dạng ảnh scan (không có lớp chữ).
 */
import { inflateRawSync } from 'node:zlib';

export const DOC_EXTS = ['pdf', 'docx', 'xlsx', 'pptx', 'txt', 'md', 'csv'] as const;
export type DocExt = (typeof DOC_EXTS)[number];
export const DOC_MAX_BYTES = 20 * 1024 * 1024;
/** Chữ giữ lại tối đa mỗi tài liệu (đủ cho tài liệu vài trăm trang). */
export const DOC_MAX_CHARS = 600_000;
const UNZIP_MAX = 80 * 1024 * 1024;

export const isDocExt = (x: string): x is DocExt => (DOC_EXTS as readonly string[]).includes(x);

/** Nhận diện đúng loại file qua vài byte đầu (không tin đuôi tên file). */
export function docSniff(buf: Buffer, ext: DocExt): boolean {
  const head = buf.subarray(0, 5).toString('latin1');
  if (ext === 'pdf') return head.startsWith('%PDF-');
  if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') return head.startsWith('PK\u0003\u0004');
  // Tệp chữ: không có byte 0 (loại file nhị phân đổi đuôi)
  return !buf.subarray(0, 4096).includes(0);
}

/* ---------------------------------------------------------------- ZIP (chỉ đọc) */
type ZipEntry = { name: string; method: number; csize: number; size: number; offset: number };

export function zipEntries(buf: Buffer): ZipEntry[] {
  // Tìm "End of central directory" trong 64 KB cuối
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65_557); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw Error('zip');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out: ZipEntry[] = [];
  for (let n = 0; n < count && n < 5000; n++) {
    if (p + 46 > buf.length || buf.readUInt32LE(p) !== 0x02014b50) throw Error('zip');
    const nameLen = buf.readUInt16LE(p + 28), extraLen = buf.readUInt16LE(p + 30), commentLen = buf.readUInt16LE(p + 32);
    out.push({
      method: buf.readUInt16LE(p + 10), csize: buf.readUInt32LE(p + 20), size: buf.readUInt32LE(p + 24),
      offset: buf.readUInt32LE(p + 42), name: buf.subarray(p + 46, p + 46 + nameLen).toString('utf8')
    });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

export function zipRead(buf: Buffer, e: ZipEntry, budget: { left: number }): Buffer {
  const p = e.offset;
  if (p + 30 > buf.length || buf.readUInt32LE(p) !== 0x04034b50) throw Error('zip');
  const start = p + 30 + buf.readUInt16LE(p + 26) + buf.readUInt16LE(p + 28);
  const data = buf.subarray(start, start + e.csize);
  let out: Buffer;
  try {
    out = e.method === 0 ? Buffer.from(data) : e.method === 8 ? inflateRawSync(data, { maxOutputLength: Math.max(1, budget.left) }) : Buffer.alloc(0);
  } catch (err) {
    // Vượt maxOutputLength: zlib ném RangeError (ERR_BUFFER_TOO_LARGE)
    throw Error((err as NodeJS.ErrnoException)?.code === 'ERR_BUFFER_TOO_LARGE' || err instanceof RangeError ? 'too-big' : 'zip');
  }
  budget.left -= out.length;
  if (budget.left <= 0) throw Error('too-big');
  return out;
}

/* ---------------------------------------------------------------- XML → chữ */
const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
export const unescapeXml = (s: string) =>
  s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, x: string) => {
    if (x[0] !== '#') return ENT[x.toLowerCase()] ?? '';
    const code = x[1] === 'x' || x[1] === 'X' ? parseInt(x.slice(2), 16) : parseInt(x.slice(1), 10);
    return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
  });
const stripTags = (s: string) => unescapeXml(s.replace(/<[^>]+>/g, ''));
const byNumber = (a: string, b: string) => Number(a.match(/(\d+)\.xml$/)?.[1] || 0) - Number(b.match(/(\d+)\.xml$/)?.[1] || 0);

function docxText(xml: string) {
  return stripTags(xml
    .replace(/<w:tab\/>/g, '\t')
    .replace(/<w:(br|cr)\b[^>]*\/>/g, '\n')
    .replace(/<\/w:tc>/g, ' | ')
    .replace(/<\/w:p>/g, '\n'));
}

function pptxText(xml: string) {
  return stripTags(xml.replace(/<a:br\b[^>]*\/>/g, '\n').replace(/<\/a:p>/g, '\n'));
}

function xlsxText(sheets: { name: string; xml: string }[], shared: string[]) {
  const out: string[] = [];
  for (const sh of sheets) {
    const rows: string[] = [];
    for (const row of sh.xml.match(/<row\b[\s\S]*?<\/row>/g) || []) {
      const cells: string[] = [];
      for (const c of row.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || []) {
        const type = c.match(/\bt="(\w+)"/)?.[1];
        let v = '';
        if (type === 'inlineStr') v = stripTags(c.match(/<is>([\s\S]*?)<\/is>/)?.[1] || '');
        else {
          const raw = unescapeXml(c.match(/<v>([\s\S]*?)<\/v>/)?.[1] || '');
          v = type === 's' ? shared[Number(raw)] ?? '' : raw;
        }
        if (v.trim()) cells.push(v.trim());
      }
      if (cells.length) rows.push(cells.join(' | '));
    }
    if (rows.length) out.push(`## ${sh.name}\n${rows.join('\n')}`);
  }
  return out.join('\n\n');
}

function officeText(buf: Buffer, ext: 'docx' | 'xlsx' | 'pptx') {
  const entries = zipEntries(buf);
  const budget = { left: UNZIP_MAX };
  const read = (name: string) => { const e = entries.find(x => x.name === name); return e ? zipRead(buf, e, budget).toString('utf8') : ''; };
  if (ext === 'docx') return docxText(read('word/document.xml'));
  if (ext === 'pptx') {
    const slides = entries.map(e => e.name).filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort(byNumber);
    return slides.map((n, i) => `## Trang ${i + 1}\n${pptxText(read(n)).trim()}`).join('\n\n');
  }
  const shared = (read('xl/sharedStrings.xml').match(/<si>[\s\S]*?<\/si>/g) || []).map(si => stripTags(si.replace(/<rPh\b[\s\S]*?<\/rPh>/g, '')));
  const names = [...read('xl/workbook.xml').matchAll(/<sheet\b[^>]*\bname="([^"]*)"/g)].map(m => unescapeXml(m[1]));
  const files = entries.map(e => e.name).filter(n => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(byNumber);
  return xlsxText(files.map((n, i) => ({ name: names[i] || `Trang tính ${i + 1}`, xml: read(n) })), shared);
}

async function pdfText(buf: Buffer) {
  const { extractText, getDocumentProxy } = await import('unpdf');
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { text } = await extractText(pdf, { mergePages: false });
  return (text as string[]).map((t, i) => `## Trang ${i + 1}\n${t.trim()}`).join('\n\n');
}

/** Dọn khoảng trắng: giữ xuống dòng có nghĩa, bỏ dòng trống lặp. */
export function tidyText(s: string) {
  return s
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
    .replace(/[ \t ]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .normalize('NFC');
}

/** Đọc chữ của một file. Trả về chuỗi lỗi tiếng Việt nếu không đọc được. */
export async function extractDocText(buf: Buffer, ext: DocExt): Promise<{ text: string; truncated: boolean } | string> {
  let raw: string;
  try {
    if (ext === 'pdf') raw = await pdfText(buf);
    else if (ext === 'docx' || ext === 'xlsx' || ext === 'pptx') raw = officeText(buf, ext);
    else raw = buf.toString('utf8').replace(/^﻿/, '');
  } catch (e) {
    if ((e as Error)?.message === 'too-big') return 'File giải nén ra quá lớn.';
    return 'Không đọc được file (file hỏng hoặc có mật khẩu).';
  }
  // Bỏ tiêu đề của trang trống ("## Trang 3" không có chữ phía dưới)
  const text = tidyText(raw).split('\n\n').filter(b => !/^## [^\n]*$/.test(b)).join('\n\n');
  if (text.replace(/[\s|#]/g, '').length < 20) {
    return ext === 'pdf' ? 'Không tìm thấy chữ trong PDF (có thể là bản scan dạng ảnh). Hãy dùng bản PDF xuất từ Word hoặc gõ lại nội dung.' : 'File không có nội dung chữ.';
  }
  return { text: text.slice(0, DOC_MAX_CHARS), truncated: text.length > DOC_MAX_CHARS };
}

/* ---------------------------------------------------------------- Chia đoạn cho ANNA tìm */

/** Chia chữ thành các đoạn ~`size` ký tự, cắt ở ranh giới đoạn văn / câu. Giữ tiêu đề trang gần nhất. */
export function splitPassages(text: string, size = 900): string[] {
  const out: string[] = [];
  let cur = '';
  const push = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  const parts = text.split(/\n{2,}|\n(?=## )/);
  for (const para of parts) {
    const pieces = para.length <= size ? [para] : para.split(/(?<=[.!?;:])\s+|\n/).reduce<string[]>((acc, s) => {
      if (acc.length && (acc[acc.length - 1] + ' ' + s).length <= size) acc[acc.length - 1] += ' ' + s;
      else for (let i = 0; i < s.length; i += size) acc.push(s.slice(i, i + size));
      return acc;
    }, []);
    for (const p of pieces) {
      if (cur && (cur.length + p.length + 2) > size) push();
      cur += (cur ? '\n\n' : '') + p;
    }
  }
  push();
  return out;
}
