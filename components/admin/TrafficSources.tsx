'use client';
/**
 * Admin → Báo cáo → Nguồn truy cập: khách được giới thiệu tới từ đâu, vào trang nào đầu tiên, ở lại bao lâu.
 * Dữ liệu: /api/admin/analytics/sources (gom theo phiên). CSS: app/admin/admin-profile.css (tiền tố tsr-).
 * Kèm công cụ "Tạo link giới thiệu" (?utm_source=<mã>) để đo riêng từng kênh / người giới thiệu.
 */
import { useEffect, useMemo, useState } from 'react';
import { Check, ChevronDown, Copy, Link2 } from 'lucide-react';

type Page = { path: string; sessions?: number; views?: number; avgSeconds: number };
type Source = { source: string; direct: boolean; sessions: number; visitors: number; avgSeconds: number; pagesPerSession: number; bounceRate: number; landing: Page[]; pages: Page[] };
type Report = { days: number; total: number; referred: number; avgSeconds: number; sources: Source[] };

/** 75 → "1 phút 15 giây" */
const dur = (s: number) => (s < 60 ? `${s} giây` : `${Math.floor(s / 60)} phút${s % 60 ? ` ${s % 60} giây` : ''}`);
const COLORS = ['#f2850e', '#2b4294', '#16a34a', '#0068ff', '#c026d3', '#0891b2', '#e11d48', '#64748b'];

