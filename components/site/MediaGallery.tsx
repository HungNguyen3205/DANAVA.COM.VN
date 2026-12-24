'use client';
/**
 * Thư viện Hình ảnh & Video (/thu-vien/): bộ lọc nhóm, hàng video, lưới ảnh theo nhóm, xem ảnh lớn.
 * - Bộ lọc đồng bộ với #hash (#video, #video-studio, #van-phong, #su-kien, #workshop) để gửi link thẳng tới một nhóm.
 * - Video (YouTube / Facebook / TikTok) chỉ tải trình phát của nền tảng khi người xem bấm (click-to-load), không lưu video trên máy chủ.
 *   Riêng VideoReel có autoPlay (trang /webinar/): thẻ nằm trong màn hình tự chạy không tiếng, bấm vào để xem lớn có tiếng.
 *   Facebook chặn tự chạy khi nhúng nên các video đó xếp sau và giữ ảnh bìa.
 * - Xem ảnh lớn dùng <dialog>: Esc để đóng, ← → hoặc vuốt để chuyển ảnh.
 */
import { cloneElement, useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactElement, type ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, ChevronLeft, ChevronRight, Images, Maximize2, Play, X } from 'lucide-react';
import type { MediaPhoto, MediaVideo, MediaVideoCategory, VideoPlatform, VideoSource } from '@/lib/media-library';
import { cmsBlock, cmsImage, cmsText } from './cms';

type CmsAttrs = Record<`data-${string}`, string>;
export type GalleryText = {
  video: string; videoCms?: CmsAttrs; photo: string; photoCms?: CmsAttrs; filterLabel: string; photoCount: string; more: string; play: string; close: string; prev: string; next: string;
  openOn: string; seeMore: string; channel: string; channelCms?: CmsAttrs; videoTitle: string; videoLead: string; videoEmpty: string;
  allPhotos: string; allPhotosCms?: CmsAttrs; allVideos: string; allVideosCms?: CmsAttrs; videoFilterLabel: string; openVideoGroup: string; moreVideos: string;
};
type Photo = MediaPhoto & { at: number };
type Video = MediaVideo & VideoSource & { at: number; category: MediaVideoCategory; publishedAt: string };
type VideoGroup = { id: string; label: string; labelCms?: CmsAttrs; videos: Video[] };
type Album = { id: string; label: string; labelCms?: CmsAttrs; filterLabel: string; filterCms?: CmsAttrs; count: number };

