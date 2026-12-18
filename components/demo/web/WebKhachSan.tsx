/** Mẫu website "Sương Đồi Retreat" — khu nghỉ dưỡng đồi thông Đà Lạt kèm trang quản trị (app/demo/web/web-khach-san.css). page: '' | 'gioi-thieu' | … | 'quan-tri/cai-dat' */
import { About, Contact, Home, News, Rooms, SiteShell } from './khach-san/site';
import { Bookings, Content, Customers, Dashboard, Settings } from './khach-san/admin';

export function WebKhachSanDemo({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri': return <Dashboard />;
    case 'quan-tri/don': return <Bookings />;
    case 'quan-tri/khach-hang': return <Customers />;
    case 'quan-tri/noi-dung': return <Content />;
    case 'quan-tri/cai-dat': return <Settings />;
  }
  const body = page === 'gioi-thieu' ? <About /> : page === 'dich-vu' ? <Rooms /> : page === 'tin-tuc' ? <News /> : page === 'lien-he' ? <Contact /> : <Home />;
  return <SiteShell page={page}>{body}</SiteShell>;
}
