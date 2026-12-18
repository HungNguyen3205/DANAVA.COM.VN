/** Mẫu website studio nội thất "Hiên Mây Atelier" kèm quản trị (app/demo/web/web-noi-that.css). page: '' | 'gioi-thieu' | 'dich-vu' | 'tin-tuc' | 'lien-he' | 'quan-tri' | 'quan-tri/…' */
import { NoiThatAdmin } from './noi-that/admin';
import { NoiThatSite } from './noi-that/site';

export function WebNoiThatDemo({ page }: { page: string }) {
  switch (true) {
    case page === 'quan-tri' || page.startsWith('quan-tri/'): return <NoiThatAdmin page={page} />;
    default: return <NoiThatSite page={page} />;
  }
}