const FIRST = 9;
const VIDEO_PREVIEW_WIDE = 4;
const VIDEO_PREVIEW_SHORT = 5;
const VIDEO_BATCH = 15;
const RAIL_MAX = 12;
const PLATFORM_NAMES: Record<VideoPlatform, string> = { youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok', upload: 'Video gốc' };
const isExternal = (href: string) => /^https:\/\//.test(href);
const MAX_TILT = 9;
function onTiltMove(e: ReactPointerEvent<HTMLElement>) {
  if (e.pointerType !== 'mouse') return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const px = (e.clientX - rect.left) / rect.width;
  const py = (e.clientY - rect.top) / rect.height;
  el.dataset.tilting = '1';
  el.style.setProperty('--rx', `${((0.5 - py) * 2 * MAX_TILT).toFixed(2)}deg`);
  el.style.setProperty('--ry', `${((px - 0.5) * 2 * MAX_TILT).toFixed(2)}deg`);
  el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
}
function onTiltLeave(e: ReactPointerEvent<HTMLElement>) {
  const el = e.currentTarget;
  delete el.dataset.tilting;
  el.style.removeProperty('--rx');
  el.style.removeProperty('--ry');
  el.style.removeProperty('--mx');
  el.style.removeProperty('--my');
}
const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}/${m}/${y}` : '';
};
function MoreLink({ href, label }: { href: string; label: string }) {
  return isExternal(href)
    ? <a className="md-more-link" href={href} target="_blank" rel="noopener noreferrer">{label}<ArrowUpRight aria-hidden="true" /></a>
    : <Link className="md-more-link" href={href}>{label}<ArrowRight aria-hidden="true" /></Link>;
}

/** Đầu trang: 5 ảnh đầu tiên dạng polaroid bay lơ lửng, xếp so le (chú thích lấy từ caption của ảnh). */
export function MediaHeroStrip({ photos }: { photos: Photo[] }) {
  return (
    <div className="md-collage-wrap">
      <span className="md-orbit" aria-hidden="true" />
      <span className="md-spark md-spark--a" aria-hidden="true" />
      <span className="md-spark md-spark--b" aria-hidden="true" />
      <ul className="md-collage" aria-label="Ảnh nổi bật">
        {photos.slice(0, 5).map((p, i) => (
          <li key={p.image + i} className={`md-collage__item md-collage__item--${i + 1}`}>
            <figure className="md-strip__card md-polaroid" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
              <img {...cmsImage(`block.media.photos.${p.at}`, `Ảnh ${p.at + 1}`, { meta: true })} src={p.image} alt={p.alt || p.caption} style={p.focus ? { objectPosition: p.focus } : undefined} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" />
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MediaGallery({ photos, videoGroups, albums, text, channel }: { photos: Photo[]; videoGroups: VideoGroup[]; albums: Album[]; text: GalleryText; channel: string }) {
  const shown = albums.filter(a => a.count);
  const videoCount = videoGroups.reduce((total, group) => total + group.videos.length, 0);
  const defaultTab = videoCount > 0 || !photos.length ? 'video' : 'anh';
  const tabs = [
    { id: 'video', label: text.video, cms: text.videoCms, count: videoCount },
    { id: 'anh', label: text.photo, cms: text.photoCms, count: photos.length }
  ];
  const [tab, setTab] = useState(defaultTab);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [viewer, setViewer] = useState<{ list: Photo[]; at: number } | null>(null);
  const [player, setPlayer] = useState<Video | null>(null);
  const videoGroupFocus = useRef('');

  // #hash ↔ bộ lọc (#video, #video-…, #anh, #van-phong, #su-kien, #workshop)
  useEffect(() => {
    const read = () => {
      const hash = location.hash.slice(1);
      const isGroup = videoGroups.some(group => group.id === hash);
      const isAlbum = albums.some(album => album.count && album.id === hash);
      if (isGroup) videoGroupFocus.current = hash;
      setTab(isGroup || hash === 'video' || hash === 'anh' || isAlbum ? hash : defaultTab);
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, [albums, videoGroups, defaultTab]);
  useEffect(() => {
    if (videoGroupFocus.current !== tab) return;
    videoGroupFocus.current = '';
    document.getElementById(`${tab}-t`)?.focus({ preventScroll: true });
    document.getElementById(tab)?.scrollIntoView({ block: 'start' });
  }, [tab]);
  const pick = (id: string, focusGroup = false) => {
    if (focusGroup) videoGroupFocus.current = id;
    setTab(id);
    history.replaceState(null, '', id === defaultTab ? location.pathname + location.search : `#${id}`);
  };

  const activeGroup = videoGroups.find(group => group.id === tab);
  const activeAlbum = shown.find(album => album.id === tab);
  const showPhotos = tab === 'anh' || !!activeAlbum;
  const showVideo = !showPhotos;
  const visibleGroups = activeGroup ? [activeGroup] : videoGroups;
  const visibleAlbums = activeAlbum ? [activeAlbum] : shown;

  return (
    <>
      <nav className="md-filter" aria-label={text.filterLabel}>
        <div className="s-container">
          <div className="md-filter__row">
            {tabs.map(x => {
              const pressed = x.id === 'video' ? showVideo : showPhotos;
              return (
                <button key={x.id} type="button" className="md-chip" aria-pressed={pressed} onClick={() => pick(x.id)}>
                  <span {...(x.cms || {})}>{x.label}</span><span className="md-chip__n">{x.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      {showVideo && (
        <section className="md-sec md-sec--video" id="video" aria-labelledby="md-video-t" {...cmsBlock('Danh sách Video', 'media-videos', { panel: 'page:noi-dung' })}>
          <div className="s-container">
            <div className="md-head">
              <p className="md-no"><b>01</b>{text.video}</p>
              <h2 className="md-h2" id="md-video-t" {...cmsText('block.media.videoTitle', 'Tiêu đề phần video')}>{text.videoTitle}</h2>
              {text.videoLead && <p className="md-text" {...cmsText('block.media.videoLead', 'Câu dẫn phần video', { multiline: true })}>{text.videoLead}</p>}
            </div>
            {videoCount ? (
              <>
                <nav className="md-video-filter" aria-label={text.videoFilterLabel}>
                  <button type="button" className="md-chip" aria-pressed={!activeGroup} onClick={() => pick('video')}>
                    <span {...(text.allVideosCms || {})}>{text.allVideos}</span><span className="md-chip__n">{videoCount}</span>
                  </button>
                  {videoGroups.map(group => (
                    <button key={group.id} type="button" className="md-chip" aria-pressed={tab === group.id} onClick={() => pick(group.id)}>
                      {group.label}<span className="md-chip__n">{group.videos.length}</span>
                    </button>
                  ))}
                </nav>
                {!activeGroup && <VideoSpotlight groups={videoGroups} text={text} onPlay={setPlayer} paused={!!player} />}
                {visibleGroups.map(group => (
                  <VideoGroupSection key={group.id} group={group} expanded={tab === group.id} text={text}
                    onExpand={() => pick(group.id, true)} onPlay={setPlayer} rail={tab !== group.id} />
                ))}
              </>
            ) : (
              <div className="md-empty">
                <span className="md-empty__icon" aria-hidden="true"><Play /></span>
                <p {...cmsText('block.media.videoEmpty', 'Lời nhắn khi chưa có video', { multiline: true })}>{text.videoEmpty}</p>
                {channel && <a className="md-btn" href={channel} target="_blank" rel="noopener noreferrer"><span {...(text.channelCms || {})}>{text.channel}</span><ArrowUpRight aria-hidden="true" /></a>}
              </div>
            )}
          </div>
        </section>
      )}

      {showPhotos && shown.length > 1 && (
        <div className="s-container md-photo-filter-wrap">
          <nav className="md-video-filter" aria-label="Chọn nhóm ảnh" style={{ marginTop: 28, marginBottom: 0 }}>
            <button type="button" className="md-chip" aria-pressed={!activeAlbum} onClick={() => pick('anh')}>
              <span {...(text.allPhotosCms || {})}>{text.allPhotos}</span><span className="md-chip__n">{photos.length}</span>
            </button>
            {shown.map(album => (
              <button key={album.id} type="button" className="md-chip" aria-pressed={tab === album.id} onClick={() => pick(album.id)}>
                {album.label}<span className="md-chip__n">{album.count}</span>
              </button>
            ))}
          </nav>
        </div>
      )}

      {showPhotos && visibleAlbums.map((a, ai) => {
        const list = photos.filter(p => p.album === a.id);
        const limit = tab === a.id || open[a.id] ? list.length : FIRST;
        return (
          <section key={a.id} className={`md-sec${ai % 2 === 1 ? ' md-sec--soft' : ''}`} id={a.id} aria-labelledby={`md-${a.id}-t`} {...cmsBlock(`Nhóm ảnh · ${a.label}`, `media-album-${a.id}`, { panel: 'page:noi-dung' })}>
            <div className="s-container">
              <div className="md-head md-head--row" data-mark={a.label}>
                <div>
                  <p className="md-no"><b>{String(shown.findIndex(x => x.id === a.id) + 1).padStart(2, '0')}</b>{a.count} {text.photoCount}</p>
                  <h2 className="md-h2" id={`md-${a.id}-t`} {...(a.labelCms || {})}>{a.label}</h2>
                </div>
              </div>
              <ul className="md-grid md-board">
                {list.slice(0, limit).map((p, i) => (
                  <li key={p.image + i} className={`md-board__i md-board__i--${i % 7}${p.size === 'original' ? ' is-original' : p.size === 'ratio' ? ' is-ratio' : ''}`}>
                    <button type="button" className="md-photo" onClick={() => setViewer({ list, at: i })} onPointerMove={onTiltMove} onPointerLeave={onTiltLeave} aria-label={`Xem ảnh lớn: ${p.caption || p.alt || `Ảnh ${i + 1}`}`}>
                      <img {...cmsImage(`block.media.photos.${p.at}`, `Ảnh ${p.at + 1}`, { meta: true })} src={p.image} alt={p.alt || p.caption} style={!p.size && p.focus ? { objectPosition: p.focus } : undefined} loading="lazy" decoding="async" />
                      <span className="md-photo__zoom" aria-hidden="true"><Maximize2 /></span>
                      {p.caption && <span className="md-photo__cap" {...cmsText(`block.media.photos.${p.at}.caption`, `Chú thích ảnh ${p.at + 1}`)}>{p.caption}</span>}
                    </button>
                  </li>
                ))}
              </ul>
              {list.length > limit && (
                <button type="button" className="md-btn md-btn--ghost md-grid__more" onClick={() => setOpen(o => ({ ...o, [a.id]: true }))}>
                  <ChevronDown aria-hidden="true" />{text.more} ({list.length - limit})
                </button>
              )}
            </div>
          </section>
        );
      })}

      {viewer && <PhotoViewer list={viewer.list} start={viewer.at} text={text} onClose={() => setViewer(null)} />}
      {player && <VideoPlayer video={player} text={text} onClose={() => setPlayer(null)} />}
    </>
  );
}

/** Một nhóm video đứng riêng (dùng ở trang khác, ví dụ /webinar/): cùng thẻ video, nút "Xem cả nhóm" và trình phát như /thu-vien/. */
export function VideoReel({ group, text, autoPlay = false }: { group: VideoGroup; text: GalleryText; autoPlay?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [player, setPlayer] = useState<Video | null>(null);
  return (
    <>
      <VideoGroupSection group={autoPlay ? { ...group, videos: [...group.videos.filter(canAutoPlay), ...group.videos.filter(v => !canAutoPlay(v))] } : group} expanded={expanded} text={text} onExpand={() => setExpanded(true)} onPlay={setPlayer} autoPlay={autoPlay && !player} />
      {player && <VideoPlayer video={player} text={text} onClose={() => setPlayer(null)} />}
    </>
  );
}

const canAutoPlay = (v: Video) => v.platform !== 'facebook';

/**
 * Băng chuyền video của trang /webinar/: tiêu đề bên trái, nút trước / sau bên phải; thẻ dọc 9:16 chỉ có video
 * (không chữ, không khung trống), thẻ thứ tư bị cắt ở mép phải để biết còn video phía sau. Thẻ trong màn hình tự chạy không tiếng; bấm để xem có tiếng.
 * Đủ 4 video dọc thì chỉ dùng video dọc (video ngang cắt vào khung dọc mất hình).
 */
export function VideoCarousel({ videos, text, children }: { videos: Video[]; text: GalleryText; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const [player, setPlayer] = useState<Video | null>(null);
  const withPic = videos.filter(v => v.cover || v.thumb || v.platform === 'upload');
  const tall = withPic.filter(v => v.vertical);
  const list = (tall.length >= 4 ? tall : withPic).slice(0, 16);
  const sync = useCallback(() => {
    const ul = track.current;
    if (ul) setEdge({ start: ul.scrollLeft < 8, end: ul.scrollLeft + ul.clientWidth > ul.scrollWidth - 8 });
  }, []);
  useEffect(() => { sync(); addEventListener('resize', sync); return () => removeEventListener('resize', sync); }, [sync]);
  const go = (d: number) => {
    const ul = track.current;
    const card = ul?.querySelector('li');
    if (!ul || !card) return;
    const step = card.getBoundingClientRect().width + parseFloat(getComputedStyle(ul).columnGap || '0');
    ul.scrollBy({ left: d * step, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  if (!list.length) return null;
  return (
    <div className="md-car">
      <div className="md-car__head">
        <div>{children}</div>
        <div className="md-car__nav">
          <button type="button" onClick={() => go(-1)} disabled={edge.start} aria-label={text.prev}><ChevronLeft aria-hidden="true" /></button>
          <button type="button" onClick={() => go(1)} disabled={edge.end} aria-label={text.next}><ChevronRight aria-hidden="true" /></button>
        </div>
      </div>
      <ul className="md-car__track" ref={track} onScroll={sync}>
        {list.map(v => (
          <li key={`${v.platform}:${v.id}`} className="md-car__card">
            <button type="button" onClick={() => setPlayer(v)} aria-label={`${text.play}: ${v.title}`}>
              {v.cover || v.thumb
                ? <img src={v.cover || v.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                : <video src={`${v.watch}#t=0.1`} muted playsInline preload="metadata" aria-hidden="true" />}
              {!player && canAutoPlay(v) && <InlineVideo video={v} />}
            </button>
          </li>
        ))}
      </ul>
      {player && <VideoPlayer video={player} text={text} onClose={() => setPlayer(null)} />}
    </div>
  );
}

/** Link nhúng tự chạy không tiếng (trình duyệt chỉ cho tự chạy khi tắt tiếng), lặp lại nếu nền tảng hỗ trợ. */
function mutedEmbed(v: Video) {
  const u = new URL(v.embed);
  const add = v.platform === 'youtube' ? { mute: '1', controls: '0', loop: '1', playlist: v.id, disablekb: '1' }
    : { muted: '1', loop: '1', controls: '0', music_info: '0', description: '0' };
  for (const [k, x] of Object.entries(add)) u.searchParams.set(k, x);
  return u.href;
}

/** Video chạy đè lên ảnh bìa khi thẻ vào màn hình, gỡ ra khi cuộn qua. Giảm chuyển động / tiết kiệm dữ liệu: giữ ảnh bìa. */
function InlineVideo({ video, instant = false }: { video: Video; instant?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const frame = useRef<HTMLIFrameElement>(null);
  const [on, setOn] = useState(false);
  const [ready, setReady] = useState(false);
  // TikTok không tự tắt tiếng theo link: phải ra lệnh cho trình phát; chỉ hiện khi video thật sự chạy.
  useEffect(() => {
    if (!on || video.platform !== 'tiktok') return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== 'https://www.tiktok.com' || e.source !== frame.current?.contentWindow) return;
      const type = (e.data as { type?: string } | null)?.type;
      if (type === 'onPlayerReady') for (const t of ['mute', 'play']) frame.current?.contentWindow?.postMessage({ type: t, 'x-tiktok-player': true }, e.origin);
      if (type === 'onCurrentTime') setReady(true);
    };
    addEventListener('message', onMessage);
    return () => removeEventListener('message', onMessage);
  }, [on, video.platform]);
  useEffect(() => {
    const el = ref.current;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!el || saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Rê chuột: chạy ngay, không chờ cuộn tới
    if (instant) { setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { setOn(e.isIntersecting); if (!e.isIntersecting) setReady(false); }, { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [instant]);
  return (
    <span ref={ref} className={`md-vid__auto${ready ? ' is-ready' : ''}`} aria-hidden="true">
      {on && (video.platform === 'upload'
        ? <video src={video.watch} muted autoPlay loop playsInline onPlaying={() => setReady(true)} />
        : <iframe ref={frame} src={mutedEmbed(video)} title={video.title} tabIndex={-1} allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" onLoad={() => video.platform === 'youtube' && setReady(true)} />)}
    </span>
  );
}

/** Rê chuột lên thẻ video (máy có chuột) quá 250ms thì chạy thử không tiếng; rời chuột thì gỡ. Màn hình cảm ứng: không làm gì. */
function useHoverPlay() {
  const [on, setOn] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  return {
    on,
    bind: (key: string) => ({
      onPointerEnter: (e: ReactPointerEvent) => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setOn(key), 250);
      },
      onPointerLeave: () => { clearTimeout(timer.current); setOn(cur => (cur === key ? '' : cur)); }
    })
  };
}

/** Hàng trượt ngang có nút trái/phải (cuộn theo bề rộng khung); không bật thì trả nguyên danh sách. Thẻ "more" được chèn vào cuối danh sách. */
function Rail({ on, label, more, children }: { on: boolean; label: string; more: ReactNode; children: ReactElement<{ children?: ReactNode }> }) {
  const box = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const sync = useCallback(() => {
    const ul = box.current?.querySelector('ul');
    if (!ul) return;
    setEdge({ start: ul.scrollLeft < 8, end: ul.scrollLeft + ul.clientWidth > ul.scrollWidth - 8 });
  }, []);
  useEffect(() => { if (on) sync(); }, [on, sync]);
  if (!on) return children;
  const list = cloneElement(children, undefined, <>{children.props.children}{more}</>);
  const go = (d: number) => { const ul = box.current?.querySelector('ul'); ul?.scrollBy({ left: d * ul.clientWidth * 0.85, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <div className={`md-rail${edge.start ? ' is-start' : ''}${edge.end ? ' is-end' : ''}`} ref={box} onScrollCapture={sync}>
      {list}
      <button type="button" className="md-rail__nav md-rail__nav--prev" onClick={() => go(-1)} disabled={edge.start} aria-label={`Video trước · ${label}`}><ChevronLeft aria-hidden="true" /></button>
      <button type="button" className="md-rail__nav md-rail__nav--next" onClick={() => go(1)} disabled={edge.end} aria-label={`Video tiếp · ${label}`}><ChevronRight aria-hidden="true" /></button>
    </div>
  );
}

/** Đầu phần video: video mới nhất (có ảnh bìa) chiếu lớn, tự chạy không tiếng khi vào màn hình; bên cạnh là 4 video mới tiếp theo. Video dọc đặt trong khung điện thoại. */
function VideoSpotlight({ groups, text, onPlay, paused }: { groups: VideoGroup[]; text: GalleryText; onPlay: (video: Video) => void; paused: boolean }) {
  const all = groups.flatMap(g => g.videos.map(v => ({ v, g: g.label })))
    .filter(x => x.v.cover || x.v.thumb)
    .sort((a, b) => (b.v.publishedAt || '').localeCompare(a.v.publishedAt || ''));
  if (all.length < 3) return null;
  const [main, ...rest] = all;
  const next = rest.slice(0, 4);
  const v = main.v;
  return (
    <div className={`md-spot${v.vertical ? ' md-spot--short' : ''}`}>
      <button type="button" className="md-spot__main" onClick={() => onPlay(v)} aria-label={`${text.play}: ${v.title}`}>
        <span className="md-spot__screen">
          <img src={v.cover || v.thumb} alt="" decoding="async" referrerPolicy="no-referrer" />
          {!paused && canAutoPlay(v) && <InlineVideo video={v} />}
          <span className="md-spot__play" aria-hidden="true"><Play /></span>
        </span>
        <span className="md-spot__info">
          <span className="md-spot__tag"><i aria-hidden="true" />Mới nhất · {main.g}</span>
          <span className="md-spot__title">{v.title}</span>
          {v.publishedAt && <time className="md-spot__date" dateTime={v.publishedAt}>{formatDate(v.publishedAt)}</time>}
          <span className="md-spot__cta">{text.play} <ArrowRight aria-hidden="true" /></span>
        </span>
      </button>
      <ol className="md-spot__list" aria-label="Video mới cập nhật">
        {next.map(({ v: x, g }, i) => (
          <li key={x.platform + x.id}>
            <button type="button" onClick={() => onPlay(x)} aria-label={`${text.play}: ${x.title}`}>
              <span className="md-spot__n" aria-hidden="true">{String(i + 2).padStart(2, '0')}</span>
              <span className={`md-spot__thumb${x.vertical ? ' is-short' : ''}`}><img src={x.cover || x.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" /><Play aria-hidden="true" /></span>
              <span className="md-spot__txt"><small>{g}{x.publishedAt ? ` · ${formatDate(x.publishedAt)}` : ''}</small><b>{x.title}</b></span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** rail: hàng trượt ngang (trang /thu-vien/ khi chưa mở nhóm) — hiện tối đa RAIL_MAX video, cuối hàng là thẻ "Xem cả nhóm". */
function VideoGroupSection({ group, expanded, text, onExpand, onPlay, autoPlay = false, rail = false }: { group: VideoGroup; expanded: boolean; text: GalleryText; onExpand: () => void; onPlay: (video: Video) => void; autoPlay?: boolean; rail?: boolean }) {
  const [limit, setLimit] = useState(VIDEO_BATCH);
  const nextFocus = useRef(-1);
  const hover = useHoverPlay();
  // Ưu tiên video đã có hình đại diện (YouTube, video tải lên trực tiếp, Facebook/TikTok đã có cover) hiện trước.
  const hasVisual = (v: Video) => Boolean(v.cover || v.thumb || v.platform === 'upload');
  const ordered = [
    ...group.videos.filter(hasVisual),
    ...group.videos.filter(v => !hasVisual(v))
  ];
  const firstIsVertical = ordered[0]?.vertical ?? false;
  const previewCount = firstIsVertical && ordered.slice(0, VIDEO_PREVIEW_SHORT).every(v => v.vertical && v.size !== 'original')
    ? VIDEO_PREVIEW_SHORT
    : VIDEO_PREVIEW_WIDE;
  const listed = ordered.slice(0, expanded ? limit : rail ? RAIL_MAX : previewCount);
  const remaining = ordered.length - listed.length;

  const shortVideos = listed.map((video, index) => ({ video, index })).filter(x => x.video.vertical && x.video.size !== 'original');
  const wideVideos = listed.map((video, index) => ({ video, index })).filter(x => !x.video.vertical || x.video.size === 'original');
  const buckets = firstIsVertical
    ? [{ kind: 'short' as const, items: shortVideos }, { kind: 'wide' as const, items: wideVideos }]
    : [{ kind: 'wide' as const, items: wideVideos }, { kind: 'short' as const, items: shortVideos }];

  return (
    <section className="md-video-group" id={group.id} aria-labelledby={`${group.id}-t`}>
      <div className="md-video-group__head">
        <h3 id={`${group.id}-t`} tabIndex={-1} {...(group.labelCms || {})}>{group.label}</h3>
        {!expanded && remaining > 0 && (
          <button type="button" className="md-more-link" onClick={onExpand} aria-label={`${text.openVideoGroup} ${group.label} (${group.videos.length})`}>
            {text.openVideoGroup} ({group.videos.length})<ArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
      {buckets.filter(bucket => bucket.items.length > 0).map((bucket, bi, all) => (
        <Rail key={bucket.kind} on={rail} label={group.label}
          more={rail && remaining > 0 && bi === all.length - 1 ? <li className="md-vid md-vid--more"><button type="button" className="md-rail__more" onClick={onExpand}><b>+{remaining}</b><span>{text.openVideoGroup}</span><ArrowRight aria-hidden="true" /></button></li> : null}>
        <ul className={`md-reel md-reel--${bucket.kind}${rail ? ' md-reel--rail' : ''}`}>
          {bucket.items.map(({ video, index }) => {
            const dateLabel = video.publishedAt ? formatDate(video.publishedAt) : '';
            const sizeCls = video.size === 'original' ? ' md-vid--original' : video.size === 'ratio' ? ' md-vid--ratio' : '';
            if (video.size === 'original' && video.platform === 'upload') {
              return (
                <li key={`${video.platform}:${video.id}:${index}`} className={`md-vid${sizeCls}`}>
                  <div className="md-vid__native-wrap">
                    <video className="md-vid__native" src={video.watch} poster={video.cover || undefined} controls playsInline preload="metadata" />
                    {dateLabel && (
                      <span className="md-vid__meta">
                        <time dateTime={video.publishedAt}>{dateLabel}</time>
                      </span>
                    )}
                    <span className="md-vid__title" title={video.title} {...cmsText(`block.media.videos.${video.at}.title`, `Tiêu đề video ${video.at + 1}`)}>{video.title}</span>
                    {video.link && <MoreLink href={video.link} label={text.seeMore} />}
                  </div>
                </li>
              );
            }
            return (
              <li key={`${video.platform}:${video.id}:${index}`} className={`md-vid${sizeCls}`} {...hover.bind(`${video.platform}:${video.id}`)}>
                <button type="button" className="md-vid__btn" onClick={() => onPlay(video)} aria-label={`${text.play}: ${video.title}`}
                  ref={node => {
                    if (node && nextFocus.current === index) {
                      nextFocus.current = -1;
                      node.focus();
                    }
                  }}>
                  <span className="md-vid__thumb" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
                    {video.cover || video.thumb ? (
                      <img src={video.cover || video.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                    ) : video.platform === 'upload' ? (
                      <video src={`${video.watch}#t=0.1`} muted playsInline preload="metadata" aria-hidden="true" />
                    ) : (
                      <span className={`md-vid__blank md-vid__blank--${video.platform}`} aria-hidden="true">
                        <span className="md-vid__badge">{PLATFORM_NAMES[video.platform]}</span>
                        {video.place && <span className="md-vid__place">{video.place}</span>}
                      </span>
                    )}
                    {canAutoPlay(video) && (autoPlay ? <InlineVideo video={video} /> : hover.on === `${video.platform}:${video.id}` && <InlineVideo video={video} instant />)}
                    <span className="md-vid__play" aria-hidden="true"><Play /></span>
                  </span>
                  {dateLabel && (
                    <span className="md-vid__meta">
                      <time dateTime={video.publishedAt}>{dateLabel}</time>
                    </span>
                  )}
                  <span className="md-vid__title" title={video.title} {...cmsText(`block.media.videos.${video.at}.title`, `Tiêu đề video ${video.at + 1}`)}>{video.title}</span>
                </button>
                {video.link && <MoreLink href={video.link} label={text.seeMore} />}
              </li>
            );
          })}
        </ul>
        </Rail>
      ))}
      {expanded && remaining > 0 && (
        <button type="button" className="md-btn md-btn--ghost md-grid__more" onClick={() => {
          nextFocus.current = listed.length;
          setLimit(current => current + VIDEO_BATCH);
        }}>
          <ChevronDown aria-hidden="true" />{text.moreVideos} ({remaining})
        </button>
      )}
    </section>
  );
}

/** <dialog> dùng chung: mở bằng showModal (khóa focus trong hộp, Esc đóng), trả focus về nút đã bấm. */
function useDialog(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  const done = useRef(onClose);
  useEffect(() => { done.current = onClose; });
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const back = document.activeElement as HTMLElement | null;
    if (!d.open) d.showModal();
    document.documentElement.classList.add('md-lock');
    const close = () => done.current();
    d.addEventListener('close', close);
    // Không gọi d.close() ở đây: sự kiện close bắn trễ sẽ đóng nhầm lần mở lại (React chạy hiệu ứng hai lần khi phát triển)
    return () => { d.removeEventListener('close', close); document.documentElement.classList.remove('md-lock'); back?.focus?.(); };
  }, []);
  return ref;
}

function PhotoViewer({ list, start, text, onClose }: { list: MediaPhoto[]; start: number; text: GalleryText; onClose: () => void }) {
  const ref = useDialog(onClose);
  const [at, setAt] = useState(start);
  const go = useCallback((d: number) => setAt(i => (i + d + list.length) % list.length), [list.length]);
  const p = list[at];
  const touch = useRef<number | null>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [go]);
  // Tải trước ảnh kế tiếp
  useEffect(() => { if (list.length > 1) { const img = new Image(); img.src = list[(at + 1) % list.length].image; } }, [at, list]);

  const down = (e: ReactPointerEvent) => { touch.current = e.clientX; };
  const up = (e: ReactPointerEvent) => {
    if (touch.current === null) return;
    const dx = e.clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
  };

  return (
    <dialog ref={ref} className="md-viewer" aria-label={p.caption || p.alt} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="md-viewer__bar">
        <span className="md-viewer__n"><Images aria-hidden="true" />{at + 1} / {list.length}</span>
        <button type="button" className="md-viewer__x" onClick={() => ref.current?.close()} aria-label={text.close}><X aria-hidden="true" /></button>
      </div>
      <figure className="md-viewer__fig" onPointerDown={down} onPointerUp={up}>
        <img key={p.image} src={p.image} alt={p.alt || p.caption} draggable={false} />
        {(p.caption || p.link) && (
          <figcaption>
            {p.caption && <span>{p.caption}</span>}
            {p.link && <MoreLink href={p.link} label={text.seeMore} />}
          </figcaption>
        )}
      </figure>
      {list.length > 1 && (
        <>
          <button type="button" className="md-viewer__nav md-viewer__nav--prev" onClick={() => go(-1)} aria-label={text.prev}><ArrowLeft aria-hidden="true" /></button>
          <button type="button" className="md-viewer__nav md-viewer__nav--next" onClick={() => go(1)} aria-label={text.next}><ArrowRight aria-hidden="true" /></button>
        </>
      )}
    </dialog>
  );
}

function VideoPlayer({ video, text, onClose }: { video: Video; text: GalleryText; onClose: () => void }) {
  const ref = useDialog(onClose);
  const dateLabel = video.publishedAt ? formatDate(video.publishedAt) : '';
  const isUpload = video.platform === 'upload';
  return (
    <dialog ref={ref} className="md-viewer md-viewer--video" aria-label={video.title} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="md-viewer__bar">
        <span className="md-viewer__n">{[video.place || text.video, dateLabel].filter(Boolean).join(' · ')}</span>
        <button type="button" className="md-viewer__x" onClick={() => ref.current?.close()} aria-label={text.close}><X aria-hidden="true" /></button>
      </div>
      {isUpload ? (
        <div className="md-player md-player--native">
          <video src={video.watch} poster={video.cover || undefined} controls autoPlay playsInline />
        </div>
      ) : (
        <div className={`md-player${video.vertical ? ' md-player--short' : ''}`}>
          <iframe src={video.embed} title={video.title}
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
        </div>
      )}
      <div className="md-viewer__foot">
        <strong>{video.title}</strong>
        <span>
          {video.link && <MoreLink href={video.link} label={text.seeMore} />}
          <a className="md-more-link" href={video.watch} target="_blank" rel="noopener noreferrer">
            {isUpload ? 'Mở file video gốc' : `${text.openOn} ${PLATFORM_NAMES[video.platform]}`}<ArrowUpRight aria-hidden="true" />
          </a>
        </span>
      </div>
    </dialog>
  );
}
