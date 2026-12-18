/**
 * Mẫu website "Học viện Tinh Vân" — trung tâm đào tạo ngôn ngữ & kỹ năng, kèm trang quản trị ghi danh (app/demo/web/web-giao-duc.css).
 * page: '' | 'gioi-thieu' | 'dich-vu' | 'tin-tuc' | 'lien-he' | 'quan-tri' | 'quan-tri/don' | 'quan-tri/khach-hang' | 'quan-tri/noi-dung' | 'quan-tri/cai-dat'
 */
import { GiaoDucAdmin } from './giao-duc/Admin';
import { GiaoDucSite } from './giao-duc/Site';

export function WebGiaoDucDemo({ page }: { page: string }) {
  return page.startsWith('quan-tri') ? <GiaoDucAdmin page={page} /> : <GiaoDucSite page={page} />;
}
