/**
 * Thông tin quản lý ảnh trong Thư viện (admin → Tài nguyên → Thư viện ảnh): tên hiển thị, tag, nhóm tự đặt (album).
 * Lưu ở <thư mục ảnh tải lên>/meta.json (cùng chỗ với ảnh tải lên → không mất khi triển khai bản mới).
 * Khóa = đường dẫn ảnh (/assets/uploads/<mã>.webp hoặc ảnh có sẵn /assets/...). Chỉ chạy ở máy chủ.
 */
import { join } from 'node:path';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { mediaDirectory } from './media-storage.ts';

export type MediaMeta = { title?: string; tags?: string[]; folder?: string };
export type MediaMetaFile = { items: Record<string, MediaMeta>; folders: string[] };

const FILE = 'meta.json';
const clean = (s: unknown, max: number) => (typeof s === 'string' ? s.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max) : '');
export const cleanTitle = (s: unknown) => clean(s, 120);
export const cleanFolder = (s: unknown) => clean(s, 50);
export const cleanTags = (v: unknown) => (Array.isArray(v) ? [...new Set(v.map(x => clean(x, 30).toLowerCase()).filter(Boolean))].slice(0, 12) : []);
export const validMediaUrl = (u: unknown): u is string => typeof u === 'string' && u.length <= 250 && /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g|svg|gif)$/.test(u) && !u.includes('..');

export async function readMediaMeta(): Promise<MediaMetaFile> {
  try {
    const v = JSON.parse(await readFile(join(await mediaDirectory(), FILE), 'utf8')) as Partial<MediaMetaFile>;
    return { items: v.items && typeof v.items === 'object' ? v.items : {}, folders: Array.isArray(v.folders) ? v.folders.map(cleanFolder).filter(Boolean) : [] };
  } catch { return { items: {}, folders: [] }; }
}

export async function writeMediaMeta(meta: MediaMetaFile): Promise<void> {
  const dir = await mediaDirectory(), tmp = join(dir, `${FILE}.${process.pid}.tmp`);
  // Gọn: bỏ mục rỗng; nhóm = danh sách đã tạo + nhóm đang có ảnh
  const items = Object.fromEntries(Object.entries(meta.items).filter(([, m]) => m.title || m.folder || m.tags?.length));
  const folders = [...new Set([...meta.folders, ...Object.values(items).map(m => m.folder || '')].filter(Boolean))].slice(0, 100);
  await writeFile(tmp, JSON.stringify({ items, folders }), { mode: 0o600 });
  await rename(tmp, join(dir, FILE));
}
