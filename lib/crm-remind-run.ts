/**
 * Chạy nhắc gia hạn qua email cho khách sắp hết hạn (mốc 30 / 7 / 1 ngày, lib/crm.ts → REMIND_DAYS). Chỉ máy chủ dùng.
 * Thứ tự để KHÔNG BAO GIỜ gửi trùng: đánh dấu "đã nhắc" trong hồ sơ khách (kiểm tra phiên bản) → gửi email
 * → gửi lỗi thì gỡ đánh dấu (lần chạy sau thử lại). Mỗi lần gửi ghi vào nhật ký chăm sóc của khách.
 * Tự chạy: cron cPanel gọi /api/cron/crm-remind/ mỗi ngày; thêm nữa, khi có người mở trang quản trị sau 8 giờ sáng mà hôm nay chưa chạy.
 */
import { logAction, db } from './database.ts';
import { SYSTEM_AUTHOR, currentStage, dueReminders, newSubId, remindStage, today, type CrmCustomer, type CrmInput, type CrmItem } from './crm.ts';
import { composeReminder } from './crm-remind.ts';
import { getCustomer, listCustomers, updateCustomer } from './crm-db.ts';
import { sendWith } from './crm-mail.ts';
import { anySender, senderFor } from './crm-mailbox-db.ts';

export type RemindResult = { sent: { name: string; email: string; items: string[] }[]; failed: { name: string; error: string }[]; noEmail: string[] };
const SYSTEM = { id: 'system', name: SYSTEM_AUTHOR };
const vnDate = (d: string) => d.split('-').reverse().join('/');
const strip = ({ id: _i, createdAt: _c, updatedAt: _u, updatedBy: _b, ...rest }: CrmCustomer): CrmInput => rest;

/**
 * Gửi email nhắc cho một khách với các sản phẩm `items`. Trả '' nếu thành công, hoặc câu báo lỗi.
 * stages: mốc đánh dấu cho từng sản phẩm (gửi tay: mốc gấp nhất đã tới, có thể không có).
 */
async function sendOne(c: CrmCustomer, items: CrmItem[], by: string, how: 'tự động' | 'gửi tay', stages: Map<string, number | null>): Promise<{ error: string; item?: CrmCustomer }> {
  const now = Date.now();
  // Hộp thư gửi của khách (hỏng / bị xoá → báo lỗi, không tự đổi sang hộp thư của đơn vị khác)
  const sender = await senderFor(c.mailbox);
  if (typeof sender === 'string') return { error: sender };
  const mail = composeReminder(c, items, now, sender.brand);
  const noteId = newSubId('nt');
  const list = items.map(i => `${i.name}${i.plan ? ` (${i.plan})` : ''} – hết hạn ${vnDate(i.end)}`).join('; ');
  const base = strip(c);
  const marked: CrmInput = {
    ...base,
    items: base.items.map(i => { const st = stages.get(i.id); return st ? { ...i, reminded: `${i.end}|${st}` } : i; }),
    notes: [{ id: noteId, at: now, by, text: `Đã gửi email nhắc gia hạn (${how}) từ ${sender.smtp.fromAddress} tới ${c.email}: ${list}.` }, ...base.notes].slice(0, 300)
  };
  // 1. Đánh dấu trước (người khác vừa sửa → bỏ qua lượt này, lần sau thử lại)
  const claimed = await updateCustomer(c.id, marked, by, c.updatedAt);
  if (!claimed) return { error: 'Không tìm thấy khách hàng.' };
  if (claimed === 'conflict') return { error: 'Hồ sơ khách vừa được sửa, thử lại.' };
  // 2. Gửi
  const error = await sendWith(sender.smtp, mail, { bcc: true });
  if (!error) return { error: '', item: claimed };
  // 3. Lỗi → gỡ đánh dấu, ghi lỗi vào nhật ký
  for (let attempt = 0; attempt < 3; attempt++) {
    const cur = await getCustomer(c.id);
    if (!cur) break;
    const b = strip(cur);
    const undo: CrmInput = {
      ...b,
      items: b.items.map(i => { const old = c.items.find(o => o.id === i.id); return stages.get(i.id) && old ? { ...i, reminded: old.reminded } : i; }),
      notes: b.notes.map(n => (n.id === noteId ? { ...n, text: `Gửi email nhắc gia hạn (${how}) tới ${c.email} KHÔNG thành công: ${error}` } : n))
    };
    const r = await updateCustomer(c.id, undo, by, cur.updatedAt);
    if (r && r !== 'conflict') return { error, item: r };
  }
  return { error };
}

