/*
 * Trang /hinh-anh-video/ — thư viện Hình ảnh & Video của DANAVA.
 * Lưu ở SiteData.media (trường cấp cao nhất riêng, như careers/footer: bản build cũ bỏ qua và giữ nguyên).
 * Sửa trong Quản trị → Website → Trang → Hình ảnh & Video.
 *
 * Chỉ dùng ảnh/video thật của DANAVA. Ảnh mặc định: văn phòng, các dự án sự kiện trong Profile 2026
 * (public/assets/profile) và ảnh workshop từ các bài hoạt động cũ trên danava.com.vn (public/assets/verified).
 * Video: chỉ lưu link (YouTube / Facebook / TikTok), trang nhúng trình phát của nền tảng khi người xem bấm.
 * Hết video đang bật → trang hiện lời mời xem kênh YouTube.
 */

/** Nhóm ảnh (thứ tự = thứ tự trên trang). */
export const MEDIA_ALBUMS = [
  { value: 'van-phong', label: 'Văn phòng' },
  { value: 'su-kien', label: 'Sự kiện' },
  { value: 'workshop', label: 'Workshop & cộng đồng' }
] as const;
export type MediaAlbum = (typeof MEDIA_ALBUMS)[number]['value'];

export type MediaVideo = {
  title: string;
  /** Dòng nhỏ phía trên tiêu đề (địa điểm / chương trình) */
  place: string;
  /** Link video YouTube (watch, youtu.be, shorts), Facebook (videos, reel, fb.watch) hoặc TikTok (@tên/video/…) */
  url: string;
  /** Ảnh bìa riêng (trống = ảnh bìa của YouTube; Facebook/TikTok hiện thẻ màu) */
  cover: string;
  /** Liên kết "Xem dự án" (tùy chọn) */
  link: string;
  visible: boolean;
};
export type MediaPhoto = { image: string; caption: string; alt: string; album: string; focus: string; link: string; visible: boolean };

const PF = '/assets/profile/';
const video = (title: string, place: string, url: string, link = ''): MediaVideo => ({ title, place, url, cover: '', link, visible: true });
const photo = (image: string, album: MediaAlbum, caption: string, alt: string, link = ''): MediaPhoto => ({ image, caption, alt, album, focus: '', link, visible: true });

