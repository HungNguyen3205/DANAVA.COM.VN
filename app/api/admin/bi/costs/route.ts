import { NextResponse } from 'next/server';
import { actorOf } from '@/lib/auth';
import { logAction } from '@/lib/database';
import { newId, sql } from '@/lib/campaign-db';
import { COST_CHANNELS, COST_LIMITS, ENTRY_ID_RE, cleanCostInput, monthOfDate, serializeCostMonth, type CostEntry } from '@/lib/bi-costs';
import { bad, noStore, readJson, requireAny } from '@/lib/webinar-admin';
import { loadAllCosts, loadCostMonth, saveCostMonth } from './store';

/**
 * Quản trị → Tăng trưởng → Chi phí marketing. Cùng quyền với /api/admin/bi (users.manage).
 * GET                       → { entries, campaigns:[{id,slug,name}] }
 * POST   { entry }          → thêm khoản chi
 * PUT    { id, at, entry }  → sửa (at = lần sửa cuối đang xem; khác → 409)
 * DELETE { id, at }         → xoá
 * Ghi xong luôn trả lại toàn bộ { entries } để giao diện đồng bộ.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PERM = ['users.manage'] as const; // trùng quyền của mục 'tang-truong' (app/api/admin/bi/route.ts)
const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;

async function campaignList(): Promise<{ id: string; slug: string; name: string }[]> {
  try { return await (await sql()).all<{ id: string; slug: string; name: string }>('SELECT id, slug, name FROM campaigns ORDER BY updated_at DESC LIMIT 500'); } catch { return []; }
}

export async function GET(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const [entries, campaigns] = await Promise.all([loadAllCosts(), campaignList()]);
  return NextResponse.json({ entries, campaigns }, { headers: noStore });
}

async function input(v: Record<string, unknown>) {
  const ids = new Set((await campaignList()).map(c => c.id));
  return cleanCostInput(v.entry, { now: Date.now(), campaignIds: ids });
}

export async function POST(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 5_000);
  if (!v) return bad('Dữ liệu quá dài hoặc không đọc được.', 413);
  const x = await input(v);
  if (typeof x === 'string') return bad(x);
  const month = monthOfDate(x.date);
  const entry: CostEntry = { id: newId('c'), ...x, at: Date.now(), by: user.name.slice(0, COST_LIMITS.by) };
  const json = serializeCostMonth([...(await loadCostMonth(month)), entry]);
  if (typeof json !== 'string') return bad(json.error);
  await saveCostMonth(month, json, user.name);
  await logAction(actorOf(user), 'them-chi-phi-marketing', entry.id, `${entry.date} · ${COST_CHANNELS[entry.channel]} · ${vnd(entry.amount)}`);
  return NextResponse.json({ entry, entries: await loadAllCosts() }, { headers: noStore });
}

/** Tìm khoản chi theo mã + kiểm tra chưa bị người khác sửa */
async function locate(v: Record<string, unknown>): Promise<CostEntry | Response> {
  if (typeof v.id !== 'string' || !ENTRY_ID_RE.test(v.id)) return bad('Mã khoản chi không hợp lệ.');
  const cur = (await loadAllCosts()).find(e => e.id === v.id);
  if (!cur) return bad('Khoản chi không còn (có thể người khác vừa xoá). Tải lại để xem sổ mới.', 404);
  if (typeof v.at !== 'number' || v.at !== cur.at) return bad('Người khác vừa sửa khoản chi này. Tải lại để xem bản mới rồi sửa tiếp.', 409);
  return cur;
}

export async function PUT(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 5_000);
  if (!v) return bad('Dữ liệu quá dài hoặc không đọc được.', 413);
  const cur = await locate(v);
  if (cur instanceof Response) return cur;
  const x = await input(v);
  if (typeof x === 'string') return bad(x);
  const from = monthOfDate(cur.date), to = monthOfDate(x.date);
  const next: CostEntry = { ...cur, ...x, at: Math.max(Date.now(), cur.at + 1), by: user.name.slice(0, COST_LIMITS.by) };
  if (from === to) {
    const json = serializeCostMonth((await loadCostMonth(to)).map(e => (e.id === cur.id ? next : e)));
    if (typeof json !== 'string') return bad(json.error);
    await saveCostMonth(to, json, user.name);
  } else {
    // Đổi sang tháng khác: kiểm tra cả hai tháng trước, ghi tháng mới trước rồi mới bỏ khỏi tháng cũ (lỗi giữa chừng không mất khoản chi)
    const add = serializeCostMonth([...(await loadCostMonth(to)).filter(e => e.id !== cur.id), next]);
    if (typeof add !== 'string') return bad(add.error);
    const rest = serializeCostMonth((await loadCostMonth(from)).filter(e => e.id !== cur.id));
    if (typeof rest !== 'string') return bad(rest.error);
    await saveCostMonth(to, add, user.name);
    await saveCostMonth(from, rest, user.name);
  }
  await logAction(actorOf(user), 'sua-chi-phi-marketing', cur.id, `${cur.date} ${vnd(cur.amount)} → ${next.date} · ${COST_CHANNELS[next.channel]} · ${vnd(next.amount)}`);
  return NextResponse.json({ entry: next, entries: await loadAllCosts() }, { headers: noStore });
}

export async function DELETE(req: Request) {
  const user = await requireAny(req, [...PERM]);
  if (user instanceof Response) return user;
  const v = await readJson(req, 1_000);
  if (!v) return bad('Dữ liệu không đọc được.', 400);
  const cur = await locate(v);
  if (cur instanceof Response) return cur;
  const month = monthOfDate(cur.date);
  const json = serializeCostMonth((await loadCostMonth(month)).filter(e => e.id !== cur.id));
  if (typeof json !== 'string') return bad(json.error);
  await saveCostMonth(month, json, user.name);
  await logAction(actorOf(user), 'xoa-chi-phi-marketing', cur.id, `${cur.date} · ${COST_CHANNELS[cur.channel]} · ${vnd(cur.amount)}`);
  return NextResponse.json({ entries: await loadAllCosts() }, { headers: noStore });
}
