'use client';
/** Cài đặt website → Kênh liên hệ & mạng xã hội: nút liên hệ nổi (gọi, Zalo, Messenger) và mạng xã hội ở chân trang. */
import { MessageCircle, Share2 } from 'lucide-react';
import type { SiteData } from '@/lib/content';
import { block, withBlock } from '@/lib/blocks';
import { contactChannels, messengerFromPage } from '@/lib/contact-channels';
import { SOCIAL_MARK, StCard, StField } from './admin/SiteSettings';

export function ChannelsEditor({ draft, setDraft }: { draft: SiteData; setDraft: (d: SiteData) => void }) {
  const company = block(draft, 'company');
  const custom = block(draft, 'contact');
  const setCompany = (patch: Partial<typeof company>) => setDraft(withBlock(draft, 'company', { ...company, ...patch }));
  const setCustom = (patch: Partial<typeof custom>) => setDraft(withBlock(draft, 'contact', { ...custom, ...patch }));
  const result = contactChannels(draft);
  const derived = messengerFromPage(company.facebook);

  const buttons: { key: string; name: string; href: string; note?: string }[] = [
    { key: 'phone', name: 'Gọi hotline', href: result.tel, note: result.phone },
    { key: 'zalo', name: 'Zalo', href: result.zalo, note: custom.zalo ? undefined : 'Link Zalo mặc định của DANAVA' },
    { key: 'messenger', name: 'Messenger', href: result.messenger, note: !custom.messenger && derived ? 'Lấy theo Fanpage' : undefined }
  ];
  const socials: { key: string; name: string; href: string }[] = [
    ...['facebook', 'tiktok', 'youtube', 'linkedin', 'x'].map(k => {
      const s = result.socials.find(x => x.key === k);
      return { key: k, name: { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn', x: 'X' }[k] as string, href: s?.href || '' };
    }),
    { key: 'instagram', name: 'Instagram', href: result.instagram }
  ];

  return (
    <div className="st-layout">
      <div className="st-main">
        <StCard icon={<MessageCircle size={18} />} title="Nút liên hệ nổi"
          desc="Cột nút sát mép phải màn hình: máy tính ở góc dưới, điện thoại ở góc trên.">
          <div className="st-grid">
            <StField label="Hotline" type="tel" max={50} value={draft.phone} onChange={phone => setDraft({ ...draft, phone })}
              hint="Cùng số với mục Công ty & liên hệ." />
            <StField label="Link Zalo" value={custom.zalo} placeholder={result.zalo} onChange={v => setCustom({ zalo: v.trim() })}
              hint="Để trống = dùng Zalo OA mặc định của DANAVA." />
            <StField label="Link Messenger" value={custom.messenger} placeholder={derived || 'https://m.me/ten-fanpage'} onChange={v => setCustom({ messenger: v.trim() })} wide
              hint={result.messenger ? 'Để trống = lấy theo tên Fanpage Facebook.' : <span className="st-warn">Chưa có link nên nút Messenger đang ẩn. Fanpage không có tên người dùng thì dán link m.me.</span>} />
          </div>
        </StCard>

        <StCard icon={<Share2 size={18} />} title="Mạng xã hội ở chân trang" desc="Để trống kênh nào thì biểu tượng kênh đó không hiện.">
          <div className="st-grid">
            <StField label="Facebook (Fanpage)" value={company.facebook} placeholder="https://facebook.com/…" onChange={v => setCompany({ facebook: v.trim() })} />
            <StField label="TikTok" value={company.tiktok} placeholder="https://tiktok.com/@…" onChange={v => setCompany({ tiktok: v.trim() })} />
            <StField label="YouTube" value={company.youtube} placeholder="https://youtube.com/@…" onChange={v => setCompany({ youtube: v.trim() })} />
            <StField label="LinkedIn" value={custom.linkedin} placeholder="https://linkedin.com/company/…" onChange={v => setCustom({ linkedin: v.trim() })} />
            <StField label="X (Twitter)" value={custom.x} placeholder="https://x.com/…" onChange={v => setCustom({ x: v.trim() })} />
          </div>
        </StCard>
      </div>

      <aside className="st-aside">
        <div className="st-links">
          <h3>Đang hiển thị trên website</h3>
          <p>Bấm từng dòng để chắc chắn mở đúng tài khoản DANAVA trước khi xuất bản.</p>
          <span className="st-links__group">Nút nổi</span>
          {buttons.map(b => <LinkRow key={b.key} k={b.key} name={b.name} href={b.href} note={b.note} />)}
          <span className="st-links__group">Chân trang</span>
          {socials.map(s => <LinkRow key={s.key} k={s.key} name={s.name} href={s.href} />)}
        </div>
      </aside>
    </div>
  );
}

function LinkRow({ k, name, href, note }: { k: string; name: string; href: string; note?: string }) {
  const short = href.replace(/^(tel:|https?:\/\/(www\.)?)/, '').replace(/\/$/, '');
  const icon = <span className={`st-soc st-soc--${k}`} aria-hidden="true">{SOCIAL_MARK[k] || '☎'}</span>;
  return href ? (
    <a className="st-link" href={href} target={href.startsWith('tel:') ? undefined : '_blank'} rel="noopener noreferrer">
      {icon}
      <span className="st-link__txt"><b>{name}</b><small>{note || short}</small></span>
      <span className="st-pill is-on">Đang hiện</span>
    </a>
  ) : (
    <div className="st-link is-off">
      {icon}
      <span className="st-link__txt"><b>{name}</b><small>Chưa có link</small></span>
      <span className="st-pill">Đang ẩn</span>
    </div>
  );
}
