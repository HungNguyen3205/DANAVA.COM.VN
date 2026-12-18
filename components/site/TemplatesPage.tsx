/**
 * Hai kho mẫu dùng chung một bố cục: /mau-website/ (type 'website', chữ mau.*) và /mau-landing-page/ (type 'landing', chữ maulp.*).
 * Màn mở đầu: quạt ba ảnh mẫu xoè ra; nút chuyển giữa hai kho; lưới mẫu có bộ lọc (TemplateGallery); ba bước "từ mẫu tới trang của bạn".
 */
import Link from 'next/link';
import { ArrowRight, Palette, PenTool, Rocket } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { TEMPLATE_LIBS, publishedTemplates, type TemplateType } from '@/lib/web-templates';
import { ct } from './cms';
import { Crumbs, CtaBand } from './ui';
import { TemplateGallery } from './TemplateGallery';

/** Chữ mặc định riêng của từng kho (khóa sửa được: <prefix>.<k>) */
const COPY: Record<TemplateType, { prefix: string; title1: string; title2: string; lead: string; steps: { t: string; d: string }[]; stepsKicker: string; more: { href: string; label: string }; ctaTitle: string; ctaLead: string }> = {
  website: {
    prefix: 'mau', title1: 'Mẫu website', title2: 'có hồn theo ngành',
    lead: 'Mỗi mẫu là một hướng nghệ thuật riêng cho từng ngành — website nhiều trang kèm trọn bộ màn hình quản trị: tổng quan, đơn hàng, khách hàng, nội dung, cài đặt. Xem chạy thật, rồi để DANAVA may đo theo thương hiệu của bạn.',
    stepsKicker: 'Từ mẫu tới website của bạn',
    steps: [
      { t: 'Chọn một mẫu', d: 'Xem demo chạy thật trên máy tính và điện thoại, chọn phong cách gần với thương hiệu của bạn.' },
      { t: 'DANAVA may đo', d: 'Thay màu, chữ, ảnh và nội dung theo ngành; thêm bớt khối theo mục tiêu bán hàng.' },
      { t: 'Lên sóng', d: 'Tên miền, SEO cơ bản, form về Zalo/email, đo lường quảng cáo. Bàn giao và hướng dẫn tự sửa.' }
    ],
    more: { href: '/giai-phap/thiet-ke-website/', label: 'Xem dịch vụ thiết kế website' },
    ctaTitle: 'Chưa thấy mẫu hợp ngành của bạn?', ctaLead: 'DANAVA thiết kế riêng từ đầu theo thương hiệu. Kể vài câu về doanh nghiệp, ANNA gửi khoảng giá tham khảo ngay.'
  },
  landing: {
    prefix: 'maulp', title1: 'Mẫu landing page', title2: 'chốt đơn theo ngành',
    lead: 'Mỗi trang chỉ có một mục tiêu: giữ bàn, đăng ký học, đặt hàng hay đặt lịch. Ưu đãi có đếm ngược, đánh giá thật, form ngắn và nút gọi hành động luôn trong tầm tay — xem chạy thật, rồi để DANAVA may đo cho chiến dịch của bạn.',
    stepsKicker: 'Từ mẫu tới chiến dịch của bạn',
    steps: [
      { t: 'Chọn một mẫu', d: 'Xem trang chạy thật trên máy tính và điện thoại, chọn mẫu gần với sản phẩm và tệp khách của bạn.' },
      { t: 'DANAVA viết & may đo', d: 'Viết lại tiêu đề, ưu đãi, nội dung theo chiến dịch; thay màu, ảnh, giá và form theo thương hiệu.' },
      { t: 'Chạy quảng cáo', d: 'Gắn Pixel, GA4, form về Zalo/email/CRM. Lên sóng trong 3–5 ngày, sẵn sàng đổ quảng cáo.' }
    ],
    more: { href: '/bao-gia-web/tro-chuyen/', label: 'Nhận báo giá landing page' },
    ctaTitle: 'Cần landing page cho chiến dịch sắp chạy?', ctaLead: 'Kể vài câu về sản phẩm và ưu đãi, ANNA gửi khoảng giá tham khảo ngay — DANAVA bàn giao trong 3–5 ngày.'
  }
};