export const MEDIA = {
  visible: true,
  kicker: 'Hình ảnh & Video',
  title: 'Khoảnh khắc *cùng DANAVA*',
  lead: 'Văn phòng nơi đội ngũ làm việc mỗi ngày, những sự kiện DANAVA thi công và điều phối, cùng các buổi workshop cộng đồng wellness tại Đà Nẵng.',
  videoTitle: 'Video',
  videoLead: 'Những thước phim ngắn từ sự kiện, workshop và hậu trường DANAVA.',
  videoEmpty: 'Video đang được cập nhật. Trong lúc chờ, mời bạn xem kênh YouTube của DANAVA.',
  /** Chọn từ kênh YouTube @danavasolutions, Fanpage DANAVA Studio và TikTok @tanthanhdanava (10/12/2026). Danh sách đầy đủ: docs/video-links.md */
  videos: [
    video('Tổ chức sự kiện', 'DANAVA Solutions', 'https://www.youtube.com/shorts/StOB3ZhNu5E', '/giai-phap/su-kien-truyen-thong/'),
    video('Yoga Workshop “Trị liệu cổ vai gáy”', 'Workshop Cột sống là cuộc sống', 'https://www.youtube.com/shorts/OUDbjwTMgWA'),
    video('Ứng dụng A.I trong Yoga tại Cần Thơ', 'Yoga Club Vietnam · GLG', 'https://www.tiktok.com/@tanthanhdanava/video/7458916807189990663'),
    video('Yoga Workshop cùng Yoga Club Vietnam', 'Đơn vị tổ chức: DANAVA', 'https://www.youtube.com/shorts/tZuu9ywLOYs'),
    video('Khóa đào tạo HLV Aerobic K1', 'Kim Như Quỳnh Aerobic', 'https://www.youtube.com/shorts/POGbRoaVkQ8'),
    video('Từ khu check-in đến sàn tập: triển khai DANAVA Studio', 'Hariver Gym', 'https://www.facebook.com/reel/1477356951034988'),
    video('Hariver Gym số hóa những quy trình diễn ra mỗi ngày', 'Hariver Gym', 'https://www.youtube.com/shorts/a8RBHO5JriM'),
    video('GLG Yoga School: quản lý gọn hơn để tập trung cho học viên', 'GLG Yoga School', 'https://www.youtube.com/shorts/-1snQO8jZGM'),
    video('Fuji Swimming Club: quản lý hội viên và ca bơi', 'Fuji Swimming Club', 'https://www.youtube.com/shorts/QgoesG-vcfM'),
    video('Quay phim, chụp hình', 'DANAVA Solutions', 'https://www.youtube.com/shorts/1mHUxIj6bAc'),
    video('Thiết kế website', 'DANAVA Solutions', 'https://www.youtube.com/shorts/HYVEVYis1Tk', '/giai-phap/thiet-ke-website/'),
    video('Marketing tổng thể', 'DANAVA Solutions', 'https://www.youtube.com/shorts/99m1h0l8aaU')
  ] as MediaVideo[],
  photos: [
    photo('/assets/about/office.webp', 'van-phong', 'Phòng họp tại văn phòng DANAVA, Đà Nẵng', 'Phòng họp tại văn phòng DANAVA Đà Nẵng với bàn họp và màn hình trình chiếu'),
    photo(`${PF}who-gala.webp`, 'su-kien', 'Gala tri ân khách hàng', 'Hệ thống ánh sáng và màn hình trên sân khấu gala'),
    photo(`${PF}pnj-2.webp`, 'su-kien', 'Kick-off PNJ · Aeon Mall Huế', 'Khán giả theo dõi chương trình kick-off PNJ tại Aeon Mall Huế'),
    photo(`${PF}pnj-1.webp`, 'su-kien', 'Không gian kick-off PNJ', 'Không gian sự kiện được chuẩn bị tại Aeon Mall Huế'),
    photo(`${PF}lutech-2.webp`, 'su-kien', 'LUTECH · Tap to TOP', 'Người tham gia chương trình LUTECH trên sân khấu'),
    photo(`${PF}lutech-4.webp`, 'su-kien', 'Year End Party LUTECH', 'Toàn cảnh Year End Party của LUTECH'),
    photo(`${PF}highlands-1.webp`, 'su-kien', 'Đêm Trăng Rằm · Highlands', 'Trang trí không gian Đêm Trăng Rằm tại Highlands'),
    photo(`${PF}waterrun-1.webp`, 'su-kien', 'Water Run · Revive', 'Hội thi Water Run Revive tại Công viên Biển Đông'),
    photo(`${PF}ariyana-booth.webp`, 'su-kien', 'Booth sự kiện · Ariyana', 'Booth sự kiện tại Ariyana'),
    photo(`${PF}ariyana-build.webp`, 'su-kien', 'Thi công booth tại Ariyana', 'Đội thi công lắp dựng booth tại Ariyana'),
    photo(`${PF}everlastify-2.webp`, 'su-kien', 'EVERLASTIFY · Hello Summer', 'Trang trí thương hiệu EVERLASTIFY'),
    photo(`${PF}set-stage.webp`, 'su-kien', 'Đạo cụ phim trường · Nhà hát Trưng Vương', 'Sân khấu và đạo cụ phim trường tại Nhà hát Trưng Vương'),
    photo(`${PF}cbd-1.webp`, 'su-kien', 'CBD · Team building', 'Chương trình team building của CBD'),
    photo('/assets/verified/post-13591.webp', 'workshop', 'Soundbath Live Concert 2024', 'Người tham gia chụp ảnh chung tại Soundbath Live Concert 2024'),
    photo('/assets/legacy/event-group.webp', 'workshop', 'Chia sẻ tại Soundbath Live Concert 2024', 'Các diễn giả chia sẻ tại Soundbath Live Concert 2024 ở Đà Nẵng'),
    photo('/assets/verified/post-13491.webp', 'workshop', 'Yoga Workshop', 'Người tham gia Yoga Workshop chụp ảnh chung'),
    photo('/assets/verified/post-13468.webp', 'workshop', 'Workshop “Cột sống là cuộc sống”', 'Người tham gia workshop Cột sống là cuộc sống chụp ảnh chung'),
    photo('/assets/verified/post-13493.webp', 'workshop', 'Workshop “Thiền Trà”', 'Không gian workshop Thiền Trà của DANAVA')
  ] as MediaPhoto[]
};
export type MediaBlock = typeof MEDIA;

