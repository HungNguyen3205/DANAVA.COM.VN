import { NextResponse } from 'next/server';
import { requirePermission } from '@/lib/auth';
import { LADI_FILE_ID, LADI_FILE_MAX } from '@/lib/ladi-sites';
import { LADI_MIME, readLadiFile, saveLadiFile } from '@/lib/ladi-files';

/**
 * File hợp đồng của CRM khách hàng (riêng tư, thư mục crm-files, chỉ người có quyền xem khách hàng).
 * POST (body = nội dung file, header x-file-name = tên file mã hoá URI) → { file: LadiFile }. File chỉ được giữ khi lưu vào một hợp đồng (file không gắn vào đâu sẽ nằm lại thư mục, không ai mở được nếu không có mã).
 * GET ?id=<mã>&name=<tên>[&download=1]   → mở file (PDF / ảnh xem ngay trên trình duyệt, loại khác tải về)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };

export async function POST(req: Request) {
  const user = await requirePermission(req, 'leads.write', true);
  if (user instanceof Response) return user;
  const size = Number(req.headers.get('content-length') || 0);
  if (size > LADI_FILE_MAX) return NextResponse.json({ error: 'File tối đa 15 MB.' }, { status: 413, headers: noStore });
  let name = '';
  try { name = decodeURIComponent(req.headers.get('x-file-name') || ''); } catch {}
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) return NextResponse.json({ error: 'File trống.' }, { status: 400, headers: noStore });
  if (buf.length > LADI_FILE_MAX) return NextResponse.json({ error: 'File tối đa 15 MB.' }, { status: 413, headers: noStore });
  const file = await saveLadiFile(name, buf, 'crm-files');
  if (typeof file === 'string') return NextResponse.json({ error: file }, { status: 400, headers: noStore });
  return NextResponse.json({ file }, { headers: noStore });
}

export async function GET(req: Request) {
  const user = await requirePermission(req, 'leads.read');
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  const id = q.get('id') || '';
  if (!LADI_FILE_ID.test(id)) return new Response(null, { status: 404 });
  const buf = await readLadiFile(id, 'crm-files');
  if (!buf) return new Response('Không tìm thấy file (có thể đã bị xoá).', { status: 404, headers: { ...noStore, 'Content-Type': 'text/plain; charset=utf-8' } });
  const ext = id.split('.').pop() as string;
  const inline = !q.get('download') && (ext === 'pdf' || ['png', 'jpg', 'jpeg', 'webp'].includes(ext));
  const name = (q.get('name') || `file.${ext}`).replace(/[\r\n"]/g, '').slice(0, 160);
  return new Response(new Uint8Array(buf), {
    headers: {
      ...noStore,
      'Content-Type': LADI_MIME[ext] || 'application/octet-stream',
      'Content-Disposition': `${inline ? 'inline' : 'attachment'}; filename="file.${ext}"; filename*=UTF-8''${encodeURIComponent(name)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
      'X-Robots-Tag': 'noindex'
    }
  });
}