export function TemplatesPage({ data, type = 'website' }: { data: SiteData; type?: TemplateType }) {
  const c = COPY[type];
  const T = (k: string, def: string, label: string, opts: { multiline?: boolean; rich?: boolean } = {}) => { const x = ct(data, `${c.prefix}.${k}`, def, label, opts); return <span {...x.a}>{x.v}</span>; };
  // Chữ chung của hai kho (nút chuyển kho)
  const G = (k: string, def: string, label: string) => { const x = ct(data, `mau.${k}`, def, label, { scope: 'global' }); return <span {...x.a}>{x.v}</span>; };
  const list = publishedTemplates(data, type);
  const demos = list.filter(t => t.kind === 'demo');
  const fan = (demos.length >= 3 ? demos : list).filter(t => t.thumb).slice(0, 3);
  const steps = c.steps.map((x, i) => ({ ...x, icon: [Palette, PenTool, Rocket][i] }));
  return (
    <main id="main" className="mau">
      <section className="mau-hero">
        <div className="s-container mau-hero__grid">
          <div>
            <Crumbs data={data} items={type === 'website' ? [{ href: '/', label: 'Trang chủ' }, { href: '/giai-phap/thiet-ke-website/', label: 'Thiết kế website' }, { label: 'Kho mẫu' }] : [{ href: '/', label: 'Trang chủ' }, { href: '/bao-gia-web/tro-chuyen/', label: 'Báo giá landing page' }, { label: 'Kho mẫu landing page' }]} />
            <p className="mau-kicker">{T('kicker', 'Kho mẫu DANAVA', 'Dòng chữ nhỏ')}</p>
            <h1 className="mau-h1">{T('title1', c.title1, 'Tiêu đề (dòng 1)')} <em>{T('title2', c.title2, 'Tiêu đề (chữ nhấn)')}</em></h1>
            <p className="mau-lead">{T('lead', c.lead, 'Câu dẫn', { multiline: true })}</p>
            <div className="mau-hero__stats">
              <div><b>{demos.length}</b><span>{T('stat.art', 'mẫu nghệ thuật', 'Số liệu: mẫu')}</span></div>
              <div><b>{list.length - demos.length}</b><span>{T('stat.live', 'dự án thật đã bàn giao', 'Số liệu: dự án thật')}</span></div>
              <div><b>{type === 'landing' ? 5 : 7}</b><span>{T('stat.days', 'ngày lên sóng', 'Số liệu: ngày')}</span></div>
            </div>
          </div>
          <div className="mau-fan" aria-hidden="true">
            {fan.map((t, i) => <span key={t.id} className={`mau-fan__card mau-fan__card--${i + 1}`} style={{ backgroundImage: `url(${t.thumb})` }} />)}
            <span className="mau-fan__tag">{T('fan.tag', type === 'landing' ? 'Chạy thật' : 'Demo chạy thật', 'Nhãn trên ảnh mẫu')}</span>
          </div>
        </div>
      </section>

      <section className="s-section mau-list" aria-labelledby="mau-list">
        <div className="s-container">
          <h2 className="s-sr" id="mau-list">{T('list.title', 'Danh sách mẫu', 'Tiêu đề ẩn danh sách mẫu')}</h2>
          <nav className="mau-libs" aria-label="Chọn kho mẫu">
            {(Object.keys(TEMPLATE_LIBS) as TemplateType[]).map(k => (
              <Link key={k} href={TEMPLATE_LIBS[k].path} aria-current={k === type ? 'page' : undefined}>{G(`libs.${k}`, k === 'website' ? 'Mẫu website' : 'Mẫu landing page', 'Nút chuyển kho mẫu')} <small>{publishedTemplates(data, k).length}</small></Link>
            ))}
          </nav>
          <TemplateGallery type={type} />
        </div>
      </section>

      <section className="s-section mau-steps" aria-labelledby="mau-steps">
        <div className="s-container">
          <p className="mau-kicker">{T('steps.kicker', c.stepsKicker, 'Dòng chữ nhỏ (ba bước)')}</p>
          <h2 className="mau-h2" id="mau-steps">{T('steps.title', 'Ba bước, không cần biết code', 'Tiêu đề (ba bước)')}</h2>
          <ol className="mau-steps__list">
            {steps.map((s, i) => (
              <li key={s.t}>
                <span className="mau-steps__no">0{i + 1}</span>
                <s.icon aria-hidden="true" />
                <h3>{T(`steps.${i}.title`, s.t, 'Tên bước')}</h3>
                <p>{T(`steps.${i}.text`, s.d, 'Mô tả bước', { multiline: true })}</p>
              </li>
            ))}
          </ol>
          <p className="mau-steps__more"><Link href={c.more.href}>{T('steps.more', c.more.label, 'Liên kết dịch vụ')} <ArrowRight aria-hidden="true" /></Link></p>
        </div>
      </section>

      <CtaBand data={data}
        title={T('cta.title', c.ctaTitle, 'Dải cuối trang: tiêu đề')}
        lead={T('cta.lead', c.ctaLead, 'Dải cuối trang: câu dẫn', { multiline: true })}
        primary={{ href: '/bao-gia-web/tro-chuyen/', label: 'Nhận báo giá landing page' }} secondary={{ href: '/du-an/', label: 'Xem dự án đã làm' }} />
    </main>
  );
}
