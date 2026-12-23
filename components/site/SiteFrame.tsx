import type { ReactNode } from 'react';
import { Header, Footer, MobileBar } from '../Shell';
import { ContactDock } from './ContactDock';
import { NewsDock } from './NewsDock';
import { block } from '@/lib/blocks';
import { newsRows } from '@/lib/news-dock';
import { AnnaProvider } from './anna/AnnaProvider';
import { AnnaLauncher } from './anna/AnnaEntry';
import { CmsStyles } from './CmsStyles';
import { NavSkeleton } from './NavSkeleton';
import { ct } from './cms';
import { getSiteContent } from '@/lib/database';
import { LocaleLinks } from './LangSwitch';
import { webinarSettings } from '@/lib/webinar-db';

/** Khung chung của website công khai: skip link, header, nội dung, footer. */
/** Khung chung (máy chủ): tự đọc dữ liệu trang vì layout được render song song với layout gốc (không chờ kho của yêu cầu). */
export async function SiteFrame({ children }: { children: ReactNode }) {
  const [{ data }, webinar] = await Promise.all([getSiteContent(), webinarSettings()]);
  const skip = ct(data, 'shared.skip', 'Đến nội dung chính', 'Liên kết bỏ qua menu (bàn phím)', { scope: 'global' });
  const news = block(data, 'news');
  const nd = (k: string, def: string, label: string) => ct(data, `newsdock.${k}`, def, label, { scope: 'global' }).v;
  return (
    <div className="s-app">
      <div className="s-blobs" aria-hidden="true"><span /><span /><span /></div>
      <a className="s-skip" href="#main" data-lang-keep><span {...skip.a}>{skip.v}</span></a>
      <AnnaProvider>
        <Header webinar={webinar.enabled} />
        {children}
        <Footer />
        <MobileBar />
        <ContactDock />
        {news.enabled && (
          <NewsDock rows={newsRows(news, data)} label={news.label} heading={news.heading} allLabel={news.allLabel} allHref={news.allHref}
            kinds={{ 'su-kien': nd('kind.su-kien', 'Sự kiện', 'Nhãn loại tin: sự kiện'), 'tin-tuc': nd('kind.tin-tuc', 'Tin tức', 'Nhãn loại tin: tin tức'), 'uu-dai': nd('kind.uu-dai', 'Ưu đãi', 'Nhãn loại tin: ưu đãi') }}
            openLabel={nd('open', 'Mở DANAVA NEWS: sự kiện, tin tức và ưu đãi', 'Nhãn đọc màn hình: mở bảng tin')} closeLabel={nd('close', 'Đóng bảng tin', 'Nhãn đọc màn hình: đóng bảng tin')} />
        )}
        <AnnaLauncher />
        <CmsStyles />
        <LocaleLinks />
        <NavSkeleton />
      </AnnaProvider>
    </div>
  );
}
