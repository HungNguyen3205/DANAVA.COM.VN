'use client';
/**
 * Thư viện Hình ảnh & Video (/hinh-anh-video/): bộ lọc nhóm, hàng video, lưới ảnh theo nhóm, xem ảnh lớn.
 * - Bộ lọc đồng bộ với #hash (#video, #video-studio, #van-phong, #su-kien, #workshop) để gửi link thẳng tới một nhóm.
 * - Video (YouTube / Facebook / TikTok) chỉ tải trình phát của nền tảng khi người xem bấm (click-to-load), không lưu video trên máy chủ.
 * - Xem ảnh lớn dùng <dialog>: Esc để đóng, ← → hoặc vuốt để chuyển ảnh.
 */
import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronDown, Images, Play, X } from 'lucide-react';
import type { MediaPhoto, MediaVideo, MediaVideoCategory, VideoPlatform, VideoSource } from '@/lib/media-library';

export type GalleryText = {
  all: string; video: string; filterLabel: string; photoCount: string; more: string; play: string; close: string; prev: string; next: string;
  openOn: string; seeMore: string; channel: string; videoTitle: string; videoLead: string; videoEmpty: string;
  allVideos: string; videoFilterLabel: string; openVideoGroup: string; moreVideos: string;
};
type Video = MediaVideo & VideoSource & { category: MediaVideoCategory; publishedAt: string };
type VideoGroup = { id: string; label: string; videos: Video[] };
type Album = { id: string; label: string; filterLabel: string; count: number };

const FIRST = 9;
const VIDEO_PREVIEW_WIDE = 4;
const VIDEO_PREVIEW_SHORT = 5;
const VIDEO_BATCH = 15;
const PLATFORM_NAMES: Record<VideoPlatform, string> = { youtube: 'YouTube', facebook: 'Facebook', tiktok: 'TikTok' };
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

