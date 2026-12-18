/** Mẫu website "Nhịp Club" — câu lạc bộ gym + spa trị liệu nhiệt: 5 trang website + 5 màn hình quản trị (app/demo/web/web-gym-spa.css, .ws04). */
import { GymSpaSite } from './gym-spa/site';
import { GymSpaAdmin } from './gym-spa/admin';

export function WebGymSpaDemo({ page }: { page: string }) {
  return page.startsWith('quan-tri') ? <GymSpaAdmin page={page} /> : <GymSpaSite page={page} />;
}
