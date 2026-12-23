import { NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { mediaDirectory, validVideoName } from '@/lib/media-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const limit = 50 * 1024 * 1024;
const MAX_VIDEOS = 200;

function detectVideoExt(buf: Buffer): 'mp4' | 'webm' | 'mov' | null {
  // WebM / Matroska EBML magic: 1A 45 DF A3
  if (buf.length >= 4 && buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) return 'webm';
  // ISO Base Media (MP4 / QuickTime MOV): box 'ftyp' tại byte 4..8
  if (buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp') {
    const brand = buf.toString('ascii', 8, 12);
    return brand === 'qt  ' ? 'mov' : 'mp4';
  }
  return null;
}

/** Tải file video (.mp4, .webm, .mov, tối đa 50 MB) trực tiếp từ admin, giữ nguyên kích cỡ & chất lượng gốc. */
export async function POST(req: Request) {
  const user = await requirePermission(req, 'media.write', true);
  if (user instanceof Response) return user.status === 401 ? new Response(null, { status: 403 }) : user;
  if (Number(req.headers.get('content-length') || 0) > limit) {
    return NextResponse.json({ error: 'Video tối đa 50 MB.' }, { status: 413 });
  }
  try {
    const reader = req.body?.getReader();
    if (!reader) return new Response(null, { status: 400 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > limit) {
        await reader.cancel();
        return NextResponse.json({ error: 'Video tối đa 50 MB.' }, { status: 413 });
      }
      chunks.push(value);
    }
    const input = Buffer.concat(chunks);
    const ext = detectVideoExt(input);
    if (!ext) {
      return NextResponse.json({ error: 'Chỉ nhận file video MP4, WebM hoặc MOV hợp lệ.' }, { status: 400 });
    }
    const dir = await mediaDirectory();
    const existing = (await readdir(/* turbopackIgnore: true */ dir)).filter(validVideoName);
    if (existing.length >= MAX_VIDEOS) {
      return NextResponse.json({ error: `Kho video tải lên đã đạt giới hạn ${MAX_VIDEOS} video.` }, { status: 409 });
    }
    const name = `${randomUUID()}.${ext}`;
    await writeFile(join(/* turbopackIgnore: true */ dir, name), input, { flag: 'wx', mode: 0o600 });
    await logAction(actorOf(user), 'tai-video', name);
    return NextResponse.json({ url: `/assets/uploads/${name}`, bytes: input.length }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu video. Kiểm tra định dạng và dung lượng file.' }, { status: 400 });
  }
}
