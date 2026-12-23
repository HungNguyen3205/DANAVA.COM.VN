import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { listMedia, mediaDirectory, validMediaName } from '@/lib/media-storage';
import { cleanFolder, cleanTags, cleanTitle, readMediaMeta, validMediaUrl, writeMediaMeta } from '@/lib/media-meta';
import { can } from '@/lib/permissions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const limit = 6 * 1024 * 1024;

export async function GET(req: Request) {
  const user = await requirePermission(req, 'media.read');
  if (user instanceof Response) return user;
  const meta = await readMediaMeta();
  return NextResponse.json({ items: await listMedia(), meta: meta.items, folders: meta.folders }, { headers: { 'Cache-Control': 'no-store' } });
}

/**
 * Sửa thông tin ảnh (tên hiển thị, tag, nhóm) — một hoặc nhiều ảnh:
 *   { urls: [...], title?, tags?, addTags?, folder? }   (folder: '' = bỏ khỏi nhóm)
 *   { createFolder: 'Tên nhóm' } · { renameFolder: { from, to } } · { deleteFolder: 'Tên nhóm' } (ảnh trong nhóm giữ nguyên, chỉ bỏ nhóm)
 */
export async function PATCH(req: Request) {
  const user = await requirePermission(req, 'media.write', true);
  if (user instanceof Response) return user;
  if (!can(user.role, 'content.draft')) return NextResponse.json({ error: 'Tài khoản này không sửa được thư viện ảnh.' }, { status: 403 });
  if (Number(req.headers.get('content-length') || 0) > 64_000) return new Response(null, { status: 413 });
  let v: Record<string, unknown>;
  try { v = await req.json(); } catch { return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 }); }
  const meta = await readMediaMeta();
  if (v.createFolder !== undefined) {
    const f = cleanFolder(v.createFolder);
    if (!f) return NextResponse.json({ error: 'Tên nhóm không hợp lệ.' }, { status: 400 });
    if (!meta.folders.includes(f)) meta.folders.push(f);
  } else if (v.renameFolder && typeof v.renameFolder === 'object') {
    const { from, to } = v.renameFolder as { from?: unknown; to?: unknown };
    const a = cleanFolder(from), b = cleanFolder(to);
    if (!a || !b) return NextResponse.json({ error: 'Tên nhóm không hợp lệ.' }, { status: 400 });
    meta.folders = meta.folders.map(x => (x === a ? b : x));
    for (const m of Object.values(meta.items)) if (m.folder === a) m.folder = b;
  } else if (v.deleteFolder !== undefined) {
    const f = cleanFolder(v.deleteFolder);
    meta.folders = meta.folders.filter(x => x !== f);
    for (const m of Object.values(meta.items)) if (m.folder === f) delete m.folder;
  } else {
    const urls = Array.isArray(v.urls) ? v.urls.filter(validMediaUrl).slice(0, 500) : [];
    if (!urls.length) return NextResponse.json({ error: 'Chưa chọn ảnh.' }, { status: 400 });
    for (const u of urls) {
      const m = { ...(meta.items[u] || {}) };
      if (v.title !== undefined) { const t = cleanTitle(v.title); if (t) m.title = t; else delete m.title; }
      if (v.tags !== undefined) { const t = cleanTags(v.tags); if (t.length) m.tags = t; else delete m.tags; }
      if (v.addTags !== undefined) m.tags = cleanTags([...(m.tags || []), ...cleanTags(v.addTags)]);
      if (v.folder !== undefined) { const f = cleanFolder(v.folder); if (f) { m.folder = f; if (!meta.folders.includes(f)) meta.folders.push(f); } else delete m.folder; }
      meta.items[u] = m;
    }
  }
  await writeMediaMeta(meta);
  await logAction(actorOf(user), 'sua-thu-vien-anh', JSON.stringify(v).slice(0, 200));
  const after = await readMediaMeta();
  return NextResponse.json({ meta: after.items, folders: after.folders }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Xóa ảnh TẢI LÊN (ảnh có sẵn của website không xóa được): { urls: ['/assets/uploads/<mã>.webp', …] } */
export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'media.write', true);
  if (user instanceof Response) return user;
  if (!can(user.role, 'content.publish')) return NextResponse.json({ error: 'Chỉ Biên tập / Quản trị mới xóa được ảnh.' }, { status: 403 });
  let v: { urls?: unknown };
  try { v = await req.json(); } catch { return NextResponse.json({ error: 'Dữ liệu không hợp lệ.' }, { status: 400 }); }
  const names = (Array.isArray(v.urls) ? v.urls : []).filter((u): u is string => typeof u === 'string' && u.startsWith('/assets/uploads/'))
    .map(u => u.slice('/assets/uploads/'.length)).filter(validMediaName).slice(0, 200);
  if (!names.length) return NextResponse.json({ error: 'Chỉ xóa được ảnh tải lên.' }, { status: 400 });
  const dir = await mediaDirectory(), meta = await readMediaMeta();
  let deleted = 0;
  for (const n of names) {
    try { await unlink(join(dir, n)); deleted++; } catch { /* đã xóa trước đó */ }
    delete meta.items[`/assets/uploads/${n}`];
  }
  await writeMediaMeta(meta);
  await logAction(actorOf(user), 'xoa-anh', names.join(', ').slice(0, 300));
  return NextResponse.json({ deleted }, { headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(req: Request) {
  const user = await requirePermission(req, 'media.write', true);
  // Chưa đăng nhập cũng trả 403 như trước (không tiết lộ thêm)
  if (user instanceof Response) return user.status === 401 ? new Response(null, { status: 403 }) : user;
  const original = new URL(req.url).searchParams.get('original') === '1';
  const maxBytes = original ? 15 * 1024 * 1024 : limit;
  const maxLabel = original ? '15 MB' : '6 MB';
  if (Number(req.headers.get('content-length') || 0) > maxBytes) return NextResponse.json({ error: `Ảnh tối đa ${maxLabel}.` }, { status: 413 });
  try {
    const reader = req.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > maxBytes) { await reader.cancel(); return NextResponse.json({ error: `Ảnh tối đa ${maxLabel}.` }, { status: 413 }); }
      chunks.push(value);
    }
    const input = Buffer.concat(chunks);
    const isPNG = input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
      isJPEG = input[0] === 255 && input[1] === 216 && input[2] === 255,
      isWebP = input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP';
    if (!isPNG && !isJPEG && !isWebP) return NextResponse.json({ error: 'Chỉ nhận ảnh PNG, JPG hoặc WebP hợp lệ.' }, { status: 400 });
    const processor = sharp(input, { limitInputPixels: original ? 64_000_000 : 16_000_000, failOn: 'error' });
    const info = await processor.metadata();
    if (!['png', 'jpeg', 'webp'].includes(info.format || '') || (info.pages || 1) > 1) throw Error('Ảnh tĩnh không hợp lệ');
    if ((await listMedia()).length >= 500) return NextResponse.json({ error: 'Kho ảnh đã đạt giới hạn 500 ảnh.' }, { status: 409 });
    const rotated = processor.rotate();
    const resized = original ? rotated : rotated.resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true });
    const output = await resized.webp({ quality: original ? 95 : 90 }).toBuffer();
    const name = randomUUID() + '.webp';
    await writeFile(join(await mediaDirectory(), name), output, { flag: 'wx', mode: 0o600 });
    await logAction(actorOf(user), 'tai-anh', name);
    return NextResponse.json({ url: `/assets/uploads/${name}`, bytes: output.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể xử lý ảnh. Kiểm tra định dạng, kích thước và dung lượng.' }, { status: 400 });
  }
}
