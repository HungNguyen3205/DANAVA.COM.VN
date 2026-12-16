/**
 * File báo giá / hợp đồng của sổ landing LadiPage: cất RIÊNG TƯ ở <DANAVA_DATA_DIR>/ladi-files/<32 hex>.<đuôi>
 * (không nằm trong /assets/uploads công khai). Chỉ API /api/admin/ladi-sites/files/ (đã đăng nhập) đọc được.
 */
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { LADI_FILE_ID, type LadiFile, type LadiInput } from './ladi-sites.ts';

/** Thư mục riêng tư cho từng sổ: 'ladi-files' (Landing LadiPage), 'crm-files' (hợp đồng CRM). */
export type FileFolder = 'ladi-files' | 'crm-files';

async function dir(folder: FileFolder = 'ladi-files') {
  const base = process.env.VERCEL
    ? (process.env.DANAVA_DATA_DIR && process.env.DANAVA_DATA_DIR.startsWith('/tmp') ? process.env.DANAVA_DATA_DIR : '/tmp/.data')
    : resolve(/* turbopackIgnore: true */ process.env.DANAVA_DATA_DIR || '.data');
  // Hai nhánh cố định (không resolve(base, biến)): Turbopack không đoán được đường dẫn động sẽ gom CẢ dự án vào bản build
  const root = folder === 'crm-files' ? resolve(base, 'crm-files') : resolve(base, 'ladi-files');
  await mkdir(root, { recursive: true, mode: 0o700 });
  return root;
}

export const LADI_MIME: Record<string, string> = {
  pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', zip: 'application/zip'
};

/** Nhận diện đúng loại file qua vài byte đầu (không tin đuôi tên file người dùng gửi). */
function sniff(buf: Buffer, ext: string): boolean {
  const head = buf.subarray(0, 8).toString('latin1');
  if (ext === 'pdf') return head.startsWith('%PDF-');
  if (['docx', 'xlsx', 'pptx', 'zip'].includes(ext)) return head.startsWith('PK\u0003\u0004');
  if (['doc', 'xls', 'ppt'].includes(ext)) return buf.subarray(0, 8).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]));
  if (ext === 'png') return head.startsWith('\u0089PNG');
  if (ext === 'jpg' || ext === 'jpeg') return buf[0] === 0xff && buf[1] === 0xd8;
  if (ext === 'webp') return head.startsWith('RIFF') && buf.subarray(8, 12).toString('latin1') === 'WEBP';
  return false;
}

export async function saveLadiFile(name: string, buf: Buffer, folder: FileFolder = 'ladi-files'): Promise<LadiFile | string> {
  const clean = name.replace(/[\u0000-\u001f\/:*?"<>|]+/g, ' ').trim().normalize('NFC').slice(0, 160);
  const ext = (clean.split('.').pop() || '').toLowerCase();
  if (!clean || !(ext in LADI_MIME)) return 'Chỉ nhận PDF, Word, Excel, PowerPoint, ảnh (PNG/JPG/WebP) hoặc ZIP.';
  if (!sniff(buf, ext)) return 'Nội dung file không khớp với đuôi file (file hỏng hoặc đổi đuôi).';
  const id = `${randomUUID().replace(/-/g, '')}.${ext}`;
  await writeFile(join(/* turbopackIgnore: true */ await dir(folder), id), buf, { mode: 0o600 });
  return { id, name: clean, size: buf.length, at: Date.now() };
}

export async function readLadiFile(id: string, folder: FileFolder = 'ladi-files'): Promise<Buffer | null> {
  if (!LADI_FILE_ID.test(id)) return null;
  try { return await readFile(join(/* turbopackIgnore: true */ await dir(folder), id)); } catch { return null; }
}

export async function removeLadiFiles(ids: string[], folder: FileFolder = 'ladi-files') {
  const root = await dir(folder);
  await Promise.all(ids.filter(id => LADI_FILE_ID.test(id)).map(id => unlink(join(/* turbopackIgnore: true */ root, id)).catch(() => {})));
}

export const fileIds = (x: Pick<LadiInput, 'quote' | 'contract' | 'invoice'>) => [...x.quote.files, ...x.contract.files, ...x.invoice.files].map(f => f.id);
