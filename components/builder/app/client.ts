'use client';
/** Gọi API của Web Builder từ trình duyệt: gắn mã CSRF của phiên, phân biệt mất mạng / hết phiên / lỗi máy chủ. */

let csrf = '';
export const setCsrf = (v: string) => { csrf = v; };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** status 0 = không kết nối được máy chủ */
export async function api<T = Record<string, unknown>>(url: string, init: { method?: string; body?: unknown; raw?: BodyInit; headers?: Record<string, string> } = {}): Promise<T> {
  const method = init.method || 'GET';
  const headers: Record<string, string> = { ...(init.headers || {}) };
  if (method !== 'GET') headers['x-csrf-token'] = csrf;
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  let r: Response;
  try {
    r = await fetch(url, { method, headers, cache: 'no-store', body: init.raw ?? (init.body !== undefined ? JSON.stringify(init.body) : undefined) });
  } catch {
    throw new ApiError(0, 'Mất kết nối tới máy chủ. Kiểm tra mạng rồi thử lại.');
  }
  const v = await r.json().catch(() => ({}));
  if (!r.ok) {
    if (r.status === 401) window.dispatchEvent(new Event('bw-session-expired'));
    throw new ApiError(r.status, v.error || (r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : r.status === 404 ? 'Không tìm thấy dữ liệu.' : 'Máy chủ chưa xử lý được yêu cầu.'));
  }
  return v as T;
}

export const fmtTime = (t: number | null | undefined) => {
  if (!t) return '';
  const d = Date.now() - t;
  if (d < 60_000) return 'vừa xong';
  if (d < 3600_000) return `${Math.floor(d / 60_000)} phút trước`;
  if (d < 86400_000) return `${Math.floor(d / 3600_000)} giờ trước`;
  if (d < 7 * 86400_000) return `${Math.floor(d / 86400_000)} ngày trước`;
  return new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
export const fmtDate = (t: number) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
export const fmtBytes = (n: number) => (n <= 0 ? "0 KB" : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`);
export const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
