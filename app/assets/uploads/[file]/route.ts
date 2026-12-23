import { open, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { mediaDirectory, validMediaName, validModelName, validVideoName } from '@/lib/media-storage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const VIDEO_MIME: Record<string, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime'
};

/** Ảnh (.webp), video (.mp4, .webm, .mov — có hỗ trợ HTTP Range 206) và mô hình 3D thiết bị (.glb) tải lên từ admin. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const isModel = validModelName(file);
  const isVideo = validVideoName(file);
  if (!validMediaName(file) && !isModel && !isVideo) return new Response(null, { status: 404 });

  try {
    const full = join(/* turbopackIgnore: true */ await mediaDirectory(), file);
    if (isVideo) {
      const info = await stat(/* turbopackIgnore: true */ full);
      const ext = file.split('.').pop()?.toLowerCase() || 'mp4';
      const contentType = VIDEO_MIME[ext] || 'video/mp4';
      const baseHeaders: Record<string, string> = {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'public,max-age=31536000,immutable',
        'X-Content-Type-Options': 'nosniff'
      };
      const range = req.headers.get('range');
      if (range && info.size > 0) {
        const m = range.match(/^bytes=(\d*)-(\d*)$/);
        if (!m) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
        const start = m[1] ? Number(m[1]) : 0;
        const end = m[2] ? Math.min(Number(m[2]), info.size - 1) : info.size - 1;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= info.size) {
          return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${info.size}` } });
        }
        const length = end - start + 1;
        const buf = Buffer.allocUnsafe(length);
        const fh = await open(/* turbopackIgnore: true */ full, 'r');
        try {
          const { bytesRead } = await fh.read(buf, 0, length, start);
          return new Response(new Uint8Array(buf.buffer, buf.byteOffset, bytesRead), {
            status: 206,
            headers: {
              ...baseHeaders,
              'Content-Range': `bytes ${start}-${start + bytesRead - 1}/${info.size}`,
              'Content-Length': String(bytesRead)
            }
          });
        } finally {
          await fh.close();
        }
      }
      const bytes = await readFile(/* turbopackIgnore: true */ full);
      return new Response(new Uint8Array(bytes), {
        headers: { ...baseHeaders, 'Content-Length': String(bytes.byteLength) }
      });
    }

    const bytes = await readFile(/* turbopackIgnore: true */ full);
    return new Response(new Uint8Array(bytes), {
      headers: {
        'Content-Type': isModel ? 'model/gltf-binary' : 'image/webp',
        'Cache-Control': 'public,max-age=31536000,immutable',
        'X-Content-Type-Options': 'nosniff'
      }
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
