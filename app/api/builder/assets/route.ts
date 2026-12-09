import { randomUUID } from 'node:crypto';
import { unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { bwUser, fail, ok, readJson } from '@/lib/builder/api';
import { assetDir } from '@/lib/builder/files';
import { WORKSPACE_QUOTA } from '@/lib/builder/schema';
import { addAsset, BwError, listAssets, removeAsset, requireWorkspace, storageUsed, updateAsset } from '@/lib/builder/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Ảnh của không gian: ?ws= */
export async function GET(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { return ok(await listAssets(user, new URL(req.url).searchParams.get('ws') || '')); } catch (e) { return fail(e); }
}

/**
 * Tải ảnh lên: thân yêu cầu là file ảnh (PNG/JPG/WebP ≤ 6 MB), ?ws=<không gian>, tên gốc ở x-file-name.
 * Máy chủ kiểm tra quyền, định dạng thật (không tin phần mở rộng), hạn mức dung lượng; nén lại thành WebP ≤ 2400px.
 */
export async function POST(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const ws = new URL(req.url).searchParams.get('ws') || '';
    await requireWorkspace(user, ws, 'edit');
    const limit = WORKSPACE_QUOTA.imageBytes;
    if (Number(req.headers.get('content-length') || 0) > limit) throw new BwError(413, 'Ảnh tối đa 6 MB.');
    const reader = req.body?.getReader();
    if (!reader) throw new BwError(400, 'Chưa có ảnh.');
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) { await reader.cancel(); throw new BwError(413, 'Ảnh tối đa 6 MB.'); }
      chunks.push(value);
    }
    const input = Buffer.concat(chunks);
    const isPNG = input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const isJPEG = input[0] === 255 && input[1] === 216 && input[2] === 255;
    const isWebP = input.toString('ascii', 0, 4) === 'RIFF' && input.toString('ascii', 8, 12) === 'WEBP';
    if (!isPNG && !isJPEG && !isWebP) throw new BwError(400, 'Chỉ nhận ảnh PNG, JPG hoặc WebP.');
    let output: Buffer, width = 0, height = 0;
    try {
      const p = sharp(input, { limitInputPixels: 16_000_000, failOn: 'error' });
      const info = await p.metadata();
      if (!['png', 'jpeg', 'webp'].includes(info.format || '') || (info.pages || 1) > 1) throw 0;
      const res = await p.rotate().resize({ width: 2400, height: 2400, fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
      output = res.data; width = res.info.width; height = res.info.height;
    } catch { throw new BwError(400, 'Không đọc được ảnh. Kiểm tra định dạng và kích thước.'); }
    if ((await storageUsed(ws)) + output.length > WORKSPACE_QUOTA.storageBytes) throw new BwError(409, 'Thư viện ảnh đã đạt hạn mức dung lượng. Hãy xóa bớt ảnh không dùng.');
    const file = randomUUID() + '.webp';
    await writeFile(join(await assetDir(ws), file), output, { flag: 'wx', mode: 0o600 });
    let name = '';
    try { name = decodeURIComponent(req.headers.get('x-file-name') || ''); } catch {}
    const asset = await addAsset(user, ws, { file, name: name.replace(/\.[a-z0-9]{2,5}$/i, '') || 'Ảnh', bytes: output.length, width, height });
    return ok({ asset }, 201);
  } catch (e) { return fail(e); }
}

/** Sửa mô tả ảnh (alt) / tên: { id, alt?, name? } */
export async function PATCH(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try { const v = await readJson(req); return ok({ asset: await updateAsset(user, String(v.id || ''), v) }); } catch (e) { return fail(e); }
}

/** Xóa ảnh: { id } */
export async function DELETE(req: Request) {
  const user = await bwUser(req);
  if (user instanceof Response) return user;
  try {
    const v = await readJson(req);
    const { workspaceId, file } = await removeAsset(user, String(v.id || ''));
    try { await unlink(join(await assetDir(workspaceId), file)); } catch { /* file đã xóa */ }
    return ok({ ok: true });
  } catch (e) { return fail(e); }
}
