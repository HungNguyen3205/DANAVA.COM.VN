import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { cleanWebinarInput, slugify, validSlug } from '@/lib/webinar';
import { createWebinar } from '@/lib/webinar-db';
import { readWebinarXlsx, templateXlsx } from '@/lib/webinar-xlsx';
import { bad, noStore, requireAny } from '@/lib/webinar-admin';

/**
 * Tạo webinar từ file Excel (Quản trị → Webinar & Workshop → Nội dung webinar).
 * GET  → tải file mẫu .xlsx (điền sẵn nội dung webinar DANAVA Studio làm ví dụ)
 * POST (thân = file .xlsx, tối đa 2 MB, kèm x-csrf-token) → kiểm tra như khi lưu tay, tạo webinar NHÁP → { webinar }
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const MAX = 2 * 1024 * 1024;

export async function GET(req: Request) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  return new Response(new Uint8Array(templateXlsx()), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="webinar-mau.xlsx"; filename*=UTF-8''webinar-m%E1%BA%ABu.xlsx`,
      'Cache-Control': 'no-store'
    }
  });
}

export async function POST(req: Request) {
  const user = await requireAny(req, ['content.draft']);
  if (user instanceof Response) return user;
  if (Number(req.headers.get('content-length') || 0) > MAX) return bad('File quá lớn (tối đa 2 MB).', 413);
  const buf = Buffer.from(await req.arrayBuffer());
  if (buf.length > MAX) return bad('File quá lớn (tối đa 2 MB).', 413);
  if (buf.length < 4 || buf.readUInt32LE(0) !== 0x04034b50) return bad('File không phải Excel (.xlsx). Hãy dùng file tải từ nút "Tải file Excel mẫu".');
  const parsed = readWebinarXlsx(buf);
  if (typeof parsed === 'string') return bad(parsed);
  const content = cleanWebinarInput(parsed.raw);
  if (typeof content === 'string') return bad(content);
  const base = validSlug(parsed.slug) ? parsed.slug : slugify(content.title) || 'webinar';
  for (let i = 1; i < 30; i++) {
    const w = await createWebinar(content, i > 1 ? `${base}-${i}` : base, user.name);
    if (w !== 'slug') {
      await logAction(actorOf(user), 'nhap-webinar-excel', w.slug, content.title);
      return NextResponse.json({ webinar: w }, { headers: noStore });
    }
  }
  return bad('Đường dẫn bị trùng, hãy đổi đường dẫn trong file.');
}