export default function TrafficSources() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState('');

  useEffect(() => {
    let alive = true;
    setError('');
    fetch(`/api/admin/analytics/sources/?days=${days}`, { cache: 'no-store' })
      .then(r => { if (!r.ok) throw Error('Không tải được báo cáo nguồn truy cập.'); return r.json(); })
      .then(v => { if (alive) { setData(v); setOpen(o => o || v.sources.find((s: Source) => !s.direct)?.source || ''); } })
      .catch(e => alive && setError(e.message));
    return () => { alive = false; };
  }, [days]);

  const top = useMemo(() => data?.sources.find(s => !s.direct), [data]);
  const max = Math.max(1, ...(data?.sources.map(s => s.sessions) || [1]));

  return (
    <>
      <div className="panel-heading">
        <h2>Nguồn truy cập</h2>
        <select aria-label="Khoảng thời gian" value={days} onChange={e => setDays(Number(e.target.value))}>
          {[7, 30, 90].map(d => <option key={d} value={d}>{d} ngày gần đây</option>)}
        </select>
      </div>
      {error && <p role="alert">{error}</p>}
      {!data ? (!error && <p>Đang tải…</p>) : (
        <>
          <div className="admin-kpis">
            <article><span>Phiên truy cập</span><strong>{data.total}</strong><small>mỗi lần khách ghé website</small></article>
            <article><span>Được giới thiệu tới</span><strong>{data.total ? Math.round((data.referred / data.total) * 100) : 0}%</strong><small>{data.referred} phiên từ mạng xã hội, Google, link giới thiệu…</small></article>
            <article><span>Ở lại trung bình</span><strong>{dur(data.avgSeconds)}</strong><small>thời gian tương tác thật / phiên</small></article>
            <article><span>Nguồn đứng đầu</span><strong className="tsr-top">{top?.source || '—'}</strong><small>{top ? `${top.sessions} phiên · ở lại ${dur(top.avgSeconds)}` : 'chưa có khách được giới thiệu'}</small></article>
          </div>

          <section className="admin-panel tsr">
            <h2>Khách đến từ đâu</h2>
            <p className="field-note">Bấm vào một nguồn để xem khách vào trang nào đầu tiên và ở lại bao lâu. “Trực tiếp” = gõ địa chỉ, lưu dấu trang hoặc app không gửi nguồn (nhiều khi là Zalo / Facebook trong app — dùng link giới thiệu bên dưới để đo chính xác).</p>
            {!data.sources.length ? <p>Chưa có dữ liệu. Số liệu xuất hiện khi khách đồng ý đo lường (thanh cookie).</p> : (
              <ul className="tsr-list">
                {data.sources.map((s, i) => {
                  const on = open === s.source;
                  return (
                    <li key={s.source} className={on ? 'is-open' : ''}>
                      <button type="button" className="tsr-row" aria-expanded={on} onClick={() => setOpen(on ? '' : s.source)}>
                        <span className="tsr-name"><i style={{ background: s.direct ? '#94a3b8' : COLORS[i % COLORS.length] }} />{s.source}</span>
                        <span className="tsr-bar"><b style={{ width: `${(s.sessions / max) * 100}%`, background: s.direct ? '#cbd5e1' : COLORS[i % COLORS.length] }} /></span>
                        <span className="tsr-num"><b>{s.sessions}</b> phiên</span>
                        <span className="tsr-num"><b>{dur(s.avgSeconds)}</b> ở lại</span>
                        <span className="tsr-num tsr-hide-sm"><b>{s.pagesPerSession}</b> trang/phiên</span>
                        <span className="tsr-num tsr-hide-sm"><b>{s.bounceRate}%</b> xem 1 trang</span>
                        <ChevronDown className="tsr-chev" size={16} aria-hidden="true" />
                      </button>
                      {on && (
                        <div className="tsr-detail">
                          <div>
                            <h3>Trang vào đầu tiên</h3>
                            <table><thead><tr><th>Trang</th><th>Phiên</th><th>Ở lại TB</th></tr></thead>
                              <tbody>{s.landing.map(p => <tr key={p.path}><td><a href={p.path} target="_blank" rel="noreferrer">{p.path}</a></td><td>{p.sessions}</td><td>{dur(p.avgSeconds)}</td></tr>)}</tbody></table>
                          </div>
                          <div>
                            <h3>Trang được xem nhiều nhất</h3>
                            <table><thead><tr><th>Trang</th><th>Lượt xem</th><th>Thời gian / trang</th></tr></thead>
                              <tbody>{s.pages.map(p => <tr key={p.path}><td><a href={p.path} target="_blank" rel="noreferrer">{p.path}</a></td><td>{p.views}</td><td>{dur(p.avgSeconds)}</td></tr>)}</tbody></table>
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
      <LinkMaker />
    </>
  );
}

/** Tạo link giới thiệu có mã nguồn: dán link này lên Zalo, Facebook, gửi đối tác… → báo cáo hiện "Giới thiệu: <mã>" */
function LinkMaker() {
  const [path, setPath] = useState('/');
  const [code, setCode] = useState('');
  const [copied, setCopied] = useState(false);
  const clean = code.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9._-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const p = ('/' + path.trim().replace(/^https?:\/\/[^/]+/i, '').replace(/^\/+/, '')).replace(/\/?$/, '/').replace(/^\/\/$/, '/');
  const url = typeof location === 'undefined' ? '' : `${location.origin}${p}${clean ? `?utm_source=${clean}` : ''}`;
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { prompt('Sao chép link:', url); }
  }
  return (
    <section className="admin-panel tsr-maker">
      <h2><Link2 size={18} /> Tạo link giới thiệu</h2>
      <p className="field-note">Mỗi kênh / người giới thiệu một mã riêng (vd. <code>zalo-oa</code>, <code>fanpage</code>, <code>chi-nga</code>, <code>doi-tac-kien-gym</code>). Khách bấm link → báo cáo hiện “Giới thiệu: mã” kèm trang họ xem và thời gian ở lại.</p>
      <div className="tsr-maker__row">
        <label>Trang<input value={path} onChange={e => setPath(e.target.value)} placeholder="/giai-phap/danava-studio/" /></label>
        <label>Mã nguồn<input value={code} onChange={e => setCode(e.target.value)} placeholder="vd. zalo-oa" maxLength={60} /></label>
      </div>
      <div className="tsr-maker__out">
        <code>{url}</code>
        <button type="button" className="admin-primary" disabled={!clean} onClick={copy}>{copied ? <><Check size={15} /> Đã chép</> : <><Copy size={15} /> Sao chép link</>}</button>
      </div>
    </section>
  );
}
