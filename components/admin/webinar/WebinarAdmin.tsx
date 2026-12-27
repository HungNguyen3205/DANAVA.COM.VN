'use client';
/**
 * Khách hàng → Webinar. Năm tab (ẩn theo quyền ở components/adminNav.ts):
 * Tổng quan (số liệu) · Người đăng ký · Lịch buổi · Nội dung webinar · Cài đặt (bật phân hệ).
 * Mọi số liệu lấy thật từ database qua /api/admin/webinar/*; không có số minh hoạ.
 */
import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, CircleDollarSign, ExternalLink, Images, MonitorPlay, Percent, UserCheck, Users } from 'lucide-react';
import type { Webinar } from '@/lib/webinar';
import type { WebinarStats } from '@/lib/webinar-db';
import { Card, DataTable, ErrorState, LoadingState, StatusBadge } from '../kit';
import { useCan } from '../ui';
import { Switch } from '../../AdminContentEditors';
import { errText, money, pct, wapi } from './api';
import { WebinarRegistrations } from './WebinarRegistrations';
import { WebinarSessions } from './WebinarSessions';
import { WebinarContentScreen } from './WebinarContentScreen';
import { MailCard } from './WebinarMail';

export type AdminWebinar = Webinar & { upcoming: number; taken: number };
export type WebinarList = { settings: { enabled: boolean; home: boolean; mail: boolean }; webinars: AdminWebinar[] };

export function useWebinars() {
  const [data, setData] = useState<WebinarList | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    wapi<WebinarList>('/').then(setData, e => setError(errText(e)));
  }, []);
  useEffect(load, [load]);
  return { data, error, load, setData };
}

export default function WebinarAdmin({ tab }: { tab: string }) {
  const w = useWebinars();
  if (w.error) return <ErrorState retry={w.load}>{w.error}</ErrorState>;
  if (!w.data) return <LoadingState />;
  const off = !w.data.settings.enabled;
  return (
    <div className="wa">
      {off && tab !== 'cai-dat' && (
        <p className="wa-note" role="status"><MonitorPlay size={16} aria-hidden="true" /> Phân hệ Webinar đang <b>tắt</b> trên website: khách chưa thấy menu và trang /webinar/. Quản trị viên vẫn xem trước được. Bật ở tab Cài đặt.</p>
      )}
      {tab === 'dang-ky' ? <WebinarRegistrations webinars={w.data.webinars} />
        : tab === 'lich' ? <WebinarSessions webinars={w.data.webinars} />
        : tab === 'noi-dung' ? <WebinarContentScreen list={w} />
        : tab === 'cai-dat' ? <WebinarSettings list={w} />
        : <WebinarDashboard webinars={w.data.webinars} />}
    </div>
  );
}

