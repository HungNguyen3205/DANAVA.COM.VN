/** Mẫu website "Orbis Việt" — doanh nghiệp công nghệ & sản xuất B2B: 5 trang website + 5 màn hình quản trị CRM (app/demo/web/web-doanh-nghiep.css, .ws10). */
import { CorpSite } from './doanh-nghiep/site';
import { CorpAdmin } from './doanh-nghiep/admin';

export function WebDoanhNghiepDemo({ page }: { page: string }) {
  switch (page) {
    case 'quan-tri':
    case 'quan-tri/don':
    case 'quan-tri/khach-hang':
    case 'quan-tri/noi-dung':
    case 'quan-tri/cai-dat':
      return <CorpAdmin page={page} />;
    default:
      return <CorpSite page={page} />;
  }
}
