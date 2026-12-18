/** Mẫu website "Lam An Clinic" — phòng khám đa khoa: 5 trang website + 5 màn hình quản trị (app/demo/web/web-phong-kham.css, .ws03). */
import { ClinicSite } from './phong-kham/site';
import { ClinicAdmin } from './phong-kham/admin';

export function WebPhongKhamDemo({ page }: { page: string }) {
  return page.startsWith('quan-tri') ? <ClinicAdmin page={page} /> : <ClinicSite page={page} />;
}