/* ---------------------------------------------------------------- Tổng quan */
function WebinarDashboard({ webinars }: { webinars: AdminWebinar[] }) {
  const [f, setF] = useState({ webinar: '', campaign: '', from: '', to: '' });
  const [stats, setStats] = useState<WebinarStats | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    setError('');
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    wapi<WebinarStats>(`/stats/?${q}`).then(setStats, e => setError(errText(e)));
  }, [f]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="wa-stack">
      <div className="wa-filters">
        <label className="ldp-field"><span>Webinar</span>
          <select value={f.webinar} onChange={set('webinar')}><option value="">Tất cả webinar</option>{webinars.map(x => <option key={x.id} value={x.id}>{x.content.title}</option>)}</select>
        </label>
        <label className="ldp-field"><span>Từ ngày</span><input type="date" value={f.from} onChange={set('from')} /></label>
        <label className="ldp-field"><span>Đến ngày</span><input type="date" value={f.to} onChange={set('to')} /></label>
        <label className="ldp-field"><span>Chiến dịch</span><input type="search" value={f.campaign} placeholder="utm_campaign, vd. fb-thang-1" onChange={set('campaign')} /></label>
      </div>
      {error ? <ErrorState retry={load}>{error}</ErrorState> : !stats ? <LoadingState /> : (
        <>
          <div className="wa-kpis">
            <Kpi icon={<CalendarClock size={18} />} label="Buổi sắp diễn ra" value={stats.upcoming} sub={`${stats.live}/${stats.webinars} webinar đang hiện`} />
            <Kpi icon={<Users size={18} />} label="Người đăng ký" value={stats.total} sub={`${stats.byStatus.waitlist} chờ · ${stats.byStatus.cancelled} huỷ`} />
            <Kpi icon={<UserCheck size={18} />} label="Tỷ lệ tham dự" value={pct(stats.attendRate)} sub={`${stats.byStatus.attended} có mặt · ${stats.byStatus.no_show} vắng`} />
            <Kpi icon={<Percent size={18} />} label="Chuyển đổi" value={pct(stats.convertRate)} sub={`${stats.trial} dùng thử · ${stats.won} đã chốt`} />
            <Kpi icon={<CircleDollarSign size={18} />} label="Doanh thu từ webinar" value={money(stats.revenue)} sub={`Hợp đồng đã ký của ${stats.crmLinked} khách trong CRM`} />
          </div>
          {stats.attendRate === null && <p className="wa-hint">Tỷ lệ tham dự tính khi đã điểm danh (Đã tham dự / Không tham dự) ở tab Người đăng ký.</p>}
          <div className="wa-two">
            <Card title="Theo webinar" flush>
              <DataTable caption="Đăng ký theo webinar" rows={stats.byWebinar} rowKey={r => r.id} empty={<p className="wa-empty">Chưa có người đăng ký.</p>} columns={[
                { key: 't', header: 'Webinar', primary: true, cell: r => r.title },
                { key: 'n', header: 'Đăng ký', align: 'right', cell: r => r.total },
                { key: 'a', header: 'Tham dự', align: 'right', cell: r => r.attended },
                { key: 'w', header: 'Đã chốt', align: 'right', cell: r => r.won }
              ]} />
            </Card>
            <Card title="Theo nguồn" description="Từ UTM trên link đăng ký" flush>
              <DataTable caption="Đăng ký theo nguồn" rows={stats.bySource} rowKey={r => r.source} empty={<p className="wa-empty">Chưa có dữ liệu nguồn.</p>} columns={[
                { key: 's', header: 'Nguồn', primary: true, cell: r => r.source },
                { key: 'n', header: 'Đăng ký', align: 'right', cell: r => r.total },
                { key: 'a', header: 'Tham dự', align: 'right', cell: r => r.attended },
                { key: 'w', header: 'Đã chốt', align: 'right', cell: r => r.won }
              ]} />
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

function Kpi({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: React.ReactNode; sub: string }) {
  return (
    <div className="wa-kpi">
      <span className="wa-kpi__icon" aria-hidden="true">{icon}</span>
      <span className="wa-kpi__label">{label}</span>
      <b className="wa-kpi__value">{value}</b>
      <small>{sub}</small>
    </div>
  );
}

/* ---------------------------------------------------------------- Cài đặt */
/**
 * Logo chạy dưới ảnh đầu trang và băng chuyền video là của TỪNG webinar (lưu trong nội dung webinar, sửa ở trình sửa → tab Logo & video).
 * Thẻ này chỉ cho thấy mỗi webinar đang dùng gì và mở thẳng đúng chỗ chọn; không lưu gì ở đây.
 */
function MediaCard({ webinars }: { webinars: AdminWebinar[] }) {
  const list = webinars;
  return (
    <Card title="Logo & video trên trang webinar" description="Mỗi webinar có dải logo và băng chuyền video riêng. Chưa chọn thì trang tự lấy logo đối tác và video nhóm “DANAVA” của cả website.">
      {list.length ? (
        <ul className="wa-media">
          {list.map(w => {
            const c = w.content, logos = c.logos.length + c.customLogos.length;
            return (
              <li key={w.id}>
                <div className="wa-media__t">
                  <b>{c.title || w.slug}</b>
                  <small>/webinar/{w.slug}/ · {w.status === 'published' ? 'đang hiện' : w.status === 'scheduled' ? 'hẹn giờ' : 'nháp'}{c.featured ? ' · nổi bật' : ''}</small>
                </div>
                <span className="wa-media__s">Logo: <b>{!c.showClients ? 'đang ẩn' : logos ? `${logos} logo đã chọn` : 'tự động (mọi đối tác)'}</b></span>
                <span className="wa-media__s">Video: <b>{c.videos.length ? `${c.videos.length} video đã chọn` : 'tự động (nhóm DANAVA)'}</b></span>
                <a className="admin-secondary" href={`/admin/webinar/?tab=noi-dung&id=${encodeURIComponent(w.id)}&mo=logo-video`}><Images size={15} /> Chọn logo &amp; video</a>
              </li>
            );
          })}
        </ul>
      ) : <p className="wa-hint">Chưa có webinar nào. Tạo ở tab Nội dung webinar.</p>}
      <p className="wa-hint">Dòng chữ cạnh dải logo (“Đồng hành với hơn 100 thương hiệu”) sửa ở Chỉnh sửa website → Webinar. Logo đối tác sai hình sửa ở Thương hiệu → Đối tác.</p>
    </Card>
  );
}

function WebinarSettings({ list }: { list: ReturnType<typeof useWebinars> }) {
  const canPublish = useCan('content.publish');
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const s = list.data!.settings;
  const save = async (patch: Partial<typeof s>) => {
    setBusy(true); setMsg('');
    try {
      const r = await wapi<{ settings: typeof s }>('/', 'PATCH', patch);
      list.setData({ ...list.data!, settings: r.settings });
      setMsg('Đã lưu. Website cập nhật trong khoảng 15 giây.');
    } catch (e) { setMsg(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="wa-stack">
      <Card title="Hiển thị trên website" description="Chỉ người có quyền xuất bản đổi được.">
        <div className="wa-switches" aria-busy={busy}>
          <Switch on={s.enabled} title="Bật phân hệ Webinar" sub="Hiện menu Webinar, trang /webinar/ và form đăng ký cho khách." onChange={v => canPublish && !busy && save({ enabled: v })} accent />
          <Switch on={s.home} title="Popup webinar trên trang chủ" sub="Bật lên sau vài giây ở trang chủ, mời đăng ký webinar nổi bật sắp diễn ra. Khách đóng thì 3 ngày sau mới hiện lại (cần bật phân hệ)." onChange={v => canPublish && !busy && save({ home: v })} />
        </div>
        {!canPublish && <p className="wa-hint">Tài khoản của bạn chỉ xem được phần này.</p>}
        {msg && <p className="wa-hint" role="status">{msg}</p>}
        <a className="admin-secondary wa-view" href="/webinar/" target="_blank" rel="noopener"><ExternalLink size={15} /> Xem trang /webinar/</a>
      </Card>
      <MediaCard webinars={list.data!.webinars} />
      <MailCard webinars={list.data!.webinars} enabled={s.mail} onToggle={v => save({ mail: v })} busy={busy} />
      <Card title="Kênh khác">
        <ul className="wa-todo">
          <li><StatusBadge tone="warning">Chưa kết nối</StatusBadge> Zalo OA / ZNS: cần tài khoản Zalo OA đã xác thực và mẫu tin được Zalo duyệt. Khi có, DANAVA sẽ nối vào cùng lịch gửi với email.</li>
          <li><StatusBadge tone="success">Đang chạy</StatusBadge> Người đăng ký tự vào <b>Khách hàng mới</b> (CRM). Điểm danh / huỷ được ghi vào nhật ký chăm sóc của khách.</li>
        </ul>
      </Card>
    </div>
  );
}
