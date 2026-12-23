'use client';
/** Gọi API quản trị chiến dịch (components/site/campaign/contract.ts): tự gắn CSRF cho thao tác ghi, ném lỗi tiếng Việt máy chủ trả về. */
import { csrfToken } from '@/components/adminData';
import { CAMPAIGN_API } from '@/components/site/campaign/contract';
import type { CampaignCtx } from '@/components/site/campaign/contract';
import type { Campaign } from '@/lib/campaign';
import type { CampaignListItem, Revision } from '@/lib/campaign-db';
import type { PublicSession } from '@/lib/webinar-view';

/** Lỗi API kèm mã HTTP và thân phản hồi (409 có `campaign` mới nhất). */
export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly data: Record<string, unknown>) { super(message); }
}

export async function capi<T = Record<string, unknown>>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') {
    headers['x-csrf-token'] = await csrfToken();
    if (body !== undefined) headers['content-type'] = 'application/json';
  }
  const r = await fetch(`${CAMPAIGN_API}${path}`, { method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new ApiError(typeof j.error === 'string' ? j.error : `Lỗi máy chủ (${r.status}).`, r.status, j);
  return j as T;
}

export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Có lỗi, thử lại sau.');

export type CampaignTemplate = { id: string; name: string; desc: string; category?: string };
export type WebinarOption = { id: string; slug: string; title: string; status: string };
export type CampaignListResponse = { campaigns: CampaignListItem[]; templates: CampaignTemplate[]; webinars: WebinarOption[] };
export type CampaignDetail = { campaign: Campaign; sessions: PublicSession[]; webinar: CampaignCtx['webinar'] };

const enc = encodeURIComponent;
export const campaignApi = {
  list: () => capi<CampaignListResponse>('/'),
  create: (x: { name: string; slug?: string; category: string; template: string }) => capi<{ campaign: Campaign }>('/', 'POST', { action: 'create', ...x }),
  duplicate: (id: string) => capi<{ campaign: Campaign }>('/', 'POST', { action: 'duplicate', id }),
  get: (id: string) => capi<CampaignDetail>(`/${enc(id)}/`),
  saveDraft: (id: string, doc: Campaign['draft'], base: number) => capi<{ campaign: Campaign }>(`/${enc(id)}/`, 'PUT', { doc, base }),
  patch: (id: string, p: Partial<{ name: string; slug: string; category: string; owner: string; startsAt: number | null; endsAt: number | null }>) => capi<{ campaign: Campaign }>(`/${enc(id)}/`, 'PATCH', p),
  remove: (id: string) => capi<{ ok: boolean }>(`/${enc(id)}/`, 'DELETE'),
  action: (id: string, body: { action: 'publish'; at?: number; note?: string } | { action: 'pause' | 'resume' | 'archive' | 'unarchive' } | { action: 'rollback'; revisionId: string; publish: boolean }) =>
    capi<{ campaign: Campaign }>(`/${enc(id)}/actions/`, 'POST', body),
  revisions: (id: string) => capi<{ revisions: Revision[] }>(`/${enc(id)}/revisions/`)
};

/** Mốc ms ↔ ô datetime-local theo giờ Việt Nam (không phụ thuộc múi giờ máy) */
const VN = 7 * 3600_000;
export const toLocalInput = (ms: number | null | undefined) => (ms ? new Date(ms + VN).toISOString().slice(0, 16) : '');
export const fromLocalInput = (v: string) => (v ? Date.parse(`${v}:00Z`) - VN : 0);
export const fmtTime = (ms: number | null | undefined) => (ms ? new Date(ms).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
