/**
 * /thu-vien/ — Thư viện Hình ảnh & Video DANAVA (server component; đường dẫn cũ /hinh-anh-video/ chuyển hướng 301).
 * Giao diện "bay bổng": nền trời pastel, ảnh polaroid lơ lửng, chữ nhấn serif nghiêng (Playfair, dùng chung với /webinar/).
 * Dữ liệu: SiteData.media (lib/media-library.ts), sửa ở Quản trị → Website → Trang → Hình ảnh & Video.
 * Phần lọc nhóm, trình phát video và xem ảnh lớn chạy ở trình duyệt (MediaGallery).
 * CSS: app/(site)/site-media.css.
 */
import { block, pageCopy } from '@/lib/blocks';
import { MEDIA_ALBUMS, MEDIA_VIDEO_CATEGORIES, visibleMedia } from '@/lib/media-library';
import type { SiteData } from '@/lib/content';
import { Crumbs, CtaBand } from './ui';
import { cmsBlock, cmsText, ct } from './cms';
import { rich } from './rich';
import { MediaGallery, MediaHeroStrip, type GalleryText } from './MediaGallery';
import { MediaPageMotion } from './MediaPageMotion';
import { webinarSerif } from '@/lib/webinar-font';

export function MediaPage({ data }: { data: SiteData }) {
  const media = block(data, 'media');
  const { photos, videos } = visibleMedia(media);
  const company = block(data, 'company');
  const t = (k: string, def: string, label: string) => ct(data, `media.${k}`, def, label);
  const albums = MEDIA_ALBUMS.map(a => {
    const label = t(`album.${a.value}`, a.label, 'Tên nhóm ảnh');
    const filter = t(`filter.album.${a.value}`, `Ảnh ${a.label.toLocaleLowerCase('vi')}`, 'Nút lọc nhóm ảnh');
    return {
      id: a.value,
      label: label.v,
      labelCms: label.a,
      filterLabel: filter.v,
      filterCms: filter.a,
      count: photos.filter(p => p.album === a.value).length
    };
  });
  const categoriesInOrder = [...new Set(videos.map(video => video.category))];
  const videoGroups = categoriesInOrder.map(id => {
    const category = MEDIA_VIDEO_CATEGORIES.find(group => group.value === id)!;
    const label = t(`video.category.${id}`, category.label, 'Tên nhóm video');
    return {
      id: `video-${id}`,
      label: label.v,
      labelCms: label.a,
      videos: videos.filter(video => video.category === id)
    };
  });
  const fVideo = t('filter.video', 'Video', 'Bộ lọc: Video');
  const fPhoto = t('filter.photo', 'Ảnh', 'Bộ lọc: Ảnh');
  const fAllVideos = t('video.all', 'Tất cả video', 'Bộ lọc nhóm video');
  const fAllPhotos = t('photo.all', 'Tất cả ảnh', 'Bộ lọc nhóm ảnh');
  const fChannel = t('video.channel', 'Xem kênh YouTube DANAVA', 'Liên kết kênh YouTube');
  const factsPhotos = t('facts.photos', 'Hình ảnh', 'Nhãn số liệu');
  const factsVideos = t('facts.videos', 'Video', 'Nhãn số liệu');
  const factsAlbums = t('facts.albums', 'Nhóm ảnh', 'Nhãn số liệu');
  const text: GalleryText = {
    video: fVideo.v,
    videoCms: fVideo.a,
    photo: fPhoto.v,
    photoCms: fPhoto.a,
    filterLabel: t('filter.label', 'Chọn nội dung thư viện', 'Nhãn bộ lọc (trình đọc màn hình)').v,
    photoCount: t('count.photos', 'ảnh', 'Đơn vị đếm').v,
    more: t('more', 'Xem thêm ảnh', 'Nút xem thêm').v,
    allPhotos: fAllPhotos.v,
    allPhotosCms: fAllPhotos.a,
    allVideos: fAllVideos.v,
    allVideosCms: fAllVideos.a,
    videoFilterLabel: t('video.filter-label', 'Chọn nhóm video', 'Nhãn bộ lọc nhóm video').v,
    openVideoGroup: t('video.open-group', 'Xem cả nhóm', 'Nút mở nhóm video').v,
    moreVideos: t('video.more', 'Xem thêm video', 'Nút xem thêm video').v,
    play: t('video.play', 'Xem video', 'Nút phát video').v,
    close: t('viewer.close', 'Đóng', 'Nút đóng').v,
    prev: t('viewer.prev', 'Ảnh trước', 'Nút ảnh trước').v,
    next: t('viewer.next', 'Ảnh sau', 'Nút ảnh sau').v,
    openOn: t('video.open-on', 'Mở trên', 'Liên kết mở video trên nền tảng gốc').v,
    seeMore: t('link', 'Xem thêm', 'Liên kết của ảnh/video').v,
    channel: fChannel.v,
    channelCms: fChannel.a,
    videoTitle: media.videoTitle,
    videoLead: media.videoLead,
    videoEmpty: media.videoEmpty
  };
  const copy = pageCopy(data, 'mac-dinh');
  const ribbon = [...new Set([...videoGroups.map(g => g.label), ...albums.filter(a => a.count).map(a => a.label)])];

  return (
    <main id="main" className={`md ${webinarSerif.variable}`}>
      <MediaPageMotion />
      <section className="md-hero" aria-labelledby="md-title" {...cmsBlock('Đầu trang Hình ảnh & Video', 'media-hero', { panel: 'page:noi-dung' })}>
        <div className="s-container">
          <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { href: '/about/', label: 'Về DANAVA' }, { label: 'Hình ảnh & Video' }]} />
          <div className="md-hero__grid">
            <div className="md-hero__copy">
              <p className="md-kicker" {...cmsText('block.media.kicker', 'Dòng chữ nhỏ phía trên')}>{media.kicker}</p>
              <h1 className="md-title" id="md-title" {...cmsText('block.media.title', 'Tiêu đề trang', { rich: true })}>{rich(media.title)}</h1>
              <p className="md-lead" {...cmsText('block.media.lead', 'Câu dẫn đầu trang', { multiline: true })}>{media.lead}</p>
              <dl className="md-facts" data-n={videos.length ? 3 : 2}>
                <div><dt {...factsPhotos.a}>{factsPhotos.v}</dt><dd>{photos.length}</dd></div>
                {videos.length > 0 && <div><dt {...factsVideos.a}>{factsVideos.v}</dt><dd>{videos.length}</dd></div>}
                <div><dt {...factsAlbums.a}>{factsAlbums.v}</dt><dd>{albums.filter(a => a.count).length}</dd></div>
              </dl>
              <div className="md-hero__cta">
                {videos.length > 0 && <a className="md-btn" href="#video">Xem video <span aria-hidden="true">↓</span></a>}
                {photos.length > 0 && <a className="md-btn md-btn--ghost" href="#anh">Xem ảnh</a>}
              </div>
            </div>
            {photos.length > 0 && <MediaHeroStrip photos={photos} />}
          </div>
        </div>
      </section>

      {/* Dải chữ chạy: tên các nhóm video / ảnh đang có */}
      {ribbon.length > 0 && (
        <div className="md-ribbon" aria-hidden="true">
          <div className="md-ribbon__track">
            {[0, 1].map(k => <p key={k}>{ribbon.map(x => <span key={x}>{x}<i>✦</i></span>)}</p>)}
          </div>
        </div>
      )}

      <MediaGallery photos={photos} videoGroups={videoGroups} albums={albums} text={text} channel={company.youtube} />

      <CtaBand data={data} cms={{ title: 'pages.mac-dinh.ctaTitle', lead: 'pages.mac-dinh.ctaLead' }} title={rich(copy.ctaTitle)} lead={copy.ctaLead}
        primary={{ href: '/lien-he/', label: 'Nhận tư vấn' }} secondary={{ href: '/giai-phap/su-kien-truyen-thong/', label: 'Dịch vụ sự kiện' }} />
    </main>
  );
}