/** Mẫu cấu trúc (mọi danh sách có một phần tử) để kiểm tra dữ liệu lưu và tạo mục mới trong Quản trị. */
export const MEDIA_SAMPLE: MediaBlock = {
  ...MEDIA,
  videos: [{ title: '', place: '', url: '', cover: '', link: '', visible: true }]
};

export const MEDIA_MAX_PHOTOS = 200;
export const MEDIA_MAX_VIDEOS = 40;

const YT_ID = /^[A-Za-z0-9_-]{11}$/;
/** Mã video YouTube từ link watch / youtu.be / shorts / embed; '' nếu không phải link YouTube. */
export function youtubeId(url: string): string {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return ''; }
  if (u.protocol !== 'https:') return '';
  const host = u.hostname.replace(/^(www|m)\./, '');
  let id = '';
  if (host === 'youtu.be') id = u.pathname.slice(1).split('/')[0];
  else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const m = u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/);
    id = m ? m[1] : u.pathname === '/watch' ? u.searchParams.get('v') || '' : '';
  }
  return YT_ID.test(id) ? id : '';
}
/** Video dọc (YouTube Shorts) hiện khung 9:16. */
export const isShort = (url: string) => /youtube\.com\/shorts\//i.test(url);

export type VideoPlatform = 'youtube' | 'facebook' | 'tiktok';
export type VideoSource = {
  platform: VideoPlatform;
  /** Mã video trên nền tảng */
  id: string;
  /** Trình phát nhúng chính thức (chỉ tải khi người xem bấm) */
  embed: string;
  /** Link mở trên nền tảng gốc */
  watch: string;
  /** Video dọc 9:16 (Shorts, Reels, TikTok) */
  vertical: boolean;
  /** Ảnh bìa công khai của nền tảng ('' = không có, dùng ảnh bìa riêng hoặc thẻ màu) */
  thumb: string;
};

/**
 * Nhận link video YouTube / Facebook / TikTok → cách nhúng. '' nếu không nhận ra.
 * Không tải video về máy chủ: trang chỉ nhúng trình phát của chính nền tảng đó.
 */
