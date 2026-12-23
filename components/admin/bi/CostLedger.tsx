'use client';
/**
 * Tab Chi phí marketing: sổ ghi từng khoản chi (ngày/tháng, kênh, chiến dịch, số tiền, ghi chú), lọc theo tháng,
 * tổng theo kênh / tháng / chiến dịch và tỷ lệ chi phí trên số thật (đăng ký, tham dự, dùng thử, hợp đồng).
 * Lưu qua /api/admin/bi/costs (mỗi thao tác lưu ngay). Tỷ lệ chỉ tính khi mẫu số là số thật khác 0, còn lại hiện "—".
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { csrfToken } from '@/components/adminData';
import {
  COST_CHANNELS, COST_CHANNEL_KEYS, COST_LIMITS, costRatios, costsByMonth, lastMonths, monthOfDate, monthlyCostTotals, safeRatio, sumActual, summarizeCosts,
  vnMonth, type CostChannel, type CostEntry, type CostInput
} from '@/lib/bi-costs';
import type { BiActuals } from '@/lib/bi';
import { Button, Card, DataTable, ErrorState, LoadingState, Modal, ask } from '../kit';
import { errText, fmtMoney, fmtNum, fmtPct, monthLabel } from './api';

type Camp = { id: string; slug: string; name: string };
type Ledger = { entries: CostEntry[]; campaigns: Camp[] };

async function call<T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); headers['content-type'] = 'application/json'; }
  const r = await fetch('/api/admin/bi/costs', { method, headers, cache: 'no-store', body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(typeof j.error === 'string' ? j.error : r.status === 403 ? 'Chỉ quản trị viên xem được mục Tăng trưởng.' : `Lỗi máy chủ (${r.status}).`), { status: r.status });
  return j as T;
}

const dateLabel = (d: string) => (d.length === 7 ? `${monthLabel(d)} (cả tháng)` : d.split('-').reverse().join('/'));
const WINDOW = 12;

export function CostLedgerTab({ actuals, onTotals }: { actuals: BiActuals; onTotals: (totals: Record<string, number>) => void }) {
  const [data, setData] = useState<Ledger | null>(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<string>('12m');
  const [editing, setEditing] = useState<CostEntry | 'new' | null>(null);
  const [msg, setMsg] = useState('');

  const apply = useCallback((entries: CostEntry[], campaigns?: Camp[]) => {
    setData(d => ({ entries, campaigns: campaigns || d?.campaigns || [] }));
    onTotals(monthlyCostTotals(entries));
  }, [onTotals]);
  const load = useCallback(() => {
    setError('');
    call<Ledger>('GET').then(d => apply(d.entries, d.campaigns), e => setError(errText(e)));
  }, [apply]);
  useEffect(load, [load]);

  const [now] = useState(() => Date.now());
  const window12 = useMemo(() => lastMonths(now, WINDOW), [now]);
  const ledgerMonths = useMemo(() => [...new Set((data?.entries || []).map(e => monthOfDate(e.date)))].sort(), [data]);
  const monthOptions = useMemo(() => [...new Set([...window12, ...ledgerMonths])].sort().reverse(), [window12, ledgerMonths]);

  if (error) return <ErrorState retry={load}>{error}</ErrorState>;
  if (!data) return <LoadingState />;

  const months = filter === '12m' ? window12 : filter === 'all' ? ledgerMonths : [filter];
  const set = new Set(months);
  const rows = data.entries.filter(e => set.has(monthOfDate(e.date)));
  const sum = summarizeCosts(data.entries, set);
  const campName = (id: string) => (id ? data.campaigns.find(c => c.id === id)?.name || `Chiến dịch đã xoá (${id})` : 'Không gắn chiến dịch');
  const rangeLabel = filter === '12m' ? '12 tháng gần nhất' : filter === 'all' ? 'tất cả các tháng có trong sổ' : monthLabel(filter);

  const counts = {
    leads: sumActual(actuals.months, 'leads', months),
    attendees: sumActual(actuals.months, 'attendees', months),
    trials: sumActual(actuals.months, 'trials', months),
    contracts: sumActual(actuals.months, 'contracts', months),
    revenue: sumActual(actuals.months, 'revenue', months)
  };
  const cost = sum.count ? sum.total : null;
  const r = costRatios(cost, counts);

  const remove = async (e: CostEntry) => {
    if (!await ask(`Xoá khoản chi ${fmtMoney(e.amount)} (${COST_CHANNELS[e.channel]}, ${dateLabel(e.date)})?`, { body: 'Xoá ngay, không hoàn tác.', confirmLabel: 'Xoá' })) return;
    try { const j = await call<{ entries: CostEntry[] }>('DELETE', { id: e.id, at: e.at }); apply(j.entries); setMsg('Đã xoá khoản chi.'); }
    catch (err) { setMsg(errText(err)); if ((err as { status?: number }).status === 409 || (err as { status?: number }).status === 404) load(); }
  };

  const ratioCards: { label: string; value: string; f: string }[] = [
    { label: 'Tổng chi phí', value: fmtMoney(cost), f: `${fmtNum(sum.count)} khoản chi · ${rangeLabel}` },
    { label: 'Chi phí mỗi đăng ký (CPL)', value: fmtMoney(r.cpl), f: `= chi phí ÷ ${fmtNum(counts.leads)} đăng ký` },
    { label: 'Chi phí mỗi người tham dự', value: fmtMoney(r.perAttendee), f: `= chi phí ÷ ${fmtNum(counts.attendees)} người có mặt (đã điểm danh)` },
    { label: 'Chi phí mỗi người dùng thử', value: fmtMoney(r.perTrial), f: `= chi phí ÷ ${fmtNum(counts.trials)} người dùng thử (CRM)` },
    { label: 'Chi phí mỗi hợp đồng (CPA)', value: fmtMoney(r.cpa), f: `= chi phí ÷ ${fmtNum(counts.contracts)} hợp đồng đã ký` },
    { label: 'ROAS (giá trị HĐ ÷ chi phí)', value: r.roas === null ? '—' : `${fmtNum(r.roas, 2)} lần`, f: `= ${fmtMoney(counts.revenue)} ÷ chi phí` }
  ];

  const byMonth = costsByMonth(rows);
  const campRows = Object.entries(sum.byCampaign).map(([id, amount]) => {
    const slug = data.campaigns.find(c => c.id === id)?.slug;
    const leads = slug ? actuals.campaigns.find(c => c.slug === slug)?.leads ?? 0 : null;
    return { id, amount, leads };
  }).sort((a, b) => b.amount - a.amount);

  return (
    <div className="bi-stack">
      <p className="bi-note" role="note">Sổ ghi <b>chi phí thật đã chi</b> cho marketing. Tháng có khoản chi trong sổ thì cột “Chi phí QC” ở Kế hoạch kinh doanh dùng tổng sổ (nhãn “sổ chi phí”); tháng chưa có thì dùng ô nhập tay. Tỷ lệ chỉ tính khi có số thật cùng kỳ, thiếu số hiện “—”.</p>

      <Card title="Tổng hợp" description={`Kỳ: ${rangeLabel}.`}
        actions={
          <label className="ldp-field bi-inline"><span>Kỳ</span>
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              <option value="12m">12 tháng gần nhất</option>
              <option value="all">Tất cả</option>
              {monthOptions.map(m => <option key={m} value={m}>{monthLabel(m)}</option>)}
            </select>
          </label>
        }>
        <ul className="bi-results" aria-live="polite">
          {ratioCards.map(c => (
            <li key={c.label} className="bi-result"><span className="bi-result__label">{c.label}</span><b className="bi-result__value">{c.value}</b><small className="bi-result__f">{c.f}</small></li>
          ))}
        </ul>
        {filter === 'all' && ledgerMonths.some(m => !window12.includes(m)) && <p className="bi-muted">Số thật chỉ đếm trong {WINDOW} tháng gần nhất nên tỷ lệ của kỳ có tháng cũ hơn hiện “—”.</p>}

        <h4 className="bi-h4">Theo kênh</h4>
        <div className="ax-table-wrap">
          <table className="ax-table bi-table">
            <caption className="ax-sr">Chi phí theo kênh, {rangeLabel}</caption>
            <thead><tr><th scope="col">Kênh</th><th scope="col" className="num">Chi phí</th><th scope="col" className="num">Tỷ trọng</th></tr></thead>
            <tbody>
              {COST_CHANNEL_KEYS.map(k => (
                <tr key={k}><th scope="row">{COST_CHANNELS[k]}</th><td className="num">{fmtMoney(sum.byChannel[k])}</td><td className="num">{fmtPct(safeRatio(sum.byChannel[k], sum.total))}</td></tr>
              ))}
              <tr><th scope="row">Tổng</th><td className="num"><b>{fmtMoney(sum.total)}</b></td><td className="num">{sum.total ? '100%' : '—'}</td></tr>
            </tbody>
          </table>
        </div>

        {months.length > 1 && <>
          <h4 className="bi-h4">Theo tháng</h4>
          {!byMonth.length ? <p className="bi-muted">Kỳ này chưa có khoản chi nào.</p> : (
            <div className="ax-table-wrap">
              <table className="ax-table bi-table bi-pva">
                <caption className="ax-sr">Chi phí theo tháng và tỷ lệ trên số thật</caption>
                <thead><tr>
                  <th scope="col">Tháng</th>{COST_CHANNEL_KEYS.map(k => <th key={k} scope="col" className="num">{COST_CHANNELS[k]}</th>)}<th scope="col" className="num">Tổng</th>
                  <th scope="col" className="num">Đăng ký</th><th scope="col" className="num">CPL</th><th scope="col" className="num">Hợp đồng</th><th scope="col" className="num">CPA</th>
                </tr></thead>
                <tbody>
                  {byMonth.map(m => {
                    const a = actuals.months.find(x => x.month === m.month);
                    const leads = a ? a.leads : null, contracts = a ? a.contracts : null;
                    return (
                      <tr key={m.month}>
                        <th scope="row">{monthLabel(m.month)}</th>
                        {COST_CHANNEL_KEYS.map(k => <td key={k} className="num">{m.byChannel[k] ? fmtMoney(m.byChannel[k]) : '—'}</td>)}
                        <td className="num"><b>{fmtMoney(m.total)}</b></td>
                        <td className="num">{fmtNum(leads)}</td><td className="num">{fmtMoney(safeRatio(m.total, leads))}</td>
                        <td className="num">{fmtNum(contracts)}</td><td className="num">{fmtMoney(safeRatio(m.total, contracts))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>}

        <h4 className="bi-h4">Theo chiến dịch</h4>
        {!campRows.length ? <p className="bi-muted">Kỳ này chưa có khoản chi nào.</p> : <>
          <div className="ax-table-wrap">
            <table className="ax-table bi-table">
              <caption className="ax-sr">Chi phí theo chiến dịch, {rangeLabel}</caption>
              <thead><tr><th scope="col">Chiến dịch</th><th scope="col" className="num">Chi phí</th>{filter === '12m' && <><th scope="col" className="num">Đăng ký (12 tháng)</th><th scope="col" className="num">CPL</th></>}</tr></thead>
              <tbody>
                {campRows.map(c => (
                  <tr key={c.id || '-'}>
                    <th scope="row">{campName(c.id)}</th><td className="num">{fmtMoney(c.amount)}</td>
                    {filter === '12m' && <><td className="num">{fmtNum(c.leads)}</td><td className="num">{fmtMoney(safeRatio(c.amount, c.leads))}</td></>}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="bi-muted">{filter === '12m' ? 'Đăng ký theo chiến dịch = form trên trang chiến dịch (utm campaign), 12 tháng gần nhất.' : 'CPL theo chiến dịch chỉ tính ở kỳ “12 tháng gần nhất” (số đăng ký theo chiến dịch chỉ đếm cho cả 12 tháng).'}</p>
        </>}
      </Card>

      <Card title="Các khoản chi" description={`${rangeLabel} · mỗi thao tác lưu ngay.`}
        actions={<Button size="sm" variant="primary" onClick={() => { setMsg(''); setEditing('new'); }}><Plus size={14} aria-hidden="true" /> Thêm khoản chi</Button>}>
        {msg && <p className="bi-muted" role="status">{msg}</p>}
        <DataTable caption={`Các khoản chi marketing, ${rangeLabel}`} rows={rows} rowKey={e => e.id}
          empty={<p className="bi-muted">Kỳ này chưa có khoản chi nào. Bấm “Thêm khoản chi”.</p>}
          actions={e => [
            { label: 'Sửa', icon: <Pencil size={14} />, onSelect: () => { setMsg(''); setEditing(e); } },
            { label: 'Xoá', icon: <Trash2 size={14} />, danger: true, onSelect: () => { void remove(e); } }
          ]}
          columns={[
            { key: 'date', header: 'Ngày', primary: true, cell: e => dateLabel(e.date) },
            { key: 'channel', header: 'Kênh', cell: e => COST_CHANNELS[e.channel] },
            { key: 'camp', header: 'Chiến dịch', hideOnMobile: true, cell: e => (e.campaignId ? campName(e.campaignId) : <span className="bi-muted">—</span>) },
            { key: 'amount', header: 'Số tiền', align: 'right', cell: e => <b>{fmtMoney(e.amount)}</b> },
            { key: 'note', header: 'Ghi chú', hideOnMobile: true, cell: e => e.note || <span className="bi-muted">—</span> },
            { key: 'by', header: 'Người nhập', hideOnMobile: true, cell: e => <small className="bi-muted">{e.by}{e.at ? ` · ${new Date(e.at).toLocaleDateString('vi-VN')}` : ''}</small> }
          ]} />
      </Card>

      {editing && <CostForm key={editing === 'new' ? 'new' : editing.id} entry={editing === 'new' ? null : editing} campaigns={data.campaigns}
        onClose={() => setEditing(null)}
        onSaved={(entries, text) => { apply(entries); setEditing(null); setMsg(text); }}
        onConflict={load} />}
    </div>
  );
}

/* ------------------------------------------------------------ Hộp thoại thêm / sửa */
function CostForm({ entry, campaigns, onClose, onSaved, onConflict }: {
  entry: CostEntry | null; campaigns: Camp[]; onClose: () => void; onSaved: (entries: CostEntry[], msg: string) => void; onConflict: () => void;
}) {
  const today = new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
  const [monthOnly, setMonthOnly] = useState(entry ? entry.date.length === 7 : false);
  const [date, setDate] = useState(entry ? entry.date : today);
  const [channel, setChannel] = useState<CostChannel>(entry?.channel || 'facebook');
  const [campaignId, setCampaignId] = useState(entry?.campaignId || '');
  const [amount, setAmount] = useState(entry ? String(entry.amount) : '');
  const [note, setNote] = useState(entry?.note || '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const amt = /^\d{1,13}$/.test(amount) ? Number(amount) : null;

  const toggleMonth = (on: boolean) => {
    setMonthOnly(on);
    setDate(d => (on ? d.slice(0, 7) : d.length === 7 ? (d === vnMonth(Date.now()) ? today : `${d}-01`) : d));
  };

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    if (amt === null) { setErr('Nhập số tiền là số nguyên đồng (không dấu chấm, không âm).'); return; }
    const body: CostInput = { date, channel, campaignId, amount: amt, note };
    setBusy(true); setErr('');
    try {
      const j = entry
        ? await call<{ entries: CostEntry[] }>('PUT', { id: entry.id, at: entry.at, entry: body })
        : await call<{ entries: CostEntry[] }>('POST', { entry: body });
      onSaved(j.entries, entry ? 'Đã lưu khoản chi.' : 'Đã thêm khoản chi.');
    } catch (e) {
      setErr(errText(e));
      const st = (e as { status?: number }).status;
      if (st === 409 || st === 404) onConflict();
    } finally { setBusy(false); }
  }

  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title={entry ? 'Sửa khoản chi' : 'Thêm khoản chi'}
      description="Chi phí thật đã chi cho marketing. Số tiền tính bằng đồng."
      footer={<>
        <Button variant="ghost" onClick={onClose}>Huỷ</Button>
        <Button variant="primary" type="submit" form="bi-cost-form" loading={busy}>{entry ? 'Lưu' : 'Thêm'}</Button>
      </>}>
      <form id="bi-cost-form" className="bi-manual__grid" onSubmit={submit} noValidate>
        <label className="ldp-field"><span>{monthOnly ? 'Tháng' : 'Ngày chi'}</span>
          {monthOnly
            ? <input type="month" required value={date} onChange={e => setDate(e.target.value)} />
            : <input type="date" required value={date} onChange={e => setDate(e.target.value)} />}
          <small><label><input type="checkbox" checked={monthOnly} onChange={e => toggleMonth(e.target.checked)} /> Chỉ biết tháng</label></small>
        </label>
        <label className="ldp-field"><span>Kênh</span>
          <select value={channel} onChange={e => setChannel(e.target.value as CostChannel)}>
            {COST_CHANNEL_KEYS.map(k => <option key={k} value={k}>{COST_CHANNELS[k]}</option>)}
          </select>
        </label>
        <label className="ldp-field"><span>Chiến dịch (không bắt buộc)</span>
          <select value={campaignId} onChange={e => setCampaignId(e.target.value)}>
            <option value="">Không gắn chiến dịch</option>
            {entry?.campaignId && !campaigns.some(c => c.id === entry.campaignId) && <option value={entry.campaignId} disabled>Chiến dịch đã xoá</option>}
            {campaigns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label className="ldp-field"><span>Số tiền (đ)</span>
          <input type="number" required min={0} step={1000} inputMode="numeric" value={amount} onChange={e => setAmount(e.target.value.trim())} />
          <small>{amt === null ? 'Số nguyên, không âm' : fmtMoney(amt)}</small>
        </label>
        <label className="ldp-field ldp-field--wide"><span>Ghi chú (kênh cụ thể, nội dung…)</span>
          <input value={note} maxLength={COST_LIMITS.note} onChange={e => setNote(e.target.value)} placeholder="vd. Bài quảng cáo webinar tháng 12" />
        </label>
        {err && <p className="bi-error ldp-field--wide" role="alert">{err}</p>}
      </form>
    </Modal>
  );
}
