/** Trang Hình ảnh & Video (/hinh-anh-video/): dữ liệu SiteData.media (lib/media-library.ts). */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { initial, validateContent, contentError } from '../lib/content.ts';
import { normalizeContent } from '../lib/content-defaults.ts';
import { block, withBlock } from '../lib/blocks.ts';
import { publicContent } from '../lib/site-queries.ts';
import { MEDIA, MEDIA_ALBUMS, MEDIA_SAMPLE, MEDIA_VIDEO_CATEGORIES, mediaError, visibleMedia, youtubeId, isShort, videoSource } from '../lib/media-library.ts';

const base = () => normalizeContent(structuredClone(initial));
const video = (patch = {}) => ({ ...MEDIA_SAMPLE.videos[0], title: 'Hậu trường sự kiện', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ...patch });

test('hình ảnh & video: mặc định chỉ ảnh, video thật của DANAVA', () => {
  const m = block(structuredClone(initial), 'media');
  assert.ok(m.videos.length >= 6 && m.videos.every(v => videoSource(v.url) && v.title.trim()));
  assert.ok(m.photos.length >= 10);
  for (const p of m.photos) {
    assert.ok(fs.existsSync(`public${p.image}`), p.image);
    assert.ok(MEDIA_ALBUMS.some(a => a.value === p.album), p.album);
    assert.ok(p.alt.trim() && p.caption.trim());
  }
  for (const a of MEDIA_ALBUMS) assert.ok(m.photos.some(p => p.album === a.value), `nhóm ${a.value} có ảnh`);
  assert.equal(mediaError(MEDIA), '');
});

test('hình ảnh & video: lưu ở trường riêng, hợp lệ, giữ qua normalize, không gửi xuống trình duyệt', () => {
  const d = withBlock(base(), 'media', { ...MEDIA, videos: [video()] });
  assert.ok(d.media && !('media' in (d.extras || {})) && !('media' in (d.blocks || {})));
  assert.ok(validateContent(d), contentError(d) ?? '');
  assert.equal(normalizeContent(structuredClone(d)).media?.videos.length, 1);
  assert.equal(publicContent(d).media, undefined);
  assert.equal(block(d, 'media').videos[0].title, 'Hậu trường sự kiện');
});

test('hình ảnh & video: lưu được toàn bộ danh mục và cập nhật dữ liệu 12 video ban đầu', () => {
  const oldVideos = MEDIA.videos.slice(0, 12).map((v, i) => i === 0 ? { ...v, title: 'Tiêu đề đã sửa', visible: false } : v);
  const oldData = withBlock(structuredClone(initial), 'media', { ...MEDIA, videos: oldVideos });
  const updated = normalizeContent(oldData);
  const videos = block(updated, 'media').videos;
  assert.deepEqual(videos.slice(0, oldVideos.length), oldVideos);
  assert.ok(videos.length > 200);
  assert.equal(new Set(videos.map(v => `${videoSource(v.url)?.platform}:${videoSource(v.url)?.id}`)).size, videos.length);
  assert.ok(validateContent(updated), contentError(updated) ?? '');

  const afterRemoval = withBlock(updated, 'media', { ...MEDIA, videos: oldVideos });
  assert.deepEqual(block(normalizeContent(afterRemoval), 'media').videos, oldVideos);
});

test('nhóm video theo nội dung, giữ lựa chọn quản trị và nhận dữ liệu cũ', () => {
  const event = MEDIA.videos[0];
  const retro = { title: event.title, url: event.url, place: event.place, cover: event.cover, link: event.link, visible: event.visible };
  const studio = { ...MEDIA.videos[5], category: 'du-an' as const };
  const custom = video({ category: '' });
  const data = withBlock(base(), 'media', { ...MEDIA, videos: [retro, studio, custom] });
  assert.ok(validateContent(data), contentError(data) ?? '');
  assert.deepEqual(
    visibleMedia(block(normalizeContent(data), 'media')).videos.map(v => [v.url, v.category]),
    [[studio.url, 'du-an'], [retro.url, 'su-kien'], [custom.url, 'danava']]
  );
  assert.deepEqual(new Set(visibleMedia(MEDIA).videos.map(video => video.category)), new Set(MEDIA_VIDEO_CATEGORIES.map(group => group.value)));
  assert.ok(!validateContent(withBlock(base(), 'media', { ...MEDIA, videos: [video({ category: 'bad' })] })));
});