export function videoSource(url: string): VideoSource | null {
  let u: URL;
  try { u = new URL(url.trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.toLowerCase().replace(/^(www|m|web|mbasic)\./, '');
  const yt = youtubeId(url);
  if (yt) {
    return { platform: 'youtube', id: yt, embed: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1`, watch: isShort(url) ? `https://www.youtube.com/shorts/${yt}` : `https://www.youtube.com/watch?v=${yt}`, vertical: isShort(url), thumb: `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` };
  }
  if (host === 'tiktok.com') {
    const m = u.pathname.match(/^\/@([A-Za-z0-9._]{1,40})\/video\/(\d{8,25})\/?$/);
    if (!m) return null;
    return { platform: 'tiktok', id: m[2], embed: `https://www.tiktok.com/player/v1/${m[2]}?autoplay=1&rel=0`, watch: `https://www.tiktok.com/@${m[1]}/video/${m[2]}`, vertical: true, thumb: '' };
  }
  if (host === 'facebook.com' || host === 'fb.watch') {
    let id = '', vertical = false, watch = '';
    if (host === 'fb.watch') { id = u.pathname.split('/')[1] || ''; if (!/^[A-Za-z0-9_-]{4,30}$/.test(id)) return null; watch = `https://fb.watch/${id}/`; }
    else {
      const reel = u.pathname.match(/^\/reel\/(\d{5,25})\/?$/);
      const page = u.pathname.match(/^\/([A-Za-z0-9.]{1,80})\/videos\/(?:[^/]+\/)?(\d{5,25})\/?$/);
      const w = u.pathname.replace(/\/$/, '') === '/watch' ? u.searchParams.get('v') || '' : '';
      if (reel) { id = reel[1]; vertical = true; watch = `https://www.facebook.com/reel/${id}`; }
      else if (page) { id = page[2]; watch = `https://www.facebook.com/${page[1]}/videos/${id}/`; }
      else if (/^\d{5,25}$/.test(w)) { id = w; watch = `https://www.facebook.com/watch/?v=${id}`; }
      else return null;
    }
    return { platform: 'facebook', id, embed: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(watch)}&show_text=false&autoplay=true`, watch, vertical, thumb: '' };
  }
  return null;
}
export const PLATFORM_NAMES: Record<VideoPlatform, string> = { youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok' };

const IMAGE = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$/;
const LINK = /^(\/(?!\/)[^\s"'<>]*|https:\/\/[^\s"'<>]+)$/;
const FOCUS = ['', 'top', 'bottom', 'left', 'right'];

/** Câu báo lỗi cho quản trị viên, '' khi hợp lệ (cấu trúc đã được kiểm tra ở lib/blocks.ts). */
export function mediaError(v: MediaBlock | undefined): string {
  if (!v) return '';
  if (!Array.isArray(v.photos) || !Array.isArray(v.videos)) return 'Hình ảnh & Video: cấu trúc không hợp lệ.';
  if (v.photos.length > MEDIA_MAX_PHOTOS) return `Hình ảnh & Video: tối đa ${MEDIA_MAX_PHOTOS} ảnh.`;
  if (v.videos.length > MEDIA_MAX_VIDEOS) return `Hình ảnh & Video: tối đa ${MEDIA_MAX_VIDEOS} video.`;
  const albums = MEDIA_ALBUMS.map(a => a.value as string);
  for (const [i, p] of v.photos.entries()) {
    const name = `ảnh ${i + 1}${p.caption ? ` (“${p.caption.slice(0, 40)}”)` : ''}`;
    if (p.image && !IMAGE.test(p.image)) return `Hình ảnh & Video, ${name}: chọn ảnh từ Thư viện ảnh của website.`;
    if (p.visible && !p.image) return `Hình ảnh & Video, ${name}: chưa chọn ảnh (hoặc tắt "Hiển thị").`;
    if (!albums.includes(p.album)) return `Hình ảnh & Video, ${name}: chọn nhóm ảnh.`;
    if (!FOCUS.includes(p.focus)) return `Hình ảnh & Video, ${name}: vị trí giữ khi cắt ảnh không hợp lệ.`;
    if (p.link && !LINK.test(p.link)) return `Hình ảnh & Video, ${name}: đường dẫn phải dạng /trang/ hoặc https://…`;
  }
  for (const [i, x] of v.videos.entries()) {
    const name = `video ${i + 1}${x.title ? ` (“${x.title.slice(0, 40)}”)` : ''}`;
    if (x.url && !videoSource(x.url)) return `Hình ảnh & Video, ${name}: dán link của một video cụ thể trên YouTube (watch, youtu.be, shorts), Facebook (…/videos/…, /reel/…, fb.watch) hoặc TikTok (…/@tên/video/…).`;
    if (x.visible && !x.url) return `Hình ảnh & Video, ${name}: chưa có link video (hoặc tắt "Hiển thị").`;
    if (x.visible && !x.title.trim()) return `Hình ảnh & Video, ${name}: cần tiêu đề.`;
    if (x.cover && !IMAGE.test(x.cover)) return `Hình ảnh & Video, ${name}: ảnh bìa phải chọn từ Thư viện ảnh của website.`;
    if (x.link && !LINK.test(x.link)) return `Hình ảnh & Video, ${name}: đường dẫn phải dạng /trang/ hoặc https://…`;
  }
  return '';
}

/** Ảnh / video đang hiển thị, theo thứ tự quản trị viên sắp. */
export function visibleMedia(v: MediaBlock) {
  return {
    photos: v.photos.filter(p => p.visible && p.image),
    videos: v.videos.flatMap(x => { const src = x.visible ? videoSource(x.url) : null; return src ? [{ ...x, ...src }] : []; })
  };
}
