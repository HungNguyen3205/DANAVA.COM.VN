'use client';
/**
 * Tổng quan — phần đầu: khung chào, 4 chỉ số chính (dữ liệu thật từ BE), việc cần xử lý, lối tắt.
 * Mỗi mục dẫn tới đúng chỗ xử lý. Phần lưu lượng / khách gần đây nằm ở AdminOverview.
 */
import Link from 'next/link';
import { useMemo } from 'react';
import { ArrowRight, ArrowUpRight, ChartColumn, CheckCheck, ExternalLink, FileText, Inbox, Package, PenLine, Plus, Rocket, Search, Sparkles, Users, type LucideIcon } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { can } from '@/lib/permissions';
import { fillDays, useAdminAnalytics, type AdminLead } from '../adminData';
import { greeting } from '../AdminOverview';
import type { DraftInfo } from '../SiteStore';
import { useAdminUser } from './ui';

const fmt = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n || 0));
const today = () => new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());

/** Đường nhỏ trong thẻ chỉ số (không thư viện). */
function Spark({ values }: { values: number[] }) {
  if (!values.some(Boolean)) return null;
  const w = 120, h = 36, max = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 3 - (v / max) * (h - 8)]);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  return (
    <svg className="ov-kpi__spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${d} L${w},${h} L0,${h} Z`} className="ov-kpi__area" />
      <path d={d} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

type Kpi = { label: string; value: number | string; note: string; href: string; icon: LucideIcon; tone: string; spark?: number[] };
type Task = { text: string; href: string; icon: LucideIcon; tone: string; count?: number };

export function OverviewTasks({ data, leads, draft }: { data: SiteData; leads: AdminLead[]; draft: DraftInfo }) {
  const user = useAdminUser();
  const content = can(user.role, 'content.read');
  const sales = can(user.role, 'leads.read');
  const reports = can(user.role, 'reports.read');
  const analytics = useAdminAnalytics(30, reports);
  const days = useMemo(() => fillDays(analytics?.daily || [], 30), [analytics]);
  const fresh = leads.filter(l => (l.status || 'new') === 'new').length;
  const month = leads.filter(l => l.created_at >= Date.now() - 30 * 86400_000).length;
  const leadDays = useMemo(() => {
    const out = Array(30).fill(0), start = Date.now() - 30 * 86400_000;
    for (const l of leads) if (l.created_at >= start) out[Math.min(29, Math.floor((l.created_at - start) / 86400_000))]++;
    return out;
  }, [leads]);
  const posts = data.posts.filter(p => p.published && !p.archived).length;
  const projects = (data.projects || []).filter(p => p.published).length;

  const kpis = [
    sales && { label: 'Yêu cầu mới', value: fresh, note: `${month} yêu cầu trong 30 ngày`, href: '/admin/khach-hang/', icon: Inbox, tone: 'orange', spark: leadDays },
    reports && { label: 'Người xem 30 ngày', value: analytics ? fmt(analytics.totals?.visitors || 0) : '—', note: analytics ? `${fmt(analytics.totals?.pageviews || 0)} lượt xem trang` : 'Đang tải…', href: '/admin/thong-ke/', icon: ChartColumn, tone: 'blue', spark: days.map(d => d.visitors) },
    content && { label: 'Bài viết công khai', value: posts, note: `${data.posts.filter(p => !p.published && !p.archived).length} bài nháp`, href: '/admin/bai-viet/', icon: FileText, tone: 'green' },
    content && { label: 'Giải pháp', value: data.services.filter(s => s.published !== false).length, note: `${(data.landings || []).filter(l => l.status === 'published').length} landing page công khai`, href: '/admin/san-pham/', icon: Package, tone: 'violet' }
  ].filter(Boolean) as Kpi[];

  const tasks: Task[] = [];
  if (sales && fresh) tasks.push({ text: 'Yêu cầu tư vấn mới chưa phân công', count: fresh, href: '/admin/khach-hang/', icon: Inbox, tone: 'orange' });
  if (content) {
    if (draft.hasDraft) tasks.push({ text: 'Bản nháp chưa xuất bản — kiểm tra rồi Xuất bản hoặc Bỏ nháp', href: '/admin/nhat-ky/', icon: PenLine, tone: 'blue' });
    const hidden = data.services.filter(s => s.published === false).length;
    if (hidden) tasks.push({ text: 'Sản phẩm đang ẩn', count: hidden, href: '/admin/san-pham/', icon: Package, tone: 'violet' });
    const lp = (data.landings || []).filter(l => l.status === 'draft').length;
    if (lp) tasks.push({ text: 'Landing page ở trạng thái Nháp', count: lp, href: '/admin/chinh-sua/?panel=landings', icon: Rocket, tone: 'pink' });
    const noSeo = data.posts.filter(p => p.published && !p.archived && !p.seoDescription && !p.excerpt).length + data.services.filter(s => s.published !== false && !s.seoDescription).length;
    if (noSeo) tasks.push({ text: 'Trang công khai chưa có mô tả SEO', count: noSeo, href: '/admin/cai-dat/?tab=seo&view=kiem-tra', icon: Search, tone: 'teal' });
  }
  const shortcuts = [
    can(user.role, 'content.draft') && { label: 'Viết bài', href: '/admin/bai-viet/?new=1', icon: Plus, tone: 'orange' },
    can(user.role, 'content.draft') && { label: 'Thêm sản phẩm', href: '/admin/san-pham/?new=1', icon: Package, tone: 'violet' },
    can(user.role, 'content.draft') && { label: 'Tạo landing page', href: '/admin/chinh-sua/?panel=landings&new=1', icon: Rocket, tone: 'pink' },
    content && { label: 'Chỉnh sửa website', href: '/admin/chinh-sua/?path=/', icon: FileText, tone: 'teal' },
    sales && { label: 'Danh bạ khách hàng', href: '/admin/danh-ba/', icon: Users, tone: 'green' },
    reports && { label: 'Hiệu quả nội dung', href: '/admin/hieu-qua/', icon: ChartColumn, tone: 'blue' }
  ].filter(Boolean) as { label: string; href: string; icon: LucideIcon; tone: string }[];

  const online = analytics?.online?.n || 0;

  return (
    <>
      {/* Khung chào */}
      <section className="ov-hero">
        <div className="ov-hero__main">
          <p className="ov-hero__date"><Sparkles size={14} /> {today()}</p>
          <h1>{greeting()}, <span>{user.name}</span></h1>
          <p className="ov-hero__lead">
            {sales && (fresh ? <>Có <b>{fresh} khách hàng mới</b> đang chờ phân công. </> : <>Mọi yêu cầu tư vấn đã được xử lý. </>)}
            {content && <>Website đang có {projects} dự án và {posts} bài viết công khai.</>}
          </p>
          <div className="ov-hero__actions">
            {can(user.role, 'content.draft') && <Link href="/admin/bai-viet/?new=1" className="ov-btn ov-btn--primary"><Plus size={16} /> Viết bài</Link>}
            {reports && <Link href="/admin/thong-ke/" className="ov-btn"><ChartColumn size={16} /> Truy cập</Link>}
            <a href="/" target="_blank" rel="noreferrer" className="ov-btn"><ExternalLink size={15} /> Xem website</a>
          </div>
        </div>
        <div className="ov-hero__side">
          {sales && (
            <Link href="/admin/khach-hang/" className="ov-glass">
              <span className="ov-glass__icon is-orange"><Inbox size={17} /></span>
              <span><b>{fresh}</b><small>Yêu cầu chờ xử lý</small></span>
            </Link>
          )}
          <div className="ov-glass">
            <span className="ov-glass__icon is-teal"><CheckCheck size={17} /></span>
            <span><b>{tasks.length}</b><small>Việc cần xử lý</small></span>
          </div>
          {reports && (
            <Link href="/admin/thong-ke/" className="ov-glass">
              <span className="ov-glass__icon is-live"><i /></span>
              <span><b>{fmt(online)}</b><small>Đang xem website</small></span>
            </Link>
          )}
        </div>
      </section>

      {kpis.length > 0 && (
        <div className="ov-kpis">
          {kpis.map(k => (
            <Link key={k.label} href={k.href} className={`ov-kpi is-${k.tone}`}>
              <span className="ov-kpi__head"><span className="ov-kpi__icon"><k.icon size={18} /></span>{k.label}<ArrowUpRight size={15} className="ov-kpi__go" /></span>
              <b>{k.value}</b>
              <small>{k.note}</small>
              {k.spark && <Spark values={k.spark} />}
            </Link>
          ))}
        </div>
      )}

      <div className="ov-row">
        <section className="ov-card">
          <div className="ov-card__head">
            <div><h2>Việc cần xử lý</h2><p>Tổng hợp từ dữ liệu hiện tại</p></div>
            {tasks.length > 0 && <span className="ov-count">{tasks.length}</span>}
          </div>
          {tasks.length ? (
            <ul className="ov-tasks">
              {tasks.map(t => (
                <li key={t.text}>
                  <Link href={t.href} className={`is-${t.tone}`}>
                    <span className="ov-tasks__icon"><t.icon size={16} /></span>
                    <span className="ov-tasks__text">{t.count != null && <b>{t.count}</b>}{t.text}</span>
                    <ArrowRight size={16} className="ov-tasks__go" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ov-done"><span><CheckCheck size={22} /></span><b>Không có việc tồn đọng</b><small>Mọi yêu cầu và nội dung đã được xử lý.</small></div>
          )}
        </section>
        <section className="ov-card">
          <div className="ov-card__head"><div><h2>Lối tắt</h2><p>Những việc hay làm</p></div></div>
          <div className="ov-shortcuts">
            {shortcuts.map(s => (
              <Link key={s.href} href={s.href} className={`is-${s.tone}`}>
                <span className="ov-shortcuts__icon"><s.icon size={18} /></span>
                <span>{s.label}</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
