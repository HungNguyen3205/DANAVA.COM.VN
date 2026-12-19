/**
 * Lưu CRM khách hàng (bảng crm_customers, migration 11 trong lib/database.ts). Chỉ API admin gọi tới.
 * Mỗi khách hàng một dòng, nội dung là JSON (CrmInput) để thêm trường sau này không cần đổi bảng.
 * Sửa có kiểm tra phiên bản (updated_at): hai người cùng sửa một khách thì người lưu sau được báo tải lại, không ghi đè mất dữ liệu.
 */
import { randomUUID } from 'node:crypto';
import { db } from './database.ts';
import { CRM_LIMITS, CRM_MAX, WEBSITE_AUTHOR, cleanCustomer, emptyCustomer, leadNote, newSubId, phoneKey, type CrmCustomer, type CrmInput } from './crm.ts';

export const CRM_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS crm_customers (id VARCHAR(40) PRIMARY KEY, json MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL, updated_by VARCHAR(150) NULL) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci',
  sqlite: 'CREATE TABLE IF NOT EXISTS crm_customers (id TEXT PRIMARY KEY, json TEXT NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, updated_by TEXT)'
};
let ready = false;
async function sql() {
  const s = await db();
  if (!ready) { await s.run(s.kind === 'mysql' ? CRM_TABLE.mysql : CRM_TABLE.sqlite); ready = true; }
  return s;
}

type Row = { id: string; json: string; created_at: number; updated_at: number; updated_by: string | null };
function toCustomer(r: Row): CrmCustomer {
  let data: CrmInput;
  try {
    const clean = cleanCustomer(JSON.parse(r.json));
    data = typeof clean === 'string' ? { ...emptyCustomer(), ...(JSON.parse(r.json) as Partial<CrmInput>) } : clean;
  } catch { data = { ...emptyCustomer(), name: '(dữ liệu lỗi)' }; }
  return { ...data, id: r.id, createdAt: Number(r.created_at), updatedAt: Number(r.updated_at), updatedBy: r.updated_by || '' };
}
const COLS = 'id, json, created_at, updated_at, updated_by';

export async function listCustomers(): Promise<CrmCustomer[]> {
  const rows = await (await sql()).all<Row>(`SELECT ${COLS} FROM crm_customers ORDER BY updated_at DESC LIMIT ${CRM_MAX}`);
  return rows.map(toCustomer);
}

export async function getCustomer(id: string): Promise<CrmCustomer | null> {
  const row = await (await sql()).get<Row>(`SELECT ${COLS} FROM crm_customers WHERE id=?`, [id]);
  return row ? toCustomer(row) : null;
}

/** Thêm khách. null = sổ đã đầy. */
export async function addCustomer(x: CrmInput, by: string): Promise<CrmCustomer | null> {
  const s = await sql();
  return s.tx(async t => {
    const n = Number((await t.get<{ n: number }>('SELECT COUNT(*) AS n FROM crm_customers'))?.n || 0);
    if (n >= CRM_MAX) return null;
    const id = 'crm_' + randomUUID().replace(/-/g, '').slice(0, 16);
    const now = Date.now();
    await t.run(`INSERT INTO crm_customers(${COLS}) VALUES(?, ?, ?, ?, ?)`, [id, JSON.stringify(x), now, now, by]);
    return { ...x, id, createdAt: now, updatedAt: now, updatedBy: by };
  });
}

/**
 * Sửa khách. `base` = updatedAt lúc trình duyệt tải về; khác bản đang lưu → 'conflict'.
 * Trả về null nếu không còn khách này.
 */
export async function updateCustomer(id: string, x: CrmInput, by: string, base: number): Promise<CrmCustomer | 'conflict' | null> {
  const s = await sql();
  return s.tx(async t => {
    const row = await t.get<Row>(`SELECT ${COLS} FROM crm_customers WHERE id=?`, [id]);
    if (!row) return null;
    if (Number(row.updated_at) !== base) return 'conflict' as const;
    const now = Math.max(Date.now(), Number(row.updated_at) + 1);
    await t.run('UPDATE crm_customers SET json=?, updated_at=?, updated_by=? WHERE id=?', [JSON.stringify(x), now, by, id]);
    return { ...x, id, createdAt: Number(row.created_at), updatedAt: now, updatedBy: by };
  });
}

export async function deleteCustomer(id: string): Promise<boolean> {
  const s = await sql();
  if (!(await s.get('SELECT id FROM crm_customers WHERE id=?', [id]))) return false;
  await s.run('DELETE FROM crm_customers WHERE id=?', [id]);
  return true;
}

/**
 * Khách gửi biểu mẫu trên website → tự vào CRM (gọi từ /api/lead sau khi đã lưu yêu cầu tư vấn).
 *  - Đã có khách cùng số điện thoại hoặc email → thêm lần gửi này vào nhật ký chăm sóc, điền email/SĐT còn thiếu.
 *  - Chưa có → tạo khách mới (nguồn Website), nội dung khách gửi là dòng đầu tiên của nhật ký.
 * Không bao giờ ném lỗi: CRM hỏng không được làm mất yêu cầu của khách.
 */
export async function upsertFromLead(lead: { name: string; phone: string; email?: string; service?: string; businessType?: string; source?: string; message: string; leadId?: string }): Promise<{ id: string; created: boolean } | null> {
  try {
    const phone = phoneKey(lead.phone);
    const email = (lead.email || '').trim().toLowerCase();
    const note = { id: newSubId('nt'), at: Date.now(), by: WEBSITE_AUTHOR, text: leadNote(lead) };
    for (let attempt = 0; attempt < 3; attempt++) {
      const all = await listCustomers();
      const hit = all.find(c => (phone.length >= 9 && phoneKey(c.phone) === phone) || (email && c.email === email));
      if (!hit) {
        const draft = cleanCustomer({ ...emptyCustomer(), kind: 'person', name: lead.name, phone: lead.phone, email, source: 'Website', interest: lead.service || '' });
        // SĐT / email lạ định dạng (đã được /api/lead chấp nhận) → vẫn tạo khách, chỉ giữ tên + nhật ký
        const x = typeof draft === 'string' ? { ...emptyCustomer(), kind: 'person' as const, name: lead.name.trim().slice(0, 160), phone: lead.phone.trim().slice(0, 40), source: 'Website' } : draft;
        const added = await addCustomer({ ...x, notes: [note] }, WEBSITE_AUTHOR);
        return added ? { id: added.id, created: true } : null;
      }
      const { id, createdAt: _c, updatedAt, updatedBy: _b, ...data } = hit;
      const next: CrmInput = { ...data, phone: data.phone || lead.phone.trim().slice(0, 40), email: data.email || email, notes: [note, ...data.notes].slice(0, CRM_LIMITS.notes) };
      const r = await updateCustomer(id, next, WEBSITE_AUTHOR, updatedAt);
      if (r && r !== 'conflict') return { id, created: false };
      if (!r) continue; // vừa bị xoá → thử tạo mới
    }
    return null;
  } catch (e) {
    console.error('[crm] lead → crm failed', (e as Error)?.name);
    return null;
  }
}
