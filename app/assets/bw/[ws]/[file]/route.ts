import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ASSET_FILE, WS_ID, assetDir } from '@/lib/builder/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Ảnh của website khách (Web Builder). Tên file là mã ngẫu nhiên; chỉ phục vụ file .webp đúng định dạng tên. */
export async function GET(_req: Request, { params }: { params: Promise<{ ws: string; file: string }> }) {
  const { ws, file } = await params;
  if (!WS_ID.test(ws) || !ASSET_FILE.test(file)) return new Response(null, { status: 404 });
  try {
    const bytes = await readFile(join(await assetDir(ws), file));
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public,max-age=31536000,immutable', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response(null, { status: 404 });
  }
}
