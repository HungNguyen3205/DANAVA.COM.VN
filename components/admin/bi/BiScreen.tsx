'use client';
/**
 * Tăng trưởng: Phễu chuyển đổi · Mô phỏng KPI · Kế hoạch kinh doanh · Chi phí marketing. Mặc định chỉ quản trị (API kiểm tra users.manage, cùng quyền với mục trong menu).
 * Ba tab đầu dùng chung một bản kế hoạch đang sửa; nút Lưu gửi cả bản lên /api/admin/bi.
 * Tab Chi phí marketing lưu từng khoản ngay qua /api/admin/bi/costs (không qua nút Lưu kế hoạch).
 * Số thực tế lấy thật từ database; ô nhập tay luôn gắn nhãn "nhập tay". Không có số minh hoạ.
 */
import '@/app/admin/bi.css';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { actualCells, funnelRows, monthKey, simulate, withLedgerSpend, type BiPlans, type Tier, type TierKey } from '@/lib/bi';
import { Button, Card, DataTable, ErrorState, LoadingState } from '../kit';
import { errText, fmtNum, loadBi, monthLabel, saveBi, type BiData } from './api';
import { FunnelChart } from './shared';
import { SimulatorTab } from './Simulator';
import { PlannerTab } from './Planner';
import { CostLedgerTab } from './CostLedger';

/** Tab do AdminShell vẽ (mục 'tang-truong' trong components/adminNav.ts): phieu · kpi · ke-hoach · chi-phi. BiScreen không tự vẽ thanh tab. */
const TAB_IDS = ['phieu', 'kpi', 'ke-hoach', 'chi-phi'] as const;
const pickTab = (t?: string) => (TAB_IDS as readonly string[]).includes(t || '') ? t! : 'phieu';
const TITLES: Record<string, [string, string]> = {
  phieu: ['Phễu chuyển đổi', 'Sáu tầng từ lượt xem trang tới gia hạn: kế hoạch theo Mô phỏng KPI, thực tế đếm từ dữ liệu hệ thống.'],
  kpi: ['Mô phỏng KPI', 'Đổi giả định, xem ngay số lead, tham dự, dùng thử, hợp đồng và chi phí. Đây là giả định lập kế hoạch.'],
  'ke-hoach': ['Kế hoạch kinh doanh', 'Kịch bản Thận trọng / Cơ sở / Tăng tốc, phễu kế hoạch và bảng kế hoạch – thực tế theo tháng.'],
  'chi-phi': ['Chi phí marketing', 'Sổ ghi từng khoản chi theo kênh và chiến dịch, tổng theo tháng và chi phí trên mỗi đăng ký / hợp đồng thật.']
};

export type PlanEditor = { plans: BiPlans; update: (fn: (p: BiPlans) => BiPlans) => void };

export default function BiScreen({ tab }: { tab?: string }) {
  const cur = pickTab(tab);
  const [data, setData] = useState<BiData | null>(null);
  const [plans, setPlans] = useState<BiPlans | null>(null);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setError('');
    loadBi().then(d => { setData(d); setPlans(d.plans); setDirty(false); }, e => setError(errText(e)));
  }, []);
  useEffect(load, [load]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  /** Sổ chi phí đổi → cập nhật chi phí QC thực tế theo tháng (không tải lại, giữ kế hoạch đang sửa) */
  const onCostTotals = useCallback((totals: Record<string, number>) => {
    setData(d => (d ? { ...d, actuals: { ...d.actuals, months: withLedgerSpend(d.actuals.months, totals) } } : d));
  }, []);
  const update = useCallback((fn: (p: BiPlans) => BiPlans) => { setPlans(p => (p ? fn(p) : p)); setDirty(true); setMsg(''); }, []);

  async function save() {
    if (!plans) return;
    setSaving(true); setMsg('');
    try {
      const r = await saveBi(plans);
      setPlans(r.plans); setData(d => (d ? { ...d, plans: r.plans } : d)); setDirty(false); setMsg('Đã lưu kế hoạch.');
    } catch (e) { setMsg(errText(e)); } finally { setSaving(false); }
  }

  if (error) return <ErrorState retry={load}>{error}</ErrorState>;
  if (!data || !plans) return <LoadingState />;
  const ed: PlanEditor = { plans, update };

  return (
    <div className="bi">
      <div className="bi-top">
        <div className="bi-head"><h2>{TITLES[cur][0]}</h2><p>{TITLES[cur][1]}</p></div>
        <div className="bi-save" aria-live="polite">
          {msg && <span className="bi-muted" role="status">{msg}</span>}
          {cur !== 'chi-phi' && !msg && plans.updatedAt > 0 && !dirty && <span className="bi-muted">Lưu lần cuối {new Date(plans.updatedAt).toLocaleString('vi-VN')}{plans.updatedBy ? ` · ${plans.updatedBy}` : ''}</span>}
          {dirty && <span className="bi-muted">Có thay đổi chưa lưu</span>}
          {(cur !== 'chi-phi' || dirty) && <Button variant="primary" onClick={save} loading={saving} disabled={!dirty}><Save size={15} aria-hidden="true" /> Lưu kế hoạch</Button>}
        </div>
      </div>
      {cur === 'phieu' && <FunnelTab ed={ed} data={data} />}
      {cur === 'kpi' && <SimulatorTab ed={ed} />}
      {cur === 'ke-hoach' && <PlannerTab ed={ed} actuals={data.actuals} />}
      {cur === 'chi-phi' && <CostLedgerTab actuals={data.actuals} onTotals={onCostTotals} />}
    </div>
  );
}

