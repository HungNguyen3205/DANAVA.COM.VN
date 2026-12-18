/** Mẫu website "Lam Ngọc Land" — chủ đầu tư BĐS hạng sang kèm trang quản trị (app/demo/web/web-bat-dong-san.css). page: '' | 'gioi-thieu' | … | 'quan-tri/cai-dat' */
import { About, Contact, Home, News, Projects, SiteShell } from './bat-dong-san/site';
import { Content, Customers, Dashboard, Deals, Settings } from './bat-dong-san/admin';

export function WebBatDongSanDemo({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri': return <Dashboard />;
    case 'quan-tri/don': return <Deals />;
    case 'quan-tri/khach-hang': return <Customers />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
  }
  const body = page === 'gioi-thieu' ? <About /> : page === 'dich-vu' ? <Projects /> : page === 'tin-tuc' ? <News /> : page === 'lien-he' ? <Contact /> : <Home />;
  return <SiteShell page={page}>{body}</SiteShell>;
}