let running: Promise<RemindResult> | null = null;
let autoDay = '';

/** Chạy nhắc cho mọi khách tới mốc. Hai lần gọi cùng lúc dùng chung một lượt chạy. */
export function runReminders(by = SYSTEM_AUTHOR, actor = SYSTEM): Promise<RemindResult> {
  if (running) return running;
  running = (async () => {
    const out: RemindResult = { sent: [], failed: [], noEmail: [] };
    const now = Date.now();
    for (const { customer, items } of dueReminders(await listCustomers(), now)) {
      if (!customer.email) { out.noEmail.push(customer.name); continue; }
      const stages = new Map(items.map(i => [i.id, remindStage(i, now)]));
      const r = await sendOne(customer, items, by, 'tự động', stages);
      if (r.error) out.failed.push({ name: customer.name, error: r.error });
      else out.sent.push({ name: customer.name, email: customer.email, items: items.map(i => i.name) });
    }
    autoDay = today(now);
    await logAction(actor, 'crm-nhac-gia-han', `${out.sent.length} email`,
      JSON.stringify({ sent: out.sent.length, failed: out.failed.length, noEmail: out.noEmail.length, errors: out.failed.slice(0, 3).map(f => f.error) }));
    return out;
  })().finally(() => { running = null; });
  return running;
}

/** Tự chạy một lần mỗi ngày (sau 8 giờ sáng giờ Việt Nam) khi có người mở trang quản trị — dự phòng khi chưa cài cron. */
export function maybeAutoRun(now = Date.now()) {
  if (running) return;
  const day = today(now);
  const hour = new Date(now + 7 * 3600_000).getUTCHours();
  if (autoDay === day || hour < 8) return;
  autoDay = day;
  (async () => {
    if (!(await anySender())) { autoDay = ''; return; } // chưa có hộp thư gửi: thử lại lần sau
    const r = await lastRun();
    if (r && today(r.at) === day) return; // tiến trình khác / cron đã chạy hôm nay
    return runReminders();
  })().catch(e => console.error('[crm-remind] auto run failed', (e as Error)?.name));
}

/** Gửi tay cho một khách (nút "Gửi email nhắc" trong trang chi tiết). */
export async function sendManual(id: string, itemIds: string[], by: string) {
  const c = await getCustomer(id);
  if (!c) return { error: 'Không tìm thấy khách hàng.' };
  if (!c.email) return { error: 'Khách chưa có email. Thêm email trong “Sửa thông tin” trước.' };
  const items = c.items.filter(i => itemIds.includes(i.id) && i.end && !i.stopped);
  if (!items.length) return { error: 'Chọn ít nhất một sản phẩm có ngày hết hạn.' };
  const stages = new Map(items.map(i => [i.id, currentStage(i)]));
  return sendOne(c, items, by, 'gửi tay', stages);
}

/** Lần chạy nhắc gần nhất (từ nhật ký thao tác). */
export async function lastRun(): Promise<{ at: number; by: string; summary: { sent: number; failed: number; noEmail: number; errors?: string[] } } | null> {
  const row = await (await db()).get<{ at: number; actor_name: string; detail: string }>("SELECT at, actor_name, detail FROM audit_log WHERE action='crm-nhac-gia-han' ORDER BY at DESC LIMIT 1");
  if (!row) return null;
  let summary = { sent: 0, failed: 0, noEmail: 0 };
  try { summary = { ...summary, ...JSON.parse(row.detail) }; } catch {}
  return { at: Number(row.at), by: row.actor_name, summary };
}
