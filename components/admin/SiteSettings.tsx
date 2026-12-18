'use client';
/**
 * Hệ thống → Cài đặt website, gộp còn 4 tab:
 *  - Công ty & liên hệ (pháp nhân, email/hotline, địa chỉ, giới thiệu) + xem trước chân trang
 *  - Kênh liên hệ & mạng xã hội (components/AdminChannels.tsx)
 *  - SEO & chuyển hướng: SEO từng trang / Kiểm tra SEO / Chuyển hướng 301 (chọn bằng ?view=)
 *  - Theo dõi & tích hợp: mã GA4/GTM/Pixel + trạng thái ANNA
 * Mạng xã hội chỉ sửa ở tab Kênh liên hệ (trước đây trùng ở Nhận diện).
 */
import { type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowRightLeft, Building2, Clock, FileSearch, Landmark, Mail, MapPin, Phone, RotateCcw, Search, Sparkles } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block, savedBlock, withBlock } from '@/lib/blocks';
import { contactChannels } from '@/lib/contact-channels';
import { useQueryParam } from './ui';

type SetDraft = (d: SiteData) => void;

export function StCard({ icon, title, desc, children, aside }: { icon: ReactNode; title: string; desc?: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="st-card">
      <header className="st-card__head">
        <span className="st-card__ic" aria-hidden="true">{icon}</span>
        <div><h2>{title}</h2>{desc && <p>{desc}</p>}</div>
        {aside}
      </header>
      <div className="st-card__body">{children}</div>
    </section>
  );
}

export function StField({ label, hint, value, onChange, max = 300, area, type = 'text', placeholder, wide, rows = 3 }: {
  label: string; hint?: ReactNode; value: string; onChange: (v: string) => void; max?: number; area?: boolean; type?: string; placeholder?: string; wide?: boolean; rows?: number;
}) {
  return (
    <label className={`st-field${wide ? ' st-field--wide' : ''}`}>
      <span className="st-field__label">{label}{area && <small>{value.length}/{max}</small>}</span>
      {area
        ? <textarea rows={rows} maxLength={max} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
        : <input type={type} maxLength={max} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />}
      {hint && <small className="st-field__hint">{hint}</small>}
    </label>
  );
}

/* ------------------------------------------------------------ Công ty & liên hệ */
export function CompanySettings({ draft, setDraft }: { draft: SiteData; setDraft: SetDraft }) {
  const co = block(draft, 'company');
  const edited = savedBlock(draft, 'company') !== undefined;
  const set = (patch: Partial<typeof co>) => setDraft(withBlock(draft, 'company', { ...co, ...patch }));
  const ch = contactChannels(draft);

  return (
    <div className="st-layout">
      <div className="st-main">
        <StCard icon={<Landmark size={18} />} title="Pháp nhân"
          desc="Hiện ở chân trang, chính sách, hợp đồng và dữ liệu có cấu trúc cho Google."
          aside={edited && (
            <button type="button" className="st-reset" onClick={() => setDraft(withBlock(draft, 'company', undefined))} title="Bỏ các thay đổi, dùng lại thông tin gốc">
              <RotateCcw size={14} aria-hidden="true" />Khôi phục mặc định
            </button>
          )}>
          <div className="st-grid">
            <StField label="Tên pháp nhân" value={co.companyName} onChange={companyName => set({ companyName })} wide />
            <StField label="Người đại diện" value={co.representative} onChange={representative => set({ representative })} />
            <StField label="Giờ làm việc" value={co.hours} onChange={hours => set({ hours })} />
          </div>
        </StCard>

        <StCard icon={<Phone size={18} />} title="Liên hệ" desc="Hotline dùng chung cho nút gọi và chân trang.">
          <div className="st-grid st-grid--3">
            <StField label="Hotline" type="tel" max={50} value={draft.phone} onChange={phone => setDraft({ ...draft, phone })} />
            <StField label="Email liên hệ" type="email" max={120} value={draft.email} onChange={email => setDraft({ ...draft, email })} />
            <StField label="Email hỗ trợ kỹ thuật" type="email" max={120} value={co.supportEmail} onChange={supportEmail => set({ supportEmail })}
              hint="Hiện ở Chính sách dịch vụ, cho khách đang dùng sản phẩm." />
          </div>
        </StCard>

        <StCard icon={<MapPin size={18} />} title="Địa chỉ & bản đồ">
          <div className="st-grid">
            <StField label="Địa chỉ ngắn" value={co.address} onChange={address => set({ address })} hint="Hiện ở chân trang." wide />
            <StField label="Địa chỉ đầy đủ (pháp lý)" value={co.legalAddress} onChange={legalAddress => set({ legalAddress })} hint="Dùng cho chính sách, hợp đồng, hoá đơn." wide />
            <StField label="Số nhà, đường" value={co.street} onChange={street => set({ street })} hint="Cho Google (dữ liệu có cấu trúc)." />
            <StField label="Tỉnh / thành" value={co.city} onChange={city => set({ city })} hint="Cho Google (dữ liệu có cấu trúc)." />
            <StField label="Link chỉ đường Google Maps" value={co.mapUrl} onChange={mapUrl => set({ mapUrl: mapUrl.trim() })} placeholder="https://maps.app.goo.gl/…" wide
              hint={co.mapUrl ? <a className="text-link" href={co.mapUrl} target="_blank" rel="noopener noreferrer">Mở thử bản đồ ↗</a> : undefined} />
          </div>
        </StCard>

        <StCard icon={<Sparkles size={18} />} title="Giới thiệu ngắn" desc="Hiện ở Trang chủ và trang Về DANAVA.">
          <div className="st-grid">
            <StField label="Sứ mệnh (một câu)" area rows={2} max={400} value={co.mission} onChange={mission => set({ mission })} wide />
            <StField label="Giới thiệu ngắn" area rows={4} max={1200} value={co.overview} onChange={overview => set({ overview })} wide />
          </div>
        </StCard>
      </div>

      <aside className="st-aside">
        <div className="st-preview">
          <span className="st-preview__tag">Xem trước chân trang</span>
          <b className="st-preview__name">{co.companyName || 'Tên pháp nhân'}</b>
          <ul>
            <li><MapPin size={14} aria-hidden="true" />{co.address || <i>Chưa có địa chỉ</i>}</li>
            <li><Phone size={14} aria-hidden="true" />{draft.phone || <i>Chưa có hotline</i>}</li>
            <li><Mail size={14} aria-hidden="true" />{draft.email || <i>Chưa có email</i>}</li>
            <li><Clock size={14} aria-hidden="true" />{co.hours || <i>Chưa có giờ làm việc</i>}</li>
          </ul>
          <div className="st-preview__socials">
            {ch.socials.map(s => <span key={s.key} className={`st-soc st-soc--${s.key}`} title={s.name}>{SOCIAL_MARK[s.key] || s.name[0]}</span>)}
          </div>
        </div>
        <Link className="st-jump" href="/admin/cai-dat/?tab=mang-xa-hoi">
          <Building2 size={16} aria-hidden="true" />
          <span><b>Kênh liên hệ & mạng xã hội</b><small>Zalo, Messenger, Facebook, TikTok, YouTube…</small></span>
          <span aria-hidden="true">→</span>
        </Link>
      </aside>
    </div>
  );
}

