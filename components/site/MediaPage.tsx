/**
 * /hinh-anh-video/ — Hình ảnh & Video DANAVA (server component).
 * Dữ liệu: SiteData.media (lib/media-library.ts), sửa ở Quản trị → Website → Trang → Hình ảnh & Video.
 * Phần lọc nhóm, trình phát video và xem ảnh lớn chạy ở trình duyệt (MediaGallery).
 * CSS: app/(site)/site-media.css.
 */
import { block, pageCopy } from '@/lib/blocks';
import { MEDIA_ALBUMS, MEDIA_VIDEO_CATEGORIES, visibleMedia } from '@/lib/media-library';
import type { SiteData } from '@/lib/content';
import { Crumbs, CtaBand } from './ui';
import { ct } from './cms';
import { rich } from './rich';
import { MediaGallery, type GalleryText } from './MediaGallery';

export function MediaPage({ data }: { data: SiteData }) {
  const media = block(data, 'media');
  const { photos, videos } = visibleMedia(media);
  const company = block(data, 'company');
  const t = (k: string, def: string, label: string) => ct(data, `media.${k}`, def, label).v;
  const albums = MEDIA_ALBUMS.map(a => ({
    id: a.value,
    label: t(`album.${a.value}`, a.label, 'Tên nhóm ảnh'),
    filterLabel: t(`filter.album.${a.value}`, `Ảnh ${a.label.toLocaleLowerCase('vi')}`, 'Nút lọc nhóm ảnh'),
    count: photos.filter(p => p.album === a.value).length
  }));
  const categoriesInOrder = [...new Set(videos.map(video => video.category))];
  const videoGroups = categoriesInOrder.map(id => {
    const category = MEDIA_VIDEO_CATEGORIES.find(group => group.value === id)!;
    return {
      id: `video-${id}`,
      label: t(`video.category.${id}`, category.label, 'Tên nhóm video'),
      videos: videos.filter(video => video.category === id)
    };
  });
  const text: GalleryText = {
    all: t('filter.all', 'Tất cả', 'Bộ lọc'),
    video: t('filter.video', 'Video', 'Bộ lọc'),
    filterLabel: t('filter.label', 'Chọn nội dung thư viện', 'Nhãn bộ lọc (trình đọc màn hình)'),
    photoCount: t('count.photos', 'ảnh', 'Đơn vị đếm'),
    more: t('more', 'Xem thêm ảnh', 'Nút xem thêm'),
    allVideos: t('video.all', 'Tất cả video', 'Bộ lọc nhóm video'),
    videoFilterLabel: t('video.filter-label', 'Chọn nhóm video', 'Nhãn bộ lọc nhóm video'),
    openVideoGroup: t('video.open-group', 'Xem cả nhóm', 'Nút mở nhóm video'),
    moreVideos: t('video.more', 'Xem thêm video', 'Nút xem thêm video'),
    play: t('video.play', 'Xem video', 'Nút phát video'),
    close: t('viewer.close', 'Đóng', 'Nút đóng'),
    prev: t('viewer.prev', 'Ảnh trước', 'Nút ảnh trước'),
    next: t('viewer.next', 'Ảnh sau', 'Nút ảnh sau'),
    openOn: t('video.open-on', 'Mở trên', 'Liên kết mở video trên nền tảng gốc'),
    seeMore: t('link', 'Xem thêm', 'Liên kết của ảnh/video'),
    channel: t('video.channel', 'Xem kênh YouTube DANAVA', 'Liên kết kênh YouTube'),
    videoTitle: media.videoTitle,
    videoLead: media.videoLead,
    videoEmpty: media.videoEmpty
  };
  const copy = pageCopy(data, 'mac-dinh');

  return (
    <main id="main" className="md">
      <section className="md-hero" aria-labelledby="md-title">
        <div className="s-container">
          <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { href: '/about/', label: 'Về DANAVA' }, { label: 'Hình ảnh & Video' }]} />
          <div className="md-hero__grid">
            <div>
              <p className="md-kicker">{media.kicker}</p>
              <h1 className="md-title" id="md-title">{rich(media.title)}</h1>
              <p className="md-lead">{media.lead}</p>
            </div>
            <dl className="md-facts" data-n={videos.length ? 3 : 2}>
              <div><dt>{t('facts.photos', 'Hình ảnh', 'Nhãn số liệu')}</dt><dd>{photos.length}</dd></div>
              {videos.length > 0 && <div><dt>{t('facts.videos', 'Video', 'Nhãn số liệu')}</dt><dd>{videos.length}</dd></div>}
              <div><dt>{t('facts.albums', 'Nhóm ảnh', 'Nhãn số liệu')}</dt><dd>{albums.filter(a => a.count).length}</dd></div>
            </dl>
          </div>
          {photos.length > 0 && (
            <ul className="md-strip" aria-hidden="true">
              {photos.slice(0, 6).map((p, i) => <li key={p.image + i}><img src={p.image} alt="" style={p.focus ? { objectPosition: p.focus } : undefined} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" /></li>)}
            </ul>
          )}
        </div>
      </section>

      <MediaGallery photos={photos} videoGroups={videoGroups} albums={albums} text={text} channel={company.youtube} />

      <CtaBand data={data} cms={{ title: 'pages.mac-dinh.ctaTitle', lead: 'pages.mac-dinh.ctaLead' }} title={rich(copy.ctaTitle)} lead={copy.ctaLead}
        primary={{ href: '/lien-he/', label: 'Nhận tư vấn' }} secondary={{ href: '/giai-phap/su-kien-truyen-thong/', label: 'Dịch vụ sự kiện' }} />
    </main>
  );
}