test('video mới hiện trước theo ngày đăng, mục thiếu ngày xuống cuối', () => {
  const studio = MEDIA.videos.find(v => v.url.includes('a8RBHO5JriM'))!;
  const old = MEDIA.videos.find(v => v.url.includes('StOB3ZhNu5E'))!;
  const undated = video();
  const edited = { ...old, title: 'Ngày do quản trị viên chỉnh', date: '2026-12-12' };
  const hidden = { ...studio, date: '2026-12-12', visible: false };
  const { videos } = visibleMedia({ ...MEDIA, videos: [undated, old, studio, edited, hidden] });
  assert.deepEqual(videos.map(v => v.title), [edited.title, studio.title, old.title, undated.title]);
  assert.deepEqual(videos.map(v => v.publishedAt), ['2026-12-12', '2026-10-10', '2023-05-15', '']);

  const allVideos = visibleMedia(MEDIA).videos;
  assert.ok(allVideos.every(v => v.publishedAt), 'mọi video mặc định đều có ngày đăng đã xác minh');
  for (let i = 1; i < allVideos.length; i++) {
    assert.ok(allVideos[i - 1].publishedAt >= allVideos[i].publishedAt, `${allVideos[i - 1].publishedAt} >= ${allVideos[i].publishedAt}`);
  }

  const data = withBlock(base(), 'media', { ...MEDIA, videos: [video({ date: '2026-02-30' })] });
  assert.match(contentError(data) ?? '', /ngày đăng không hợp lệ/);
});

