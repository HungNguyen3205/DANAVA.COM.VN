import { NextResponse, after } from 'next/server';
import { requirePermission, actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { can } from '@/lib/permissions';
import { DOC_MAX_BYTES, docSniff, extractDocText, isDocExt } from '@/lib/doc-text';
import { warmVectors } from '@/lib/anna-retrieve';
import { DOC_ID, addDoc, deleteDoc, getDoc, listDocs, readDocFile, updateDoc, type DocLabel } from '@/lib/anna-docs-db';

/**
 * Kho tài liệu ANNA (Quản trị → Trợ lý ANNA → Kho tri thức → Kho tài liệu). Chỉ người đăng nhập admin.
 * GET                         → { docs }
 * GET ?id=&view=text          → { text } chữ đã đọc được (xem trước)
 * GET ?id=&download=1         → file gốc
 * POST (body = file, header x-file-name, x-doc-label: public|review) → { doc }
 *      nhãn 'public' (ANNA dùng ngay) cần quyền xuất bản; 'review' chỉ cần quyền soạn nháp
 * PATCH { id, label?, active? } → đổi nhãn / bật tắt (quyền xuất bản)
 * DELETE ?id=                 → xóa tài liệu và file gốc (quyền xuất bản)
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const noStore = { 'Cache-Control': 'no-store' };
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status, headers: noStore });
const MIME: Record<string, string> = {
  pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain; charset=utf-8', md: 'text/plain; charset=utf-8', csv: 'text/csv; charset=utf-8'
};

export async function GET(req: Request) {
  const user = await requirePermission(req, 'content.read');
  if (user instanceof Response) return user;
  const q = new URL(req.url).searchParams;
  const id = q.get('id') || '';
  if (!id) return NextResponse.json({ docs: await listDocs() }, { headers: noStore });
  const doc = DOC_ID.test(id) ? await getDoc(id) : null;
  if (!doc) return bad('Không tìm thấy tài liệu.', 404);
  if (q.get('view') === 'text') return NextResponse.json({ text: doc.body.slice(0, 50_000), more: doc.body.length > 50_000 }, { headers: noStore });
  const buf = await readDocFile(doc.id, doc.ext);
  if (!buf) return bad('File gốc không còn trên máy chủ.', 404);
  return new Response(new Uint8Array(buf), {
    headers: {
      ...noStore,
      'Content-Type': MIME[doc.ext] || 'application/octet-stream',
      'Content-Disposition': `attachment; filename="file.${doc.ext}"; filename*=UTF-8''${encodeURIComponent(doc.name)}`,
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
      'X-Robots-Tag': 'noindex'
    }
  });
}

export async function POST(req: Request) {
  if (Number(req.headers.get('content-length') || 0) > DOC_MAX_BYTES) return bad('File tối đa 20 MB.', 413);
  const user = await requirePermission(req, 'content.draft', true);
  if (user instanceof Response) return user;
  const label: DocLabel = req.headers.get('x-doc-label') === 'public' ? 'public' : 'review';
  if (label === 'public' && !can(user.role, 'content.publish')) return bad('Chỉ người có quyền xuất bản mới đưa được tài liệu "Công khai · dùng ngay". Hãy chọn nhãn "Cần duyệt".', 403);
  let name = '';
  try { name = decodeURIComponent(req.headers.get('x-file-name') || ''); } catch {}
  name = name.replace(/[\u0000-\u001f\/\\:*?"<>|]+/g, ' ').trim().normalize('NFC').slice(0, 180);
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (!name || !isDocExt(ext)) {
    return bad(['doc', 'xls', 'ppt'].includes(ext) ? 'File Office đời cũ (.doc/.xls/.ppt): hãy mở và lưu lại dạng .docx/.xlsx/.pptx.' : 'Chỉ nhận PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), TXT, MD hoặc CSV.');
  }
  const buf = Buffer.from(await req.arrayBuffer());
  if (!buf.length) return bad('File trống.');
  if (buf.length > DOC_MAX_BYTES) return bad('File tối đa 20 MB.', 413);
  if (!docSniff(buf, ext)) return bad('Nội dung file không khớp với đuôi file (file hỏng hoặc bị đổi đuôi).');
  const read = await extractDocText(buf, ext);
  if (typeof read === 'string') return bad(read, 422);
  const actor = actorOf(user);
  const doc = await addDoc({ name, ext, file: buf, text: read.text, truncated: read.truncated, label }, actor.name);
  if (doc === 'full') return bad('Kho tài liệu đã đủ 500 file. Xóa bớt tài liệu cũ trước.', 409);
  if (label === 'public') after(warmVectors);
  await logAction(actor, 'anna-tai-tai-lieu', doc.id, `${name} (${label === 'public' ? 'công khai' : 'cần duyệt'})`);
  return NextResponse.json({ doc }, { headers: noStore });
}

export async function PATCH(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  let v: { id?: unknown; label?: unknown; active?: unknown };
  try { v = await req.json(); } catch { return bad('Không đọc được dữ liệu gửi lên.'); }
  const id = typeof v.id === 'string' && DOC_ID.test(v.id) ? v.id : '';
  if (!id) return bad('Thiếu mã tài liệu.');
  const change: { label?: DocLabel; active?: boolean } = {};
  if (v.label === 'public' || v.label === 'review') change.label = v.label;
  if (typeof v.active === 'boolean') change.active = v.active;
  if (!Object.keys(change).length) return bad('Không có thay đổi.');
  if (!(await updateDoc(id, change, actorOf(user).name))) return bad('Không tìm thấy tài liệu.', 404);
  await logAction(actorOf(user), 'anna-sua-tai-lieu', id, JSON.stringify(change));
  if (change.label === 'public' || change.active) after(warmVectors);
  return NextResponse.json({ ok: true }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requirePermission(req, 'content.publish', true);
  if (user instanceof Response) return user;
  const id = new URL(req.url).searchParams.get('id') || '';
  if (!DOC_ID.test(id)) return bad('Thiếu mã tài liệu.');
  if (!(await deleteDoc(id))) return bad('Không tìm thấy tài liệu.', 404);
  await logAction(actorOf(user), 'anna-xoa-tai-lieu', id);
  return NextResponse.json({ ok: true }, { headers: noStore });
}