export const SOCIAL_MARK: Record<string, string> = { facebook: 'f', tiktok: '♪', youtube: '▶', zalo: 'Z', linkedin: 'in', x: 'X', instagram: '◎', messenger: 'm' };

/* ------------------------------------------------------------ SEO & chuyển hướng */
type SeoView = 'trang' | 'kiem-tra' | 'chuyen-huong';

export function SeoHub({ pages, check, redirects }: { pages: ReactNode; check: ReactNode; redirects: ReactNode }) {
  const [param, setParam] = useQueryParam('view');
  const view: SeoView = param === 'kiem-tra' || param === 'chuyen-huong' ? param : 'trang';
  const opts: [SeoView, ReactNode, string, string][] = [
    ['trang', <Search key="i" size={16} aria-hidden="true" />, 'SEO từng trang', 'Tiêu đề, mô tả, ảnh chia sẻ'],
    ['kiem-tra', <FileSearch key="i" size={16} aria-hidden="true" />, 'Kiểm tra SEO', 'Trang còn thiếu mô tả, ảnh, tiêu đề'],
    ['chuyen-huong', <ArrowRightLeft key="i" size={16} aria-hidden="true" />, 'Chuyển hướng 301', 'Giữ link cũ khi đổi đường dẫn']
  ];
  return (
    <div className="tw">
      <div className="tw-seg tw-seg--3" role="tablist" aria-label="SEO & chuyển hướng">
        {opts.map(([k, icon, label, hint]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? 'is-on' : ''} onClick={() => setParam(k === 'trang' ? '' : k)}>
            <span className="tw-seg__ic">{icon}</span>
            <span><b>{label}</b><small>{hint}</small></span>
          </button>
        ))}
      </div>
      <div role="tabpanel">{view === 'kiem-tra' ? check : view === 'chuyen-huong' ? redirects : pages}</div>
    </div>
  );
}

/** Mã tab cũ → tab mới (giữ bookmark và liên kết cũ). */
export const LEGACY_SETTING_TABS: Record<string, string> = {
  'lien-he': 'tab=nhan-dien',
  'kiem-tra': 'tab=seo&view=kiem-tra',
  'chuyen-huong': 'tab=seo&view=chuyen-huong',
  'tich-hop': 'tab=theo-doi'
};
