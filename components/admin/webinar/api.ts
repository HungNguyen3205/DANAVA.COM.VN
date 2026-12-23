'use client';
/** Gọi API quản trị webinar: tự gắn CSRF cho thao tác ghi, ném lỗi bằng câu tiếng Việt máy chủ trả về. */
import { csrfToken } from '@/components/adminData';

export async function wapi<T = Record<string, unknown>>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    headers['x-csrf-token'] = await csrfToken();
    if (body !== undefined) headers['content-type'] = 'application/json';
  }
  const r = await fetch(`/api/admin/webinar${path}`, { method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof j.error === 'string' ? j.error : `Lỗi máy chủ (${r.status}).`);
  return j as T;
}

export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi, thử lại sau.');

/** Mốc ms ↔ giá trị ô datetime-local theo giờ Việt Nam (không phụ thuộc múi giờ máy) */
const VN = 7 * 3600_000;
export const toLocalInput = (ms: number) => (ms ? new Date(ms + VN).toISOString().slice(0, 16) : '');
export const fromLocalInput = (v: string) => (v ? Date.parse(`${v}:00Z`) - VN : 0);
export const money = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} đ`;
export const pct = (v: number | null) => (v === null ? '—' : `${Math.round(v * 100)}%`);