export function MediaHeroStrip({ photos }: { photos: MediaPhoto[] }) {
  return (
    <ul className="md-strip" aria-hidden="true">
      {photos.slice(0, 6).map((p, i) => (
        <li key={p.image + i}>
          <span className="md-strip__card" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
            <img src={p.image} alt="" style={p.focus ? { objectPosition: p.focus } : undefined} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MediaGallery({ photos, videoGroups, albums, text, channel }: { photos: MediaPhoto[]; videoGroups: VideoGroup[]; albums: Album[]; text: GalleryText; channel: string }) {
  const shown = albums.filter(a => a.count);
  const videoCount = videoGroups.reduce((total, group) => total + group.videos.length, 0);
  const tabs = [
    { id: 'all', label: text.all, count: photos.length + videoCount },
    { id: 'video', label: text.video, count: videoCount },
    ...shown.map(album => ({ id: album.id, label: album.filterLabel, count: album.count }))
  ];
  const [tab, setTab] = useState('all');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [viewer, setViewer] = useState<{ list: MediaPhoto[]; at: number } | null>(null);
  const [player, setPlayer] = useState<Video | null>(null);
  const videoGroupFocus = useRef('');

  // #hash ↔ bộ lọc
  useEffect(() => {
    const read = () => {
      const hash = location.hash.slice(1);
      const isGroup = videoGroups.some(group => group.id === hash);
      if (isGroup) videoGroupFocus.current = hash;
      setTab(isGroup || hash === 'video' || albums.some(album => album.count && album.id === hash) ? hash : 'all');
    };
    read();
    addEventListener('hashchange', read);
    return () => removeEventListener('hashchange', read);
  }, [albums, videoGroups]);
  useEffect(() => {
    if (videoGroupFocus.current !== tab) return;
    videoGroupFocus.current = '';
    document.getElementById(`${tab}-t`)?.focus({ preventScroll: true });
    document.getElementById(tab)?.scrollIntoView({ block: 'start' });
  }, [tab]);
  const pick = (id: string, focusGroup = false) => {
    if (focusGroup) videoGroupFocus.current = id;
    setTab(id);
    history.replaceState(null, '', id === 'all' ? location.pathname + location.search : `#${id}`);
  };

  const activeGroup = videoGroups.find(group => group.id === tab);
  const showVideo = tab === 'all' || tab === 'video' || !!activeGroup;
  const visibleGroups = activeGroup ? [activeGroup] : videoGroups;
  const visibleAlbums = shown.filter(a => tab === 'all' || tab === a.id);

  return (
    <>
      <nav className="md-filter" aria-label={text.filterLabel}>
        <div className="s-container">
          <div className="md-filter__row">
            {tabs.map(x => (
              <button key={x.id} type="button" className="md-chip" aria-pressed={tab === x.id || (x.id === 'video' && !!activeGroup)} onClick={() => pick(x.id)}>
                {x.label}<span className="md-chip__n">{x.count}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {showVideo && (
        <section className="md-sec md-sec--video" id="video" aria-labelledby="md-video-t">
          <div className="s-container">
            <div className="md-head">
              <p className="md-no"><b>01</b>{text.video}</p>
              <h2 className="md-h2" id="md-video-t">{text.videoTitle}</h2>
              {text.videoLead && <p className="md-text">{text.videoLead}</p>}
            </div>
            {videoCount ? (
              <>
                <nav className="md-video-filter" aria-label={text.videoFilterLabel}>
                  <button type="button" className="md-chip" aria-pressed={!activeGroup} onClick={() => pick('video')}>
                    {text.allVideos}<span className="md-chip__n">{videoCount}</span>
                  </button>
                  {videoGroups.map(group => (
                    <button key={group.id} type="button" className="md-chip" aria-pressed={tab === group.id} onClick={() => pick(group.id)}>
                      {group.label}<span className="md-chip__n">{group.videos.length}</span>
                    </button>
                  ))}
                </nav>
                {visibleGroups.map(group => (
                  <VideoGroupSection key={group.id} group={group} expanded={tab === group.id} text={text}
                    onExpand={() => pick(group.id, true)} onPlay={setPlayer} />
                ))}
              </>
            ) : (
              <div className="md-empty">
                <span className="md-empty__icon" aria-hidden="true"><Play /></span>
                <p>{text.videoEmpty}</p>
                {channel && <a className="md-btn" href={channel} target="_blank" rel="noopener noreferrer">{text.channel}<ArrowUpRight aria-hidden="true" /></a>}
              </div>
            )}
          </div>
        </section>
      )}

      {visibleAlbums.map((a, ai) => {
        const list = photos.filter(p => p.album === a.id);
        const limit = tab === a.id || open[a.id] ? list.length : FIRST;
        return (
          <section key={a.id} className={`md-sec${ai % 2 === 0 ? ' md-sec--soft' : ''}`} id={a.id} aria-labelledby={`md-${a.id}-t`}>
            <div className="s-container">
              <div className="md-head md-head--row">
                <div>
                  <p className="md-no"><b>{String(shown.findIndex(x => x.id === a.id) + 2).padStart(2, '0')}</b>{a.count} {text.photoCount}</p>
                  <h2 className="md-h2" id={`md-${a.id}-t`}>{a.label}</h2>
                </div>
              </div>
              <ul className="md-grid">
                {list.slice(0, limit).map((p, i) => (
                  <li key={p.image + i}>
                    <button type="button" className="md-photo" onClick={() => setViewer({ list, at: i })} onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
                      <img src={p.image} alt={p.alt || p.caption} style={p.focus ? { objectPosition: p.focus } : undefined} loading="lazy" decoding="async" />
                      {p.caption && <span className="md-photo__cap">{p.caption}</span>}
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

function VideoGroupSection({ group, expanded, text, onExpand, onPlay }: { group: VideoGroup; expanded: boolean; text: GalleryText; onExpand: () => void; onPlay: (video: Video) => void }) {
  const [limit, setLimit] = useState(VIDEO_BATCH);
  const nextFocus = useRef(-1);
  // Ưu tiên video đã có ảnh bìa (YouTube, Facebook/TikTok đã có cover) hiện trước; vẫn giữ thứ tự mới nhất trước trong từng phần.
  const ordered = [
    ...group.videos.filter(v => v.cover || v.thumb),
    ...group.videos.filter(v => !v.cover && !v.thumb)
  ];
  const firstIsVertical = ordered[0]?.vertical ?? false;
  const previewCount = firstIsVertical && ordered.slice(0, VIDEO_PREVIEW_SHORT).every(v => v.vertical)
    ? VIDEO_PREVIEW_SHORT
    : VIDEO_PREVIEW_WIDE;
  const listed = ordered.slice(0, expanded ? limit : previewCount);
  const remaining = ordered.length - listed.length;

  const shortVideos = listed.map((video, index) => ({ video, index })).filter(x => x.video.vertical);
  const wideVideos = listed.map((video, index) => ({ video, index })).filter(x => !x.video.vertical);
  const buckets = firstIsVertical
    ? [{ kind: 'short' as const, items: shortVideos }, { kind: 'wide' as const, items: wideVideos }]
    : [{ kind: 'wide' as const, items: wideVideos }, { kind: 'short' as const, items: shortVideos }];

  return (
    <section className="md-video-group" id={group.id} aria-labelledby={`${group.id}-t`}>
      <div className="md-video-group__head">
        <h3 id={`${group.id}-t`} tabIndex={-1}>{group.label}</h3>
        {!expanded && remaining > 0 && (
          <button type="button" className="md-more-link" onClick={onExpand} aria-label={`${text.openVideoGroup} ${group.label} (${group.videos.length})`}>
            {text.openVideoGroup} ({group.videos.length})<ArrowRight aria-hidden="true" />
          </button>
        )}
      </div>
      {buckets.filter(bucket => bucket.items.length > 0).map(bucket => (
        <ul key={bucket.kind} className={`md-reel md-reel--${bucket.kind}`}>
          {bucket.items.map(({ video, index }) => {
            const dateLabel = video.publishedAt ? formatDate(video.publishedAt) : '';
            return (
              <li key={`${video.platform}:${video.id}:${index}`} className="md-vid">
                <button type="button" className="md-vid__btn" onClick={() => onPlay(video)} aria-label={`${text.play}: ${video.title}`}
                  ref={node => {
                    if (node && nextFocus.current === index) {
                      nextFocus.current = -1;
                      node.focus();
                    }
                  }}>
                  <span className="md-vid__thumb" onPointerMove={onTiltMove} onPointerLeave={onTiltLeave}>
                    {video.cover || video.thumb
                      ? <img src={video.cover || video.thumb} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" />
                      : (
                        <span className={`md-vid__blank md-vid__blank--${video.platform}`} aria-hidden="true">
                          <span className="md-vid__badge">{PLATFORM_NAMES[video.platform]}</span>
                          {video.place && <span className="md-vid__place">{video.place}</span>}
                        </span>
                      )}
                    <span className="md-vid__play" aria-hidden="true"><Play /></span>
                  </span>
                  {dateLabel && (
                    <span className="md-vid__meta">
                      <time dateTime={video.publishedAt}>{dateLabel}</time>
                    </span>
                  )}
                  <span className="md-vid__title" title={video.title}>{video.title}</span>
                </button>
                {video.link && <MoreLink href={video.link} label={text.seeMore} />}
              </li>
            );
          })}
        </ul>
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
  return (
    <dialog ref={ref} className="md-viewer md-viewer--video" aria-label={video.title} onClick={e => { if (e.target === e.currentTarget) ref.current?.close(); }}>
      <div className="md-viewer__bar">
        <span className="md-viewer__n">{[video.place || text.video, dateLabel].filter(Boolean).join(' · ')}</span>
        <button type="button" className="md-viewer__x" onClick={() => ref.current?.close()} aria-label={text.close}><X aria-hidden="true" /></button>
      </div>
      <div className={`md-player${video.vertical ? ' md-player--short' : ''}`}>
        <iframe src={video.embed} title={video.title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      </div>
      <div className="md-viewer__foot">
        <strong>{video.title}</strong>
        <span>
          {video.link && <MoreLink href={video.link} label={text.seeMore} />}
          <a className="md-more-link" href={video.watch} target="_blank" rel="noopener noreferrer">{text.openOn} {PLATFORM_NAMES[video.platform]}<ArrowUpRight aria-hidden="true" /></a>
        </span>
      </div>
    </dialog>
  );
}
