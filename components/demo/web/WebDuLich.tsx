/** Mẫu website "Mây Ngàn Travel" — công ty lữ hành kèm trang quản trị (app/demo/web/web-du-lich.css). page: '' | 'gioi-thieu' | … | 'quan-tri/cai-dat' */
import { About, Contact, Home, News, SiteShell, Tours } from './du-lich/site';
import { Bookings, Content, Customers, Dashboard, Settings } from './du-lich/admin';

export function WebDuLichDemo({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri': return <Dashboard />;
    case 'quan-tri/don': return <Bookings />;
    case 'quan-tri/khach-hang': return <Customers />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
  }
  const body = page === 'gioi-thieu' ? <About /> : page === 'dich-vu' ? <Tours /> : page === 'tin-tuc' ? <News /> : page === 'lien-he' ? <Contact /> : <Home />;
  return <SiteShell page={page}>{body}</SiteShell>;
}