/* ------------------------------------------------------------ Tab Phễu chuyển đổi */
function FunnelTab({ ed, data }: { ed: PlanEditor; data: BiData }) {
  const { plans, update } = ed;
  const months = useMemo(() => [...new Set([...data.actuals.months.map(m => m.month), ...plans.months.map(m => m.month)])].sort(), [data.actuals.months, plans.months]);
  const [month, setMonth] = useState(() => { const now = monthKey(Date.now()); return months.includes(now) ? now : months[months.length - 1] || now; });
  const mp = plans.months.find(m => m.month === month);
  const scenario = plans.scenarios.find(s => s.id === (mp?.scenarioId || plans.activeScenario)) || plans.scenarios[0];
  const sim = simulate(scenario.inputs, plans.formulas).values;
  const rows = funnelRows(plans.tiers, sim, actualCells(data.actuals.months.find(m => m.month === month), mp?.manual));
  const setTier = (k: TierKey, patch: Partial<Tier>) => update(p => ({ ...p, tiers: p.tiers.map(t => (t.key === k ? { ...t, ...patch } : t)) }));

  return (
    <div className="bi-stack">
      <Card title="Phễu chuyển đổi 6 tầng" description={`Kế hoạch theo kịch bản “${scenario.name}” (mỗi tháng); thực tế đếm từ dữ liệu hệ thống. Sửa được tên tầng và kế hoạch của tầng không lấy từ mô phỏng.`}
        actions={
          <label className="ldp-field bi-inline"><span>Tháng</span>
            <select value={month} onChange={e => setMonth(e.target.value)}>{months.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}</select>
          </label>
        }>
        <FunnelChart rows={rows} caption={`Phễu chuyển đổi ${monthLabel(month)}: kế hoạch và thực tế`} editable={{ onLabel: (k, v) => setTier(k, { label: v }), onPlan: (k, v) => setTier(k, { plan: v }) }} />
      </Card>
      <Card title="Theo chiến dịch" description="Đăng ký ghi nhận từ form trên trang chiến dịch (utm campaign). Lượt xem lấy từ thống kê truy cập trang /campaign/…">
        <DataTable caption="Số liệu thật theo chiến dịch (12 tháng gần nhất)" rows={data.actuals.campaigns} rowKey={r => r.slug}
          empty={<p className="bi-muted">Chưa có đăng ký nào gắn với chiến dịch.</p>}
          columns={[
            { key: 'name', header: 'Chiến dịch', primary: true, cell: r => <><b>{r.name}</b><br /><small className="bi-muted">{r.slug}</small></> },
            { key: 'views', header: 'Lượt xem', align: 'right', cell: r => (r.views === null ? 'chưa có dữ liệu' : fmtNum(r.views)) },
            { key: 'leads', header: 'Đăng ký', align: 'right', cell: r => fmtNum(r.leads) },
            { key: 'att', header: 'Tham dự', align: 'right', cell: r => (r.attendees === null ? 'chưa điểm danh' : fmtNum(r.attendees)) }
          ]} />
      </Card>
      {data.actuals.notes.length > 0 && (
        <Card title="Nguồn số thực tế">
          <ul className="bi-notes">{data.actuals.notes.map(n => <li key={n}>{n}</li>)}</ul>
        </Card>
      )}
    </div>
  );
}
