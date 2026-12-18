/**
 * Mẫu website "Sương Atelier" — local brand thời trang nữ kiểu tạp chí (app/demo/web/web-thoi-trang.css).
 * page: '' | 'gioi-thieu' | 'dich-vu' | 'tin-tuc' | 'lien-he' | 'quan-tri' | 'quan-tri/don' | 'quan-tri/khach-hang' | 'quan-tri/noi-dung' | 'quan-tri/cai-dat'
 */
import { FashionSite } from './thoi-trang/site';
import { FashionAdmin } from './thoi-trang/admin';

export function WebThoiTrangDemo({ page }: { page: string }) {
  return page.startsWith('quan-tri') ? <FashionAdmin page={page} /> : <FashionSite page={page} />;
}
