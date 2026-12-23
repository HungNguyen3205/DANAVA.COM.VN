'use client';
/**
 * Cài đặt & SEO của chiến dịch.
 *  - Thông tin (tên, đường dẫn, danh mục, phụ trách, thời gian chạy): lưu ngay khi bấm Lưu nháp (PATCH), không cần xuất bản.
 *  - Webinar, nút dính đáy, SEO: thuộc bản nháp (doc) → chỉ lên trang thật khi Xuất bản.
 */
import { CAMPAIGN_CATEGORIES, slugifyCampaign, validCampaignSlug, type Campaign, type CampaignDoc } from '@/lib/campaign';
import MediaPicker from '../../MediaPicker';
import { Switch } from '../../AdminContentEditors';
import { FormSection } from '../kit';
import { fromLocalInput, toLocalInput, type WebinarOption } from './api';

export type CampaignMetaDraft = { name: string; slug: string; category: string; owner: string; startsAt: number | null; endsAt: number | null };

const WEBINAR_STATUS_LABEL: Record<string, string> = { draft: 'nháp', published: 'đang hiện', scheduled: 'đã hẹn giờ' };

export default function CampaignSettings({ campaign, meta, onMeta, doc, onDoc, webinars, canPublish }: {
  campaign: Campaign; meta: CampaignMetaDraft; onMeta: (m: CampaignMetaDraft) => void; doc: CampaignDoc; onDoc: (d: CampaignDoc) => void; webinars: WebinarOption[]; canPublish: boolean;
}) {
  const m = (p: Partial<CampaignMetaDraft>) => onMeta({ ...meta, ...p });
  const d = (p: Partial<CampaignDoc>) => onDoc({ ...doc, ...p });
  const seo = (p: Partial<CampaignDoc['seo']>) => d({ seo: { ...doc.seo, ...p } });
  const everPublished = !!campaign.publishedAt;
  const slugLocked = everPublished && !canPublish;
  const slugOk = validCampaignSlug(meta.slug);
  const slugChanged = meta.slug !== campaign.slug;
  const timeBad = !!meta.startsAt && !!meta.endsAt && meta.endsAt <= meta.startsAt;
  const webinar = webinars.find(w => w.id === doc.webinarId);
  const categories: string[] = [...CAMPAIGN_CATEGORIES];
  if (meta.category && !categories.includes(meta.category)) categories.push(meta.category);

  return (
    <div className="wa-stack cpx-settings">
      <FormSection title="Thông tin chiến dịch" description="Lưu khi bấm Lưu nháp, áp dụng ngay (không cần xuất bản).">
        <div className="ldp-form">
          <label className="ldp-field ldp-field--wide"><span>Tên chiến dịch</span>
            <input value={meta.name} maxLength={200} onChange={e => m({ name: e.target.value })} />
            {!meta.name.trim() && <small className="wa-err">Chưa nhập tên.</small>}
          </label>
          <label className="ldp-field"><span>Đường dẫn</span>
            <input value={meta.slug} maxLength={80} disabled={slugLocked} onChange={e => m({ slug: e.target.value.toLowerCase() })} onBlur={() => m({ slug: slugifyCampaign(meta.slug) || campaign.slug })} />
            <small className={!slugOk ? 'wa-err' : ''}>
              {!slugOk ? 'Chỉ chữ thường không dấu, số, gạch nối; 3–80 ký tự.' : `danava.com.vn/campaign/${meta.slug}/`}
              {slugLocked && ' · Chiến dịch đã xuất bản: chỉ người có quyền xuất bản đổi được đường dẫn.'}
            </small>
            {everPublished && slugChanged && slugOk && (
              <small className="wa-note cpx-warn">Chiến dịch đã xuất bản: đổi đường dẫn làm link cũ (quảng cáo, bài đăng, QR) không còn mở được trang. Chỉ đổi khi thật cần.</small>
            )}
          </label>
          <label className="ldp-field"><span>Danh mục</span>
            <select value={meta.category} onChange={e => m({ category: e.target.value })}>
              <option value="">— Chưa chọn —</option>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label className="ldp-field"><span>Người phụ trách</span>
            <input value={meta.owner} maxLength={120} placeholder="vd. Nguyễn Văn A — Marketing" onChange={e => m({ owner: e.target.value })} />
          </label>
          <span className="ldp-field" aria-hidden="true" />
          <label className="ldp-field"><span>Bắt đầu (giờ Việt Nam)</span>
            <input type="datetime-local" value={toLocalInput(meta.startsAt)} onChange={e => m({ startsAt: fromLocalInput(e.target.value) || null })} />
          </label>
          <label className="ldp-field"><span>Kết thúc (giờ Việt Nam)</span>
            <input type="datetime-local" value={toLocalInput(meta.endsAt)} onChange={e => m({ endsAt: fromLocalInput(e.target.value) || null })} />
            {timeBad && <small className="wa-err">Thời điểm kết thúc phải sau thời điểm bắt đầu.</small>}
          </label>
          <p className="wa-hint ldp-field--wide">Thời gian chạy dùng cho báo cáo và lọc. Muốn trang tự hiện vào một giờ cố định, dùng Xuất bản → Hẹn giờ.</p>
        </div>
      </FormSection>

      <FormSection title="Webinar & đăng ký" description="Thuộc bản nháp — lên trang thật khi Xuất bản.">
        <div className="ldp-form">
          <label className="ldp-field ldp-field--wide"><span>Webinar gắn với chiến dịch</span>
            <select value={doc.webinarId} onChange={e => d({ webinarId: e.target.value })}>
              <option value="">Không gắn webinar (khối đăng ký dùng form thu khách thường)</option>
              {webinars.map(w => <option key={w.id} value={w.id}>{w.title} — /webinar/{w.slug}/ ({WEBINAR_STATUS_LABEL[w.status] || w.status})</option>)}
              {doc.webinarId && !webinar && <option value={doc.webinarId}>Webinar không còn tồn tại ({doc.webinarId})</option>}
            </select>
            <small>Dùng chung lịch buổi, số suất, người đăng ký và email tự động của phân hệ Webinar & Workshop. Người đăng ký từ trang này được ghi nguồn chiến dịch “{campaign.slug}”.</small>
            {webinar && webinar.status === 'draft' && <small className="wa-err">Webinar này đang là nháp: khối đăng ký có thể không hiện buổi nào cho khách.</small>}
          </label>
          <label className="ldp-field"><span>Nút dính đáy (điện thoại): chữ</span>
            <input value={doc.sticky.label} maxLength={40} placeholder="vd. Đăng ký miễn phí" onChange={e => d({ sticky: { ...doc.sticky, label: e.target.value } })} />
            <small>Để trống = không hiện nút.</small>
          </label>
          <label className="ldp-field"><span>Nút dính đáy: đường dẫn</span>
            <input value={doc.sticky.href} maxLength={300} placeholder="#dang-ky" onChange={e => d({ sticky: { ...doc.sticky, href: e.target.value } })} />
            <small>#mã-khối để cuộn tới khối trong trang, /đường-dẫn hoặc https://…</small>
          </label>
        </div>
      </FormSection>

      <FormSection title="SEO & chia sẻ" description="Thuộc bản nháp — lên trang thật khi Xuất bản.">
        <div className="ldp-form">
          <label className="ldp-field ldp-field--wide"><span>Tiêu đề SEO <em className="cpx-count">{doc.seo.title.length}/120</em></span>
            <input value={doc.seo.title} maxLength={120} placeholder={meta.name} onChange={e => seo({ title: e.target.value })} />
            <small>Để trống = dùng tên chiến dịch. Nên dưới 60 ký tự.</small>
          </label>
          <label className="ldp-field ldp-field--wide"><span>Mô tả SEO <em className="cpx-count">{doc.seo.description.length}/300</em></span>
            <textarea rows={3} value={doc.seo.description} maxLength={300} onChange={e => seo({ description: e.target.value })} />
            <small>Nên 120–160 ký tự. Để trống = dùng câu dẫn của khối đầu trang.</small>
          </label>
          <div className="ldp-field ldp-field--wide">
            <MediaPicker label="Ảnh chia sẻ (Facebook, Zalo…) — để trống = ảnh khối đầu trang" value={doc.seo.image} onChange={image => seo({ image })} />
          </div>
          <label className="ldp-field ldp-field--wide"><span>Canonical</span>
            <input value={doc.seo.canonical} maxLength={300} placeholder={`/campaign/${campaign.slug}/`} onChange={e => seo({ canonical: e.target.value.trim() })} />
            <small>Để trống = chính trang này. Chỉ điền khi nội dung trùng với một trang khác (đường dẫn trong website hoặc https://…).</small>
          </label>
          <div className="ldp-field ldp-field--wide">
            <Switch on={doc.seo.noindex} title="Không cho Google lập chỉ mục (noindex)" sub="Nên bật cho trang chỉ chạy quảng cáo hoặc chiến dịch ngắn hạn" onChange={noindex => seo({ noindex })} />
          </div>
        </div>
      </FormSection>
    </div>
  );
}
