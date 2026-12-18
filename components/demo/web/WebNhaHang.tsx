/** Mẫu website nhà hàng "Sông Trăng" kèm quản trị (app/demo/web/web-nha-hang.css). page: '' | 'gioi-thieu' | 'dich-vu' | 'tin-tuc' | 'lien-he' | 'quan-tri' | 'quan-tri/…' */
import { NhaHangAdmin } from './nha-hang/admin';
import { NhaHangSite } from './nha-hang/site';

export function WebNhaHangDemo({ page }: { page: string }) {
  return page === 'quan-tri' || page.startsWith('quan-tri/') ? <NhaHangAdmin page={page} /> : <NhaHangSite page={page} />;
}
