/**
 * Đọc / ghi Sổ chi phí marketing (máy chủ). Mỗi tháng một dòng campaign_settings `bi.costs.YYYY-MM` (lib/bi-costs.ts).
 * Không có bảng riêng, không migration.
 */
import { setCampaignSetting, sql } from '@/lib/campaign-db';
import { COST_KEY_PREFIX, costKey, parseCostMonth, type CostEntry } from '@/lib/bi-costs';

const KEY_RE = /^bi\.costs\.(20\d\d-(?:0[1-9]|1[0-2]))$/;

/** Toàn bộ khoản chi (mọi tháng), mới nhất trước */
export async function loadAllCosts(): Promise<CostEntry[]> {
  try {
    const rows = await (await sql()).all<{ name: string; value: string }>('SELECT name, value FROM campaign_settings WHERE name LIKE ? LIMIT 400', [`${COST_KEY_PREFIX}%`]);
    const out: CostEntry[] = [];
    for (const r of rows) {
      const m = KEY_RE.exec(r.name);
      if (m) out.push(...parseCostMonth(r.value, m[1]));
    }
    return out.sort((a, b) => b.date.localeCompare(a.date) || b.at - a.at || a.id.localeCompare(b.id));
  } catch { return []; }
}

export async function loadCostMonth(month: string): Promise<CostEntry[]> {
  try {
    const r = await (await sql()).get<{ value: string }>('SELECT value FROM campaign_settings WHERE name=?', [costKey(month)]);
    return parseCostMonth(r?.value || '', month);
  } catch { return []; }
}

export const saveCostMonth = (month: string, json: string, by: string) => setCampaignSetting(costKey(month), json, by);
