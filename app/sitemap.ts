import type { MetadataRoute } from 'next';
import { localePath } from '@/lib/i18n';
import { getSiteContent } from '@/lib/database';
import { siteURL, indexable } from '@/lib/seo';
import { DICH_VU } from '@/lib/dich-vu';
import { publishedTemplates, templateHref } from '@/lib/web-templates';
import { listWebinars, webinarSettings } from '@/lib/webinar-db';
import { mainWebinarLanding } from '@/lib/webinar-main';
import { liveCampaigns } from '@/lib/campaign-db';
import { showcaseCaseStudies, publishedProjects, publishedSubServices, subServiceHref, topicHasPage, topicHref, postsForTopic } from '@/lib/site-queries';

export const dynamic = 'force-dynamic';

const latest = (...dates: (string | undefined)[]) => dates.filter((d): d is string => !!d).sort().pop();

/**
 * Sitemap chỉ gồm URL canonical công khai, đã xuất bản và cho phép lập chỉ mục.
 * lastModified lấy từ dữ liệu (ngày đăng/cập nhật); trang không có ngày thì bỏ trống, không tự đặt ngày hiện tại.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexable) return [];
  const { data } = await getSiteContent();
  const entry = (path: string, lastModified?: string): MetadataRoute.Sitemap[number] => ({
    url: siteURL + path,
    ...(lastModified ? { lastModified } : {}),
    // Bản tiếng Anh / tiếng Nhật cùng trang (lib/i18n.ts)
    alternates: { languages: { vi: siteURL + path, en: siteURL + localePath(path, 'en'), ja: siteURL + localePath(path, 'ja') } }
  });
  const posts = data.posts.filter(p => p.published && !p.noindex && !p.canonical);
  const projects = publishedProjects(data);
  const topics = (data.topics || []).filter(t => topicHasPage(data, t));
  // Webinar: chỉ khi phân hệ đã bật, chỉ webinar đang hiện cho khách. Lỗi database không làm hỏng cả sitemap.
  // Landing webinar chính đang chạy → /webinar/* chỉ còn là đường chuyển hướng, không đưa vào sitemap
  const webinars = (await mainWebinarLanding()) ? [] : await webinarSettings().then(async st => (st.enabled ? (await listWebinars()).filter(w => w.live) : [])).catch(() => []);
  const campaigns = (await liveCampaigns().catch(() => [])).filter(c => !c.doc.seo.noindex && (!c.doc.seo.canonical || c.doc.seo.canonical === `/campaign/${c.slug}/` || c.doc.seo.canonical === `${siteURL}/campaign/${c.slug}/`));
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

  return [
    entry('/'),
    entry('/giai-phap/', latest(...data.services.map(s => s.updated))),
    ...data.services.map(s => entry(`/giai-phap/${s.slug}/`, s.updated)),
    ...publishedSubServices(data).map(s => entry(subServiceHref(data, s), s.updated)).filter(e => e.url !== siteURL),
    entry('/dich-vu/'),
    ...DICH_VU.map(s => entry(`/dich-vu/${s.slug}/`, s.updated)),
    entry('/he-sinh-thai/'),
    entry('/doi-tac/'),
    entry('/giai-phap/danava-go/'),
    entry('/giai-phap/hello-danava/'),
    entry('/giai-phap/redwell/'),
    entry('/giai-phap/tri-an/'),
    entry('/giai-phap/danava-work/'),
    // Gym & báo giá (trang riêng, không thuộc data.services)
    entry('/giai-phap/setup-van-hanh-phong-gym/'),
    entry('/bao-gia-setup-phong-gym/'),
    entry('/combo-phong-tap/'),
    entry('/bao-gia-landing-page/'),
    entry('/bao-gia-quay-video/'),
    entry('/bao-gia-dung-video/'),
    entry('/bao-gia-video-ai-yoga/'),
    entry('/thiet-bi-gym/'),
    entry('/bao-gia-web/'),
    entry('/bao-gia-web/tro-chuyen/'),
    entry('/mau-website/'),
    entry('/mau-landing-page/'),
    ...publishedTemplates(data).filter(t => t.kind === 'demo').map(t => entry(templateHref(t))),
    entry('/bao-gia-su-kien/'),
    entry('/du-an/', latest(...projects.map(p => p.updated))),
    ...projects.map(p => entry(`/du-an/${p.slug}/`, p.updated)),
    ...showcaseCaseStudies(data).map(x => entry(`/du-an/${x.slug}/`, x.updated)),
    // Landing page nội bộ đã xuất bản (liên kết ngoài không có trang trên website)
    ...(data.landings || []).filter(l => l.kind === 'internal' && l.status === 'published' && !l.noindex).map(l => entry(`/lp/${l.slug}/`, l.updated)),
    entry('/about/'),
    entry('/doi-ngu/'),
    ...data.staff.filter(p => p.visible).map(p => entry(`/doi-ngu/${p.id}/`)),
    entry('/blogs/', latest(...posts.map(p => p.updated || p.date))),
    ...topics.map(t => entry(topicHref(t), latest(...postsForTopic(data, t.id).map(p => p.updated || p.date)))),
    ...posts.map(p => entry(`/blogs/${p.slug}/`, p.updated || p.date || undefined)),
    ...(webinars.length ? [entry('/webinar/', new Date(Math.max(...webinars.map(w => w.updatedAt))).toISOString().slice(0, 10)), ...webinars.map(w => entry(`/webinar/${w.slug}/`, new Date(w.updatedAt).toISOString().slice(0, 10)))] : []),
    // Chiến dịch đang chạy (bản xuất bản, bỏ trang tự đặt noindex hoặc canonical sang trang khác)
    ...(campaigns.length ? [entry('/campaign/', day(Math.max(...campaigns.map(c => c.updatedAt)))), ...campaigns.map(c => entry(`/campaign/${c.slug}/`, day(c.updatedAt)))] : []),
    entry('/hinh-anh-video/'),
    entry('/tuyen-dung/'),
    entry('/lien-he/'),
    entry('/chinh-sach-rieng-tu/'),
    entry('/chinh-sach-dich-vu/')
  ];
}
