'use client';
/** Cài đặt website → Theo dõi: mã Google Analytics 4, Google Tag Manager, Meta Pixel (components/TrackingTags.tsx nạp vào website). */
import type { SiteData, Tracking } from '@/lib/content';
import { TRACKING_RULES, trackingOf } from '@/lib/content';
import { Activity } from 'lucide-react';
import { StCard } from './SiteSettings';

const FIELDS: { key: keyof Tracking; label: string; placeholder: string; hint: string }[] = [
  { key: 'ga4', label: 'Google Analytics 4', placeholder: 'G-XXXXXXXXXX', hint: 'Mã đo lường (Measurement ID) trong Google Analytics → Quản trị → Luồng dữ liệu.' },
  { key: 'gtm', label: 'Google Tag Manager', placeholder: 'GTM-XXXXXXX', hint: 'Mã vùng chứa (Container ID) trong Tag Manager.' },
  { key: 'metaPixel', label: 'Meta Pixel ID', placeholder: '123456789012345', hint: 'Dãy số Pixel trong Meta Events Manager (Facebook Ads).' }
];

export function TrackingEditor({ draft, setDraft }: { draft: SiteData; setDraft: (d: SiteData) => void }) {
  const t = trackingOf(draft);
  const set = (key: keyof Tracking, raw: string) => {
    const v = key === 'metaPixel' ? raw.replace(/\D/g, '') : raw.trim().toUpperCase();
    const next: Tracking = { ...t, [key]: v || undefined };
    if (!v) delete next[key];
    // Giữ {} khi xóa hết: phân biệt "đã tắt" với "chưa từng lưu" (dùng mã mặc định, lib/content.ts DEFAULT_TRACKING)
    setDraft({ ...draft, tracking: next });
  };
  return (
    <StCard icon={<Activity size={18} />} title="Mã theo dõi quảng cáo"
      desc={<>Dán mã, hệ thống tự chèn script. Script <b>chỉ chạy khi khách bấm “Đồng ý”</b> ở bảng cookie, không chạy trong trang quản trị. Để trống = không dùng.</>}>
      <div className="st-grid st-grid--3">
        {FIELDS.map(f => {
          const v = t[f.key] || '';
          const bad = !!v && !TRACKING_RULES[f.key].test(v);
          return (
            <label key={f.key} className="st-field">
              <span className="st-field__label">{f.label}<span className={`st-pill${v ? (bad ? ' is-bad' : ' is-on') : ''}`}>{v ? (bad ? 'Sai định dạng' : 'Đang bật') : 'Chưa dùng'}</span></span>
              <input value={v} placeholder={f.placeholder} maxLength={30} spellCheck={false} aria-invalid={bad} onChange={e => set(f.key, e.target.value)} />
              <small className="st-field__hint">{f.hint}</small>
            </label>
          );
        })}
      </div>
      <p className="st-note">Bộ đếm truy cập nội bộ (Báo cáo → Truy cập) vẫn chạy song song. Khi dùng thêm Google/Meta, nên bổ sung tên các dịch vụ này vào Chính sách riêng tư.</p>
    </StCard>
  );
}
