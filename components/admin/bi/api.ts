'use client';
/** Gọi /api/admin/bi: tự gắn CSRF khi ghi, ném lỗi bằng câu tiếng Việt máy chủ trả về. */
import { csrfToken } from '@/components/adminData';
import type { BiActuals, BiPlans } from '@/lib/bi';

export type BiData = { plans: BiPlans; actuals: BiActuals };

async function call<T>(method: 'GET' | 'PUT', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); headers['content-type'] = 'application/json'; }
  const r = await fetch('/api/admin/bi', { method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof j.error === 'string' ? j.error : r.status === 403 ? 'Chỉ quản trị viên xem được mục Tăng trưởng.' : `Lỗi máy chủ (${r.status}).`);
  return j as T;
}
export const loadBi = () => call<BiData>('GET');
export const saveBi = (plans: BiPlans) => call<{ plans: BiPlans }>('PUT', { plans, base: plans.updatedAt });
export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi, thử lại sau.');

/* ------------------------------------------------------------ Định dạng số kiểu Việt Nam */
export const fmtNum = (n: number | null, digits = 0) => (n === null ? '—' : n.toLocaleString('vi-VN', { maximumFractionDigits: digits }));
export const fmtMoney = (n: number | null) => (n === null ? '—' : `${Math.round(n).toLocaleString('vi-VN')} đ`);
export const fmtPct = (ratio: number | null, digits = 1) => (ratio === null ? '—' : `${(ratio * 100).toLocaleString('vi-VN', { maximumFractionDigits: digits })}%`);
export function fmtUnit(n: number | null, unit: string) {
  if (unit === 'đ') return fmtMoney(n);
  if (unit === '%') return n === null ? '—' : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })}%`;
  if (unit === 'lần') return n === null ? '—' : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 2 })} lần`;
  return n === null ? '—' : `${n.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} ${unit}`;
}
export const monthLabel = (m: string) => { const [y, mm] = m.split('-'); return `Tháng ${Number(mm)}/${y}`; };
