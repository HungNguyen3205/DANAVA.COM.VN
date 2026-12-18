'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { Icon } from './AdminIcons';
import { fillDays, leadStatus, timeAgo, useAdminAnalytics, type AdminLead } from './adminData';
import { initials } from './AdminShell';
import { postPhotos } from '@/lib/media';
import type { SiteData } from '@/lib/content';
import OverviewBusiness from './admin/OverviewBusiness';

const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0));
const duration = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${Math.round(s)} giây`);
const dayLabel = (d: string) => d.slice(8, 10) + '/' + d.slice(5, 7);

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 11) return 'Chào buổi sáng';
  if (h < 14) return 'Chào buổi trưa';
  if (h < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

/* ---------- Biểu đồ SVG nhẹ, không thư viện ---------- */
function AreaChart({ values, labels }: { values: number[]; labels: string[] }) {
  const w = 640,
    h = 150,
    max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 12 - (v / max) * (h - 30)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const peak = values.indexOf(Math.max(...values));
  const [px, py] = pts[peak] || [0, h];
  return (
    <div className="adm-area">
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label="Lượt xem trang theo ngày">
        <defs>
          <linearGradient id="adm-area-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--adm-accent)" stopOpacity=".42" />
            <stop offset="1" stopColor="var(--adm-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.33, 0.66].map(f => (
          <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} className="adm-grid-line" />
        ))}
        <path d={`${line} L${w},${h} L0,${h} Z`} fill="url(#adm-area-fill)" />
        <path d={line} className="adm-area-line" vectorEffect="non-scaling-stroke" />
        {values.some(Boolean) && <line x1={px} x2={px} y1="0" y2={h} className="adm-peak-line" vectorEffect="non-scaling-stroke" />}
      </svg>
      {values.some(Boolean) && (
        <span className="adm-peak" style={{ left: `${(px / w) * 100}%`, top: `${(py / h) * 100}%` }} aria-hidden="true" />
      )}
      <div className="adm-axis">
        <span>{labels[0]}</span>
        <span>{labels[Math.floor(labels.length / 2)]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
}

function Bars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <div className="adm-bars" role="img" aria-label="Khách truy cập theo ngày">
      {values.map((v, i) => (
        <span key={i} style={{ height: `${Math.max(4, (v / max) * 100)}%` }} className={i === values.length - 1 ? 'is-now' : ''} />
      ))}
    </div>
  );
}

export default function AdminOverview({ data, leads, reports = true, sales = true }: { data: SiteData; leads: AdminLead[]; reports?: boolean; sales?: boolean }) {
  const analytics = useAdminAnalytics(30, reports);
  const days = useMemo(() => fillDays(analytics?.daily || [], 30), [analytics]);
  const totals = analytics?.totals || { pageviews: 0, visitors: 0, sessions: 0, seconds: 0 };
  const hasTraffic = totals.pageviews > 0;

  const posts = data.posts;
  const published = posts.filter(p => p.published);
  const latest = [...published].sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0];
  const latestImage = latest ? latest.image || postPhotos[latest.id] : '';
  const projects = data.projects || [];
  const newLeads = leads.filter(l => (l.status || 'new') === 'new');

  const checklist = [
    { done: projects.some(p => p.published), label: 'Có ít nhất một dự án xuất bản', href: 'du-an' },
    { done: published.length >= 3, label: 'Có từ 3 bài viết xuất bản trở lên', href: 'bai-viet' },
    { done: data.staff.some(s => s.visible), label: 'Hồ sơ đội ngũ đang hiển thị', href: 'nhan-su' },
    { done: Boolean(data.phone && data.email), label: 'Hotline và email liên hệ đã điền', href: 'cai-dat' },
    ...(sales ? [{ done: newLeads.length === 0, label: 'Không còn khách hàng mới chưa phân công', href: 'khach-hang' }] : [])
  ];
  const doneCount = checklist.filter(c => c.done).length;
  const pct = Math.round((doneCount / checklist.length) * 100);

  const leadsCard = (
          <section className="ov-card">
            <div className="ov-card__head">
              <div><h2>Yêu cầu tư vấn mới</h2><p>Khách gửi từ website · {newLeads.length} chưa phân công</p></div>
              <Link href="/admin/khach-hang/" className="ov-link">Tất cả <Icon name="arrow" size={14} /></Link>
            </div>
            <div className="ov-leads">
              {leads.slice(0, 5).map(l => {
                const st = leadStatus[l.status || 'new'] || leadStatus.new;
                return (
                  <Link key={l.id} href="/admin/khach-hang/" className="ov-lead">
                    <span className="ov-lead__av">{initials(l.name)}</span>
                    <span className="ov-lead__main"><b>{l.name}</b><small>{l.service || 'Tư vấn chung'}</small></span>
                    <span className={`ov-lead__st tone-${st.tone}`}>{st.label}</span>
                    <small className="ov-lead__time">{timeAgo(l.created_at)}</small>
                  </Link>
                );
              })}
              {!leads.length && <p className="ov-muted">Chưa có khách hàng gửi yêu cầu.</p>}
            </div>
          </section>
  );

  const latestCard = (
    <section className="ov-card ov-post">
      <div className="ov-post__img" style={latestImage ? { backgroundImage: `url("${latestImage}")` } : undefined}>
        <span className="ov-chip"><Icon name="file" size={13} /> {latest ? 'Bài viết mới nhất' : 'Chưa có bài viết xuất bản'}</span>
      </div>
      <div className="ov-post__body">
        {latest && <small>{latest.date ? latest.date.split('-').reverse().join('/') : 'Chưa đặt ngày'}</small>}
        <h3>{latest?.title || 'Hãy viết bài đầu tiên cho website'}</h3>
        {latest
          ? <Link href={`/blogs/${latest.slug}/`} target="_blank" className="ov-link">Xem trên website <Icon name="external" size={13} /></Link>
          : <Link href="/admin/bai-viet/?new=1" className="ov-link">Viết bài <Icon name="arrow" size={13} /></Link>}
      </div>
    </section>
  );

  return (
    <div className="ov-lower">
      {sales && <>
        <h2 className="ov-sec"><span>Kinh doanh</span><small>Doanh thu, khách hàng và quy trình chăm sóc</small></h2>
        <OverviewBusiness aside={leadsCard} />
      </>}
      <h2 className="ov-sec"><span>Website</span><small>Lượt truy cập, người đang xem và nội dung mới</small></h2>
      {reports ? (
        <div className="ov-row ov-row--wide">
          <section className="ov-card ov-traffic">
            <div className="ov-card__head">
              <div><h2>Lưu lượng truy cập</h2><p>30 ngày gần nhất</p></div>
              <Link href="/admin/thong-ke/" className="ov-link">Mở báo cáo <Icon name="arrow" size={14} /></Link>
            </div>
            <div className="ov-tstats">
              <div className="is-orange"><strong>{fmt(totals.pageviews)}</strong><small>Lượt xem trang</small></div>
              <div className="is-blue"><strong>{fmt(totals.visitors)}</strong><small>Khách truy cập</small></div>
              <div className="is-violet"><strong>{fmt(totals.sessions)}</strong><small>Phiên truy cập</small></div>
              <div className="is-teal"><strong>{totals.sessions ? duration(totals.seconds / totals.sessions) : '—'}</strong><small>Thời gian / phiên</small></div>
            </div>
            <div className="ov-chart">
              <p className="ov-chart__peak"><b>{hasTraffic ? fmt(Math.max(...days.map(d => d.pageviews))) : 0}</b> lượt xem cao nhất trong một ngày</p>
              <AreaChart values={days.map(d => d.pageviews)} labels={days.map(d => dayLabel(d.day))} />
              {!hasTraffic && <p className="ov-chart__empty">Chưa có lượt truy cập được đo. Số liệu xuất hiện khi khách đồng ý đo lường trên website.</p>}
            </div>
          </section>

          <div className="ov-stack">
            <section className="ov-card ov-live">
              <div className="ov-card__head">
                <div><h2>Đang xem website</h2><p>Trong 90 giây vừa qua</p></div>
                <span className="ov-livepill"><i /> Trực tiếp</span>
              </div>
              <p className="ov-live__num"><strong>{fmt(analytics?.online?.n || 0)}</strong> người</p>
              <Bars values={days.map(d => d.visitors)} />
              <div className="ov-live__pages">
                <p className="ov-mini">Trang xem nhiều</p>
                {(analytics?.pages || []).slice(0, 3).map(p => (
                  <div key={p.path} className="ov-live__page"><span>{p.path === '/' ? 'Trang chủ' : p.path}</span><b>{fmt(p.pageviews)}</b></div>
                ))}
                {!(analytics?.pages || []).length && <p className="ov-muted">Chưa có dữ liệu trang.</p>}
              </div>
            </section>
            {latestCard}
          </div>
        </div>
      ) : latestCard}

      {pct < 100 && <div className="ov-row ov-row--one">
        <section className="ov-card ov-ready">
          <div className="ov-card__head">
            <div><h2>Sẵn sàng đưa lên website thật</h2><p>{doneCount}/{checklist.length} mục đã hoàn thành</p></div>
            <span className="ov-ring" style={{ ['--p' as string]: `${pct}%` }}><b>{pct}%</b></span>
          </div>
          <ul className="ov-check">
            {checklist.map(c => (
              <li key={c.label} className={c.done ? 'is-done' : ''}>
                <span className="ov-check__box">{c.done && <Icon name="check" size={13} />}</span>
                <span className="ov-check__text">{c.label}</span>
                {!c.done && <Link href={`/admin/${c.href}/`} className="ov-link">Xử lý <Icon name="arrow" size={13} /></Link>}
              </li>
            ))}
          </ul>
        </section>
      </div>}
    </div>
  );
}