test('hình ảnh & video: link YouTube', () => {
  assert.equal(youtubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://youtu.be/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://www.youtube.com/shorts/dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('https://m.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(youtubeId('http://youtu.be/dQw4w9WgXcQ'), '');
  assert.equal(youtubeId('https://evil.com/watch?v=dQw4w9WgXcQ'), '');
  assert.equal(youtubeId('javascript:alert(1)'), '');
  assert.ok(isShort('https://www.youtube.com/shorts/dQw4w9WgXcQ'));
  assert.ok(!isShort('https://youtu.be/dQw4w9WgXcQ'));
});

test('hình ảnh & video: từ chối dữ liệu sai', () => {
  const bad = (patch: Partial<typeof MEDIA>) => withBlock(base(), 'media', { ...MEDIA, ...patch });
  for (const d of [
    bad({ videos: [video({ url: 'https://vimeo.com/123' })] }),
    bad({ videos: [video({ url: 'https://www.tiktok.com/@tanthanhdanava' })] }),
    bad({ videos: [video({ url: 'https://www.facebook.com/DANAVAStudio' })] }),
    bad({ videos: [video({ title: '' })] }),
    bad({ videos: [video({ link: 'javascript:alert(1)' })] }),
    bad({ videos: [video({ cover: 'https://evil.com/a.webp' })] }),
    bad({ photos: [{ ...MEDIA.photos[0], image: 'https://evil.com/a.webp' }] }),
    bad({ photos: [{ ...MEDIA.photos[0], album: 'la' }] }),
    bad({ photos: [{ ...MEDIA.photos[0], link: '//evil.com' }] })
  ]) {
    assert.ok(!validateContent(d));
    assert.match(contentError(d) ?? '', /Hình ảnh & Video/);
  }
  // Video ẩn chưa điền xong vẫn lưu được (nháp)
  assert.ok(validateContent(bad({ videos: [video({ url: '', title: '', visible: false })] })));
});

test('hình ảnh & video: chỉ hiện mục đang bật', () => {
  const v = visibleMedia({ ...MEDIA, photos: [{ ...MEDIA.photos[0], visible: false }, MEDIA.photos[1]], videos: [video(), video({ visible: false }), video({ url: 'https://www.youtube.com/shorts/dQw4w9WgXcQ' })] });
  assert.equal(v.photos.length, 1);
  assert.deepEqual(v.videos.map(x => [x.platform, x.id, x.vertical]), [['youtube', 'dQw4w9WgXcQ', false], ['youtube', 'dQw4w9WgXcQ', true]]);
});

test('hình ảnh & video: link Facebook, TikTok chỉ nhúng trình phát của nền tảng', () => {
  const tt = videoSource('https://www.tiktok.com/@tanthanhdanava/video/7412345678901234567?is_from_webapp=1');
  assert.deepEqual([tt?.platform, tt?.id, tt?.vertical, tt?.embed], ['tiktok', '7412345678901234567', true, 'https://www.tiktok.com/player/v1/7412345678901234567?autoplay=1&rel=0']);
  const reel = videoSource('https://www.facebook.com/reel/1234567890123456/?s=ifu');
  assert.deepEqual([reel?.platform, reel?.id, reel?.vertical, reel?.watch], ['facebook', '1234567890123456', true, 'https://www.facebook.com/reel/1234567890123456']);
  assert.ok(reel!.embed.startsWith('https://www.facebook.com/plugins/video.php?href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1234567890123456'));
  const page = videoSource('https://www.facebook.com/DANAVAStudio/videos/987654321098765/');
  assert.deepEqual([page?.platform, page?.id, page?.vertical], ['facebook', '987654321098765', false]);
  assert.equal(videoSource('https://www.facebook.com/watch/?v=987654321098765')?.id, '987654321098765');
  assert.equal(videoSource('https://fb.watch/abcDEF123/')?.platform, 'facebook');
  assert.equal(videoSource('https://www.youtube.com/shorts/dQw4w9WgXcQ')?.vertical, true);
  for (const bad of ['https://www.tiktok.com/@tanthanhdanava', 'https://evil.com/reel/123456', 'http://www.facebook.com/reel/123456', 'https://www.facebook.com/DANAVAStudio', 'https://www.tiktok.com/@a/video/12"><script>'])
    assert.equal(videoSource(bad), null, bad);
  const d = withBlock(base(), 'media', { ...MEDIA, videos: [video({ url: 'https://www.tiktok.com/@tanthanhdanava/video/7412345678901234567' }), video({ url: 'https://www.facebook.com/reel/1234567890123456' })] });
  assert.ok(validateContent(d), contentError(d) ?? '');
});

test('hình ảnh & video: chỉnh trực tiếp (block.media.*) và giữ chỉ số gốc khi lọc/sắp xếp', async () => {
  const { readCms, writeCms } = await import('../lib/cms-paths.ts');
  assert.match(fs.readFileSync('components/adminNav.ts', 'utf8'), /slug:\s*'hinh-anh-video'/, 'có mục Hình ảnh & Video trong menu admin');

  let d = base();
  d = writeCms(d, 'block.media.title', 'Khoảnh khắc *mới*');
  d = writeCms(d, 'block.media.photos.0.caption', 'Phòng họp mới tại Đà Nẵng');
  d = writeCms(d, 'block.media.videos.0.title', 'Sự kiện mới');
  assert.equal(readCms(d, 'block.media.title'), 'Khoảnh khắc *mới*');
  assert.equal(readCms(d, 'block.media.photos.0.caption'), 'Phòng họp mới tại Đà Nẵng');
  assert.equal(readCms(d, 'block.media.videos.0.title'), 'Sự kiện mới');
  assert.ok(validateContent(d), contentError(d) ?? '');

  // Mục đầu bị ẩn → mục thứ hai vẫn giữ at = 1 để sửa đúng phần tử trong SiteData.media
  const m = block(d, 'media');
  const vis = visibleMedia({ ...m, photos: [{ ...m.photos[0], visible: false }, m.photos[1]] });
  assert.equal(vis.photos[0].at, 1);
});

test('hình ảnh & video: hỗ trợ video tải lên (.mp4, .webm, .mov) và tùy chọn hiện kích cỡ gốc', async () => {
  const { validVideoName } = await import('../lib/media-storage.ts');
  const mp4 = '/assets/uploads/11111111-2222-3333-4444-555555555555.mp4';
  const webm = '/assets/uploads/11111111-2222-3333-4444-555555555555.webm';
  const mov = '/assets/uploads/11111111-2222-3333-4444-555555555555.mov';

  assert.equal(validVideoName('11111111-2222-3333-4444-555555555555.mp4'), true);
  assert.equal(validVideoName('11111111-2222-3333-4444-555555555555.webm'), true);
  assert.equal(validVideoName('11111111-2222-3333-4444-555555555555.mov'), true);
  assert.equal(validVideoName('../11111111-2222-3333-4444-555555555555.mp4'), false);
  assert.equal(validVideoName('11111111-2222-3333-4444-555555555555.exe'), false);

  assert.deepEqual(videoSource(mp4), {
    platform: 'upload',
    id: '11111111-2222-3333-4444-555555555555.mp4',
    embed: mp4,
    watch: mp4,
    vertical: false,
    thumb: ''
  });
  assert.equal(videoSource(webm)?.platform, 'upload');
  assert.equal(videoSource(mov)?.platform, 'upload');
  assert.equal(videoSource('/assets/uploads/../secret.mp4'), null);
  assert.equal(videoSource('https://evil.com/video.mp4'), null);

  // Lưu được size: 'original' và 'ratio' cho cả ảnh lẫn video; từ chối giá trị lạ
  const okData = withBlock(base(), 'media', {
    ...MEDIA,
    photos: [
      { ...MEDIA.photos[0], size: 'original' as const },
      { ...MEDIA.photos[1], size: 'ratio' as const },
      MEDIA.photos[2]
    ],
    videos: [
      video({ url: mp4, title: 'Video gốc tải lên', size: 'original' }),
      video({ size: 'ratio' })
    ]
  });
  assert.ok(validateContent(okData), contentError(okData) ?? '');
  const vis = visibleMedia(block(okData, 'media'));
  assert.equal(vis.photos[0].size, 'original');
  assert.equal(vis.videos[0].size, 'original');
  assert.equal(vis.videos[0].platform, 'upload');

  const badPhotoSize = withBlock(base(), 'media', { ...MEDIA, photos: [{ ...MEDIA.photos[0], size: 'bad' as never }] });
  const badVideoSize = withBlock(base(), 'media', { ...MEDIA, videos: [video({ size: 'bad' as never })] });
  assert.equal(validateContent(badPhotoSize), false);
  assert.equal(validateContent(badVideoSize), false);
});
