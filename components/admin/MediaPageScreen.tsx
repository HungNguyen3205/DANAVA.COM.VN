'use client';
/**
 * Nội dung website → Hình ảnh & Video (/admin/hinh-anh-video/):
 * Quản lý toàn bộ trang công khai /hinh-anh-video/ (SiteData.media, lib/media-library.ts):
 *  - Tab Video: tải trực tiếp file video (.mp4, .webm, .mov ≤ 50 MB) hoặc dán link YouTube / Facebook / TikTok;
 *    có tùy chọn "Hiện theo kích cỡ gốc", lọc theo nhóm & nền tảng, tìm nhanh, đổi ảnh bìa riêng, ẩn/hiện, sắp thứ tự, xóa.
 *  - Tab Hình ảnh: tải một hoặc nhiều ảnh mới từ máy (có tùy chọn giữ nguyên độ phân giải & hiện kích cỡ gốc),
 *    hoặc chọn từ Thư viện ảnh; lọc theo nhóm, sửa chú thích, alt, chế độ kích cỡ, vị trí cắt ảnh, ẩn/hiện, sắp thứ tự, xóa.
 *  - Tab Tiêu đề & chữ: bật/tắt trang, sửa tiêu đề, câu dẫn đầu trang, tiêu đề phần video và khôi phục mặc định.
 */
import Link from 'next/link';
import { ArrowDown, ArrowUp, Check, ExternalLink, Film, Image as ImageIcon, Maximize2, Pencil, Play, Plus, RotateCcw, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import type { SiteData } from '@/lib/content';
import { block, savedBlock, withBlock } from '@/lib/blocks';
import {
  MEDIA_ALBUMS, MEDIA_DISPLAY_SIZES, MEDIA_MAX_PHOTOS, MEDIA_MAX_VIDEOS, MEDIA_VIDEO_CATEGORIES, videoSource, visibleMedia,
  type MediaAlbum, type MediaBlock, type MediaDisplaySize, type MediaPhoto, type MediaVideo, type MediaVideoCategory, type VideoPlatform
} from '@/lib/media-library';
import { mediaName } from '@/lib/media-groups';
import { LibraryButton, uploadMedia } from '../MediaPicker';
import { uploadVideo } from '../upload-media';
import { PF, Switch } from '../AdminContentEditors';
import { ask } from './kit';
import { matches } from './ui';

const RASTER_IMAGE = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g)$/;
const FOCUS_OPTS = [
  { value: '', label: 'Giữa ảnh (mặc định)' },
  { value: 'top', label: 'Phía trên (giữ khuôn mặt ở trên)' },
  { value: 'bottom', label: 'Phía dưới' },
  { value: 'left', label: 'Bên trái' },
  { value: 'right', label: 'Bên phải' }
];
const PLATFORM_LABEL: Record<VideoPlatform, string> = {
  youtube: 'YouTube',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  upload: 'Video tải lên'
};
const SIZE_BADGE: Record<MediaDisplaySize, string> = {
  '': '',
  ratio: 'Tỉ lệ gốc',
  original: 'Kích cỡ gốc'
};
const PAGE_SIZE = 30;
const todayVN = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);
const cleanFileTitle = (name: string) => name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);

export function MediaPageScreen({
  draft, setDraft, tab = 'video', saveBar, compact = false
}: {
  draft: SiteData;
  setDraft: (d: SiteData) => void;
  tab?: string;
  saveBar?: ReactNode;
  compact?: boolean;
}) {
  const media = block(draft, 'media');
  const edited = savedBlock(draft, 'media') !== undefined;
  const visible = useMemo(() => visibleMedia(media), [media]);
  const [innerTab, setInnerTab] = useState<'video' | 'hinh-anh' | 'trang'>('video');
  const activeTab = compact ? innerTab : (tab === 'hinh-anh' || tab === 'trang' ? tab : 'video');

  const update = (patch: Partial<MediaBlock>) => setDraft(withBlock(draft, 'media', { ...media, ...patch }));

  /* ---------------- State: Thêm nhanh / tải lên & lọc Video ---------------- */
  const [vUrl, setVUrl] = useState('');
  const [vTitle, setVTitle] = useState('');
  const [vCat, setVCat] = useState<MediaVideoCategory>('su-kien');
  const [vDate, setVDate] = useState(todayVN);
  const [vPlace, setVPlace] = useState('');
  const [vOriginal, setVOriginal] = useState(false);
  const [vBusy, setVBusy] = useState(false);
  const [vErr, setVErr] = useState('');
  const [vFilterCat, setVFilterCat] = useState('');
  const [vFilterPlat, setVFilterPlat] = useState('');
  const [vQuery, setVQuery] = useState('');
  const [vLimit, setVLimit] = useState(PAGE_SIZE);
  const [openVideo, setOpenVideo] = useState<number | null>(null);
  const videoFileInput = useRef<HTMLInputElement>(null);

  const parsedNewVideo = useMemo(() => (vUrl.trim() ? videoSource(vUrl.trim()) : null), [vUrl]);
  const duplicateVideo = useMemo(
    () => (parsedNewVideo ? media.videos.some(x => videoSource(x.url)?.watch === parsedNewVideo.watch) : false),
    [parsedNewVideo, media.videos]
  );

  const addQuickVideo = () => {
    if (!parsedNewVideo || !vTitle.trim() || media.videos.length >= MEDIA_MAX_VIDEOS) return;
    const item: MediaVideo = {
      title: vTitle.trim(),
      category: vCat,
      date: vDate,
      place: vPlace.trim(),
      url: vUrl.trim(),
      cover: '',
      link: '',
      visible: true,
      ...(vOriginal ? { size: 'original' } : {})
    };
    update({ videos: [item, ...media.videos] });
    setVUrl('');
    setVTitle('');
    setVPlace('');
    setVErr('');
    setVFilterCat('');
    setVQuery('');
    setOpenVideo(0);
  };

  const uploadVideoFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setVBusy(true);
    setVErr('');
    const added: MediaVideo[] = [];
    const targetCat: MediaVideoCategory = MEDIA_VIDEO_CATEGORIES.some(c => c.value === vFilterCat) ? (vFilterCat as MediaVideoCategory) : vCat;
    try {
      for (const file of Array.from(files)) {
        if (media.videos.length + added.length >= MEDIA_MAX_VIDEOS) break;
        const url = await uploadVideo(file);
        const autoTitle = (files.length === 1 && vTitle.trim()) ? vTitle.trim() : (cleanFileTitle(file.name) || 'Video DANAVA');
        added.push({
          title: autoTitle,
          category: targetCat,
          date: vDate || todayVN(),
          place: vPlace.trim(),
          url,
          cover: '',
          link: '',
          visible: true,
          ...(vOriginal ? { size: 'original' } : {})
        });
      }
      if (added.length) {
        update({ videos: [...added, ...media.videos] });
        if (files.length === 1) setVTitle('');
        setVFilterCat('');
        setVQuery('');
        setOpenVideo(0);
      }
    } catch (e) {
      setVErr(e instanceof Error ? e.message : 'Không tải được video.');
    }
    setVBusy(false);
  };

  /* ---------------- State: Thêm nhanh / tải lên & lọc Hình ảnh ---------------- */
  const [pAlbum, setPAlbum] = useState<MediaAlbum>('su-kien');
  const [pOriginal, setPOriginal] = useState(false);
  const [pFilterAlbum, setPFilterAlbum] = useState('');
  const [pQuery, setPQuery] = useState('');
  const [pBusy, setPBusy] = useState(false);
  const [pErr, setPErr] = useState('');
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);

  const addPhotoFromUrl = (url: string, suggestedTitle = '') => {
    if (!RASTER_IMAGE.test(url)) {
      setPErr('Trang Hình ảnh & Video chỉ dùng ảnh chụp (WebP, PNG, JPG), không dùng biểu tượng SVG.');
      return;
    }
    if (media.photos.length >= MEDIA_MAX_PHOTOS) {
      setPErr(`Đã đạt tối đa ${MEDIA_MAX_PHOTOS} ảnh.`);
      return;
    }
    setPErr('');
    const targetAlbum: MediaAlbum = MEDIA_ALBUMS.some(a => a.value === pFilterAlbum) ? (pFilterAlbum as MediaAlbum) : pAlbum;
    const caption = suggestedTitle || mediaName(url);
    const next: MediaPhoto = {
      image: url,
      album: targetAlbum,
      caption,
      alt: caption,
      focus: '',
      link: '',
      visible: true,
      ...(pOriginal ? { size: 'original' } : {})
    };
    update({ photos: [next, ...media.photos] });
    setPQuery('');
    setOpenPhoto(0);
  };

  const uploadNewPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    setPBusy(true);
    setPErr('');
    const added: MediaPhoto[] = [];
    const targetAlbum: MediaAlbum = MEDIA_ALBUMS.some(a => a.value === pFilterAlbum) ? (pFilterAlbum as MediaAlbum) : pAlbum;
    try {
      for (const file of Array.from(files)) {
        if (media.photos.length + added.length >= MEDIA_MAX_PHOTOS) break;
        const url = await uploadMedia(file, { original: pOriginal });
        const title = cleanFileTitle(file.name) || 'Ảnh hoạt động DANAVA';
        added.push({
          image: url,
          album: targetAlbum,
          caption: title,
          alt: title,
          focus: '',
          link: '',
          visible: true,
          ...(pOriginal ? { size: 'original' } : {})
        });
      }
      if (added.length) {
        update({ photos: [...added, ...media.photos] });
        setPQuery('');
        setOpenPhoto(0);
      }
    } catch (e) {
      setPErr(e instanceof Error ? e.message : 'Không tải được ảnh.');
    }
    setPBusy(false);
  };

  /* ---------------- Danh sách Video đã lọc (giữ index gốc) ---------------- */
  const indexedVideos = useMemo(() => media.videos.map((v, idx) => ({ v, idx, src: videoSource(v.url) })), [media.videos]);
  const shownVideos = useMemo(() => indexedVideos.filter(({ v, src }) => {
    if (vFilterCat === '__hidden') { if (v.visible) return false; }
    else if (vFilterCat && (v.category || 'danava') !== vFilterCat) return false;
    if (vFilterPlat && src?.platform !== vFilterPlat) return false;
    const catLabel = MEDIA_VIDEO_CATEGORIES.find(c => c.value === v.category)?.label || '';
    return matches(vQuery, v.title, v.place, v.url, v.date || '', catLabel, src?.platform || '');
  }), [indexedVideos, vFilterCat, vFilterPlat, vQuery]);

  /* ---------------- Danh sách Ảnh đã lọc (giữ index gốc) ---------------- */
  const indexedPhotos = useMemo(() => media.photos.map((p, idx) => ({ p, idx })), [media.photos]);
  const shownPhotos = useMemo(() => indexedPhotos.filter(({ p }) => {
    if (pFilterAlbum === '__hidden') { if (p.visible) return false; }
    else if (pFilterAlbum && p.album !== pFilterAlbum) return false;
    const albumLabel = MEDIA_ALBUMS.find(a => a.value === p.album)?.label || '';
    return matches(pQuery, p.caption, p.alt, p.image, p.link, albumLabel);
  }), [indexedPhotos, pFilterAlbum, pQuery]);

  const setVideoAt = (idx: number, patch: Partial<MediaVideo>) =>
    update({ videos: media.videos.map((x, i) => (i === idx ? { ...x, ...patch } : x)) });
  const moveVideo = (idx: number, to: number) => {
    if (to < 0 || to >= media.videos.length) return;
    const next = [...media.videos];
    const [picked] = next.splice(idx, 1);
    next.splice(to, 0, picked);
    update({ videos: next });
    setOpenVideo(to);
  };
  const removeVideo = async (idx: number) => {
    const v = media.videos[idx];
    if (!(await ask(`Xóa video “${v?.title || `Video ${idx + 1}`}”?`, { body: 'Thay đổi áp dụng lên website sau khi Lưu nháp / Xuất bản.', confirmLabel: 'Xóa video' }))) return;
    update({ videos: media.videos.filter((_, i) => i !== idx) });
    if (openVideo === idx) setOpenVideo(null);
  };

  const setPhotoAt = (idx: number, patch: Partial<MediaPhoto>) =>
    update({ photos: media.photos.map((x, i) => (i === idx ? { ...x, ...patch } : x)) });
  const movePhoto = (idx: number, to: number) => {
    if (to < 0 || to >= media.photos.length) return;
    const next = [...media.photos];
    const [picked] = next.splice(idx, 1);
    next.splice(to, 0, picked);
    update({ photos: next });
    setOpenPhoto(to);
  };
  const removePhoto = async (idx: number) => {
    const p = media.photos[idx];
    if (!(await ask(`Gỡ ảnh “${p?.caption || `Ảnh ${idx + 1}`}” khỏi trang?`, { body: 'Ảnh chỉ được gỡ khỏi trang /hinh-anh-video/, file gốc trong Thư viện ảnh vẫn giữ nguyên.', confirmLabel: 'Gỡ khỏi trang' }))) return;
    update({ photos: media.photos.filter((_, i) => i !== idx) });
    if (openPhoto === idx) setOpenPhoto(null);
  };

  return (
    <div className="blk-stack mds">
      {/* Thanh trạng thái & lối tắt */}
      {!compact && (
        <section className="admin-panel mds-head">
          <div className="panel-heading">
            <div>
              <h2><Film size={19} aria-hidden="true" /> Trang Hình ảnh & Video</h2>
              <p className="field-note">
                Đang hiển thị công khai <b>{visible.videos.length}</b> video và <b>{visible.photos.length}</b> ảnh tại <code>/hinh-anh-video/</code>
                {!media.visible && ' · Trang đang TẮT hiển thị'}. Sửa xong bấm <b>Lưu nháp</b> hoặc <b>Xuất bản</b> để áp dụng.
              </p>
            </div>
            <div className="mds-head__btns">
              <Link className="admin-secondary" href="/admin/chinh-sua/?path=%2Fhinh-anh-video%2F"><Pencil size={14} /> Sửa trực tiếp trên trang</Link>
              <a className="admin-secondary" href="/hinh-anh-video/" target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Mở /hinh-anh-video/</a>
            </div>
          </div>
        </section>
      )}

      {/* Bộ chuyển tab nội bộ khi nhúng trong ngăn Thiết lập trang của LiveEditor */}
      {compact && (
        <div className="tpl-tabs" role="tablist" aria-label="Phần quản lý Hình ảnh & Video">
          <button type="button" role="tab" aria-selected={activeTab === 'video'} className={activeTab === 'video' ? 'is-on' : ''} onClick={() => setInnerTab('video')}>
            Video <small>{media.videos.length}</small>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'hinh-anh'} className={activeTab === 'hinh-anh' ? 'is-on' : ''} onClick={() => setInnerTab('hinh-anh')}>
            Hình ảnh <small>{media.photos.length}</small>
          </button>
          <button type="button" role="tab" aria-selected={activeTab === 'trang'} className={activeTab === 'trang' ? 'is-on' : ''} onClick={() => setInnerTab('trang')}>
            Tiêu đề & chữ
          </button>
        </div>
      )}

      {/* ==================== TAB 1: VIDEO ==================== */}
      {activeTab === 'video' && (
        <>
          <section className="admin-panel mds-quick">
            <div className="panel-heading">
              <h3><Plus size={17} aria-hidden="true" /> Tải lên hoặc thêm link Video mới</h3>
              <span className="adm-pill adm-pill--muted">{media.videos.length}/{MEDIA_MAX_VIDEOS} video</span>
            </div>
            <p className="field-note">
              Bạn có thể <b>tải trực tiếp file video từ máy</b> (<code>.mp4</code>, <code>.webm</code>, <code>.mov</code> tối đa 50 MB) hoặc dán link từ <b>YouTube</b>, <b>Facebook</b>, <b>TikTok</b>. Bật <b>Hiện theo kích cỡ gốc</b> nếu muốn video giữ nguyên khung hình thật, không bị cắt theo ô lưới.
            </p>
            <div className="mds-quick__grid">
              <label className="pf-field">
                <span>Tiêu đề video (tự lấy tên file nếu để trống khi tải lên)</span>
                <input value={vTitle} maxLength={200} placeholder="vd. Highlight sự kiện Kick-off 2026" onChange={e => setVTitle(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && parsedNewVideo && vTitle.trim()) { e.preventDefault(); addQuickVideo(); } }} />
              </label>
              <label className="pf-field">
                <span>Nhóm video</span>
                <select value={MEDIA_VIDEO_CATEGORIES.some(c => c.value === vFilterCat) ? vFilterCat : vCat} onChange={e => setVCat(e.target.value as MediaVideoCategory)}>
                  {MEDIA_VIDEO_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </label>
              <label className="pf-field">
                <span>Ngày đăng</span>
                <input type="date" value={vDate} onChange={e => setVDate(e.target.value)} />
              </label>
              <label className="pf-field">
                <span>Địa điểm / chương trình (tùy chọn)</span>
                <input value={vPlace} maxLength={120} placeholder="vd. DANAVA Solutions · Đà Nẵng" onChange={e => setVPlace(e.target.value)} />
              </label>
              <label className="pf-field pf-field--wide">
                <span>Hoặc dán link video (YouTube, Facebook, TikTok)</span>
                <input
                  value={vUrl}
                  maxLength={400}
                  placeholder="https://www.youtube.com/shorts/… · https://www.facebook.com/reel/… · https://www.tiktok.com/@…/video/…"
                  onChange={e => setVUrl(e.target.value)}
                />
              </label>
              {vUrl.trim() && (
                <div className="pf-field pf-field--wide mds-check">
                  {parsedNewVideo ? (
                    <div className="mds-preview-ok">
                      {parsedNewVideo.thumb && <img src={parsedNewVideo.thumb} alt="" width={64} height={44} referrerPolicy="no-referrer" />}
                      <div>
                        <b><Check size={14} /> Đã nhận diện: {PLATFORM_LABEL[parsedNewVideo.platform]}{parsedNewVideo.platform !== 'upload' ? ` · ${parsedNewVideo.vertical ? 'Khung dọc 9:16 (Shorts/Reel)' : 'Khung ngang 16:9'}` : ''}</b>
                        {duplicateVideo
                          ? <small className="mds-warn">Lưu ý: Video này đã tồn tại trong danh sách bên dưới.</small>
                          : !parsedNewVideo.thumb && parsedNewVideo.platform !== 'upload' && <small>Facebook / TikTok không cấp sẵn ảnh thu nhỏ — sau khi thêm bạn có thể chọn Ảnh bìa riêng nếu muốn.</small>}
                      </div>
                    </div>
                  ) : (
                    <p className="mb-err" role="alert">Chưa nhận diện được link. Hãy tải file video lên hoặc dán đúng link của 1 video trên YouTube / Facebook / TikTok (https://…).</p>
                  )}
                </div>
              )}
            </div>
            <div className="mds-quick__actions">
              <button type="button" className="admin-primary" disabled={vBusy || media.videos.length >= MEDIA_MAX_VIDEOS} onClick={() => videoFileInput.current?.click()}>
                <Upload size={15} /> {vBusy ? 'Đang tải video…' : 'Tải file video từ máy (.mp4, .webm, .mov)'}
              </button>
              <input ref={videoFileInput} type="file" hidden multiple accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={e => { void uploadVideoFiles(e.target.files); e.target.value = ''; }} />
              <button type="button" className="admin-secondary" disabled={!parsedNewVideo || !vTitle.trim() || media.videos.length >= MEDIA_MAX_VIDEOS} onClick={addQuickVideo}>
                <Plus size={15} /> Thêm từ link đã dán
              </button>
              <label className={`mds-opt${vOriginal ? ' is-on' : ''}`}>
                <input type="checkbox" checked={vOriginal} onChange={e => setVOriginal(e.target.checked)} />
                <Maximize2 size={14} aria-hidden="true" />
                <span>Hiện theo kích cỡ gốc</span>
              </label>
            </div>
            {vErr && <p className="mb-err" role="alert">{vErr}</p>}
          </section>

          <section className="admin-panel">
            <div className="wp-top">
              <ul className="wp-views" aria-label="Lọc theo nhóm video">
                <li><button type="button" className={!vFilterCat ? 'is-on' : ''} onClick={() => { setVFilterCat(''); setVLimit(PAGE_SIZE); }}>Tất cả <span>({media.videos.length})</span></button></li>
                {MEDIA_VIDEO_CATEGORIES.map(c => {
                  const n = media.videos.filter(v => (v.category || 'danava') === c.value).length;
                  return <li key={c.value}><button type="button" className={vFilterCat === c.value ? 'is-on' : ''} onClick={() => { setVFilterCat(c.value); setVCat(c.value); setVLimit(PAGE_SIZE); }}>{c.label} <span>({n})</span></button></li>;
                })}
                <li><button type="button" className={vFilterCat === '__hidden' ? 'is-on' : ''} onClick={() => { setVFilterCat('__hidden'); setVLimit(PAGE_SIZE); }}>Đang ẩn <span>({media.videos.filter(v => !v.visible).length})</span></button></li>
              </ul>
              <div className="wp-bar__group">
                <select value={vFilterPlat} aria-label="Lọc theo nền tảng" onChange={e => { setVFilterPlat(e.target.value); setVLimit(PAGE_SIZE); }}>
                  <option value="">Mọi nguồn video</option>
                  <option value="upload">Video tải lên</option>
                  <option value="youtube">YouTube</option>
                  <option value="facebook">Facebook</option>
                  <option value="tiktok">TikTok</option>
                </select>
                <div className="mb-search">
                  <Search size={15} aria-hidden="true" />
                  <input type="search" value={vQuery} onChange={e => { setVQuery(e.target.value); setVLimit(PAGE_SIZE); }} placeholder="Tìm tiêu đề, địa điểm, link…" aria-label="Tìm video" />
                </div>
              </div>
            </div>

            <div className="blk-stack">
              {shownVideos.slice(0, vLimit).map(({ v, idx, src }) => (
                <VideoItemCard
                  key={`${idx}-${v.url}`}
                  v={v}
                  idx={idx}
                  total={media.videos.length}
                  src={src}
                  isOpen={openVideo === idx}
                  onToggle={open => setOpenVideo(open ? idx : (openVideo === idx ? null : openVideo))}
                  onChange={patch => setVideoAt(idx, patch)}
                  onMove={to => moveVideo(idx, to)}
                  onRemove={() => void removeVideo(idx)}
                />
              ))}
            </div>
            {!shownVideos.length && <p className="adm-empty">Không có video nào khớp bộ lọc.</p>}
            {shownVideos.length > vLimit && (
              <div className="mb-more">
                <button type="button" onClick={() => setVLimit(n => n + PAGE_SIZE)}>
                  Xem thêm {Math.min(PAGE_SIZE, shownVideos.length - vLimit)} video (còn {shownVideos.length - vLimit})
                </button>
              </div>
            )}
          </section>
        </>
      )}

      {/* ==================== TAB 2: HÌNH ẢNH ==================== */}
      {activeTab === 'hinh-anh' && (
        <>
          <section className="admin-panel mds-quick">
            <div className="panel-heading">
              <h3><ImageIcon size={17} aria-hidden="true" /> Thêm ảnh vào trang /hinh-anh-video/</h3>
              <span className="adm-pill adm-pill--muted">{media.photos.length}/{MEDIA_MAX_PHOTOS} ảnh</span>
            </div>
            <p className="field-note">
              Chọn nhóm ảnh rồi tải một hoặc nhiều ảnh mới từ máy (PNG, JPG, WebP). Khi bật <b>Hiện theo kích cỡ gốc</b>, ảnh tải lên được giữ 100% độ phân giải gốc (tối đa 15 MB) và hiển thị đúng kích thước thật trên trang mà không bị cắt khung.
            </p>
            <div className="mds-bar">
              <label className="pf-field mds-bar__select">
                <span>Thêm vào nhóm ảnh</span>
                <select value={MEDIA_ALBUMS.some(a => a.value === pFilterAlbum) ? pFilterAlbum : pAlbum} onChange={e => setPAlbum(e.target.value as MediaAlbum)}>
                  {MEDIA_ALBUMS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                </select>
              </label>
              <button type="button" className="admin-primary" disabled={pBusy || media.photos.length >= MEDIA_MAX_PHOTOS} onClick={() => uploadInput.current?.click()}>
                <Upload size={15} /> {pBusy ? 'Đang tải ảnh…' : 'Tải ảnh mới từ máy'}
              </button>
              <LibraryButton className="admin-secondary" onPick={url => addPhotoFromUrl(url)}>▦ Chọn ảnh từ thư viện</LibraryButton>
              <label className={`mds-opt${pOriginal ? ' is-on' : ''}`}>
                <input type="checkbox" checked={pOriginal} onChange={e => setPOriginal(e.target.checked)} />
                <Maximize2 size={14} aria-hidden="true" />
                <span>Hiện theo kích cỡ gốc</span>
              </label>
              <input ref={uploadInput} type="file" hidden multiple accept="image/png,image/jpeg,image/webp" onChange={e => { void uploadNewPhotos(e.target.files); e.target.value = ''; }} />
            </div>
            {pErr && <p className="mb-err" role="alert">{pErr}</p>}
          </section>

          <section className="admin-panel">
            <div className="wp-top">
              <ul className="wp-views" aria-label="Lọc theo nhóm ảnh">
                <li><button type="button" className={!pFilterAlbum ? 'is-on' : ''} onClick={() => setPFilterAlbum('')}>Tất cả <span>({media.photos.length})</span></button></li>
                {MEDIA_ALBUMS.map(a => {
                  const n = media.photos.filter(p => p.album === a.value).length;
                  return <li key={a.value}><button type="button" className={pFilterAlbum === a.value ? 'is-on' : ''} onClick={() => { setPFilterAlbum(a.value); setPAlbum(a.value); }}>{a.label} <span>({n})</span></button></li>;
                })}
                <li><button type="button" className={pFilterAlbum === '__hidden' ? 'is-on' : ''} onClick={() => setPFilterAlbum('__hidden')}>Đang ẩn <span>({media.photos.filter(p => !p.visible).length})</span></button></li>
              </ul>
              <div className="mb-search">
                <Search size={15} aria-hidden="true" />
                <input type="search" value={pQuery} onChange={e => setPQuery(e.target.value)} placeholder="Tìm chú thích, mô tả ảnh…" aria-label="Tìm ảnh" />
              </div>
            </div>

            <div className="blk-stack">
              {shownPhotos.map(({ p, idx }) => (
                <PhotoItemCard
                  key={`${idx}-${p.image}`}
                  p={p}
                  idx={idx}
                  total={media.photos.length}
                  isOpen={openPhoto === idx}
                  onToggle={open => setOpenPhoto(open ? idx : (openPhoto === idx ? null : openPhoto))}
                  onChange={patch => setPhotoAt(idx, patch)}
                  onMove={to => movePhoto(idx, to)}
                  onRemove={() => void removePhoto(idx)}
                />
              ))}
            </div>
            {!shownPhotos.length && <p className="adm-empty">Chưa có ảnh nào khớp bộ lọc.</p>}
          </section>
        </>
      )}

      {/* ==================== TAB 3: TIÊU ĐỀ & CÀI ĐẶT TRANG ==================== */}
      {activeTab === 'trang' && (
        <section className="admin-panel">
          <div className="panel-heading">
            <h2>Tiêu đề & chữ trên trang Hình ảnh & Video</h2>
            {edited && (
              <button type="button" className="admin-secondary blk-btn" onClick={async () => {
                if (await ask('Khôi phục toàn bộ trang Hình ảnh & Video về mặc định?', { body: 'Danh sách ảnh, video và chữ tùy chỉnh sẽ quay về mặc định ban đầu (chỉ ghi khi bấm Lưu).', confirmLabel: 'Khôi phục' })) {
                  setDraft(withBlock(draft, 'media', undefined));
                }
              }}>
                <RotateCcw size={15} /> Khôi phục mặc định
              </button>
            )}
          </div>
          <div className="pf">
            <div className="pf-switches">
              <Switch on={media.visible} title="Hiển thị trang Hình ảnh & Video" sub="Tắt khi muốn tạm ngưng hiển thị nội dung thư viện" onChange={v => update({ visible: v })} />
            </div>
            <div className="pf-grid">
              <PF label="Dòng chữ nhỏ phía trên (kicker)" value={media.kicker} max={120} placeholder="Hình ảnh & Video" onChange={kicker => update({ kicker })} />
              <PF label="Tiêu đề trang (đặt *dấu sao* quanh từ muốn nhấn mạnh)" value={media.title} max={200} placeholder="Khoảnh khắc *cùng DANAVA*" onChange={title => update({ title })} />
              <PF label="Câu dẫn đầu trang" value={media.lead} max={600} area wide onChange={lead => update({ lead })} />
              <PF label="Phần video: tiêu đề" value={media.videoTitle} max={160} placeholder="Video" onChange={videoTitle => update({ videoTitle })} />
              <PF label="Phần video: câu dẫn" value={media.videoLead} max={600} area wide onChange={videoLead => update({ videoLead })} />
              <PF label="Lời nhắn khi chưa có video nào bật hiển thị" value={media.videoEmpty} max={400} area wide onChange={videoEmpty => update({ videoEmpty })} />
            </div>
          </div>
        </section>
      )}

      {saveBar}
    </div>
  );
}

/* ---------------- Thẻ từng Video ---------------- */
function VideoItemCard({
  v, idx, total, src, isOpen, onToggle, onChange, onMove, onRemove
}: {
  v: MediaVideo;
  idx: number;
  total: number;
  src: ReturnType<typeof videoSource>;
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  onChange: (patch: Partial<MediaVideo>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [vUploading, setVUploading] = useState(false);
  const [err, setErr] = useState('');
  const thumb = v.cover || src?.thumb || '';
  const catLabel = MEDIA_VIDEO_CATEGORIES.find(c => c.value === (v.category || 'danava'))?.label || 'DANAVA';
  const invalid = v.visible && (!src || !v.title.trim());
  const sizeBadge = SIZE_BADGE[v.size || ''];

  const uploadCover = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr('');
    try { onChange({ cover: await uploadMedia(file, { original: v.size === 'original' }) }); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Lỗi tải ảnh bìa'); }
    setBusy(false);
  };

  const replaceVideoFile = async (file?: File) => {
    if (!file) return;
    setVUploading(true); setErr('');
    try { onChange({ url: await uploadVideo(file) }); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Lỗi tải file video'); }
    setVUploading(false);
  };

  return (
    <details className="adm-card adm-entity" open={isOpen} onToggle={e => onToggle((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <span className={`adm-entity__logo mds-vthumb${src ? ` is-${src.platform}` : ''}`}>
          {thumb ? <img src={thumb} alt="" width={44} height={44} loading="lazy" referrerPolicy="no-referrer" style={{ objectFit: 'cover' }} /> : <Play size={16} />}
        </span>
        <span className="adm-entity__main">
          <b>{v.title || '(Chưa đặt tiêu đề)'}</b>
          <small>
            {catLabel}
            {src ? ` · ${PLATFORM_LABEL[src.platform]}${src.platform !== 'upload' && src.vertical ? ' (9:16)' : ''}` : ' · Link/file chưa hợp lệ'}
            {v.date ? ` · ${v.date}` : ''}
            {v.place ? ` · ${v.place}` : ''}
          </small>
        </span>
        {sizeBadge && <span className="adm-pill adm-pill--blue">{sizeBadge}</span>}
        {invalid && <span className="adm-pill adm-pill--amber">Cần kiểm tra</span>}
        <span className={`adm-pill ${v.visible ? 'adm-pill--green' : 'adm-pill--muted'}`}>{v.visible ? 'Đang hiện' : 'Ẩn'}</span>
      </summary>
      <div className="pf">
        <div className="pf-grid">
          <PF label="Tiêu đề video *" value={v.title} max={200} placeholder="Nhập tiêu đề video" onChange={title => onChange({ title })} />
          <label className="pf-field">
            <span>Nhóm video</span>
            <select value={v.category || ''} onChange={e => onChange({ category: e.target.value as MediaVideoCategory | '' })}>
              <option value="">Tự xếp theo liên kết (mặc định DANAVA)</option>
              {MEDIA_VIDEO_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className="pf-field pf-field--wide">
            <span>Kích cỡ hiển thị trên trang</span>
            <select value={v.size || ''} onChange={e => onChange({ size: (e.target.value || undefined) as MediaDisplaySize | undefined })}>
              {MEDIA_DISPLAY_SIZES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          <div className="pf-field pf-field--wide eq-files">
            <div className="eq-file">
              <span>Nguồn video (dán link YouTube / Facebook / TikTok hoặc tải file .mp4, .webm, .mov) *</span>
              <input value={v.url} maxLength={400} placeholder="https://www.youtube.com/… hoặc /assets/uploads/….mp4" onChange={e => onChange({ url: e.target.value.trim() })} />
              {src?.platform === 'upload' && (
                <video src={src.watch} poster={v.cover || undefined} controls playsInline preload="metadata" style={{ maxWidth: '100%', maxHeight: 220, borderRadius: 8, background: '#000' }} />
              )}
              <div className="eq-file__btns">
                <label className="ps-libbtn">
                  {vUploading ? 'Đang tải video…' : '↑ Tải file video khác (.mp4, .webm, .mov)'}
                  <input type="file" hidden accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" onChange={e => { void replaceVideoFile(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
            </div>
          </div>
          {v.url && !src && (
            <p className="mb-err pf-field--wide" role="alert">
              Nguồn video chưa hợp lệ. Hãy tải file video (.mp4, .webm, .mov) hoặc dán đúng link của 1 video trên YouTube, Facebook hoặc TikTok.
            </p>
          )}
          <label className="pf-field">
            <span>Ngày đăng (mới nhất hiện trước)</span>
            <input type="date" value={v.date || ''} onChange={e => onChange({ date: e.target.value })} />
          </label>
          <PF label="Dòng nhỏ phía trên (địa điểm / chương trình)" value={v.place} max={120} placeholder="vd. DANAVA Solutions" onChange={place => onChange({ place })} />
          <PF label='Liên kết "Xem thêm" (tùy chọn: /du-an/… hoặc https://…)' value={v.link} max={300} wide placeholder="/giai-phap/su-kien-truyen-thong/" onChange={link => onChange({ link: link.trim() })} />
          <div className="pf-field pf-field--wide eq-files">
            <div className="eq-file">
              <span>Ảnh bìa riêng (tùy chọn — khuyên dùng cho video Facebook / TikTok)</span>
              {(v.cover || src?.thumb) && (
                <img src={v.cover || src?.thumb} alt="" referrerPolicy="no-referrer" style={{ maxHeight: 140, borderRadius: 8, objectFit: 'cover' }} />
              )}
              <div className="eq-file__btns">
                <LibraryButton className="ps-libbtn" value={v.cover} onPick={cover => {
                  if (!RASTER_IMAGE.test(cover)) { setErr('Ảnh bìa chỉ dùng định dạng WebP, PNG hoặc JPG.'); return; }
                  setErr(''); onChange({ cover });
                }}>▦ Chọn từ thư viện</LibraryButton>
                <label className="ps-libbtn">
                  {busy ? 'Đang tải…' : '↑ Tải ảnh bìa'}
                  <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => { void uploadCover(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
                {v.cover && <button type="button" className="pf-delete" onClick={() => onChange({ cover: '' })}>Dùng lại mặc định</button>}
              </div>
            </div>
          </div>
        </div>
        {err && <p className="mb-err" role="alert">{err}</p>}
        <div className="pf-switches">
          <Switch on={v.visible} title="Hiển thị trên website" sub="Tắt để tạm ẩn video này khỏi /hinh-anh-video/" onChange={visible => onChange({ visible })} />
        </div>
        <div className="pf-foot" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="ps-libbtn" disabled={idx === 0} onClick={() => onMove(idx - 1)}><ArrowUp size={14} /> Lên</button>
          <button type="button" className="ps-libbtn" disabled={idx === total - 1} onClick={() => onMove(idx + 1)}><ArrowDown size={14} /> Xuống</button>
          {idx > 1 && <button type="button" className="ps-libbtn" onClick={() => onMove(0)}>⇈ Đưa lên đầu</button>}
          {src && <a className="ps-libbtn" href={src.watch} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> {src.platform === 'upload' ? 'Mở file video' : `Mở trên ${PLATFORM_LABEL[src.platform]}`}</a>}
          <button type="button" className="pf-delete" onClick={onRemove}><Trash2 size={14} /> Xóa video</button>
        </div>
      </div>
    </details>
  );
}

/* ---------------- Thẻ từng Hình ảnh ---------------- */
function PhotoItemCard({
  p, idx, total, isOpen, onToggle, onChange, onMove, onRemove
}: {
  p: MediaPhoto;
  idx: number;
  total: number;
  isOpen: boolean;
  onToggle: (open: boolean) => void;
  onChange: (patch: Partial<MediaPhoto>) => void;
  onMove: (to: number) => void;
  onRemove: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const albumLabel = MEDIA_ALBUMS.find(a => a.value === p.album)?.label || p.album;
  const sizeBadge = SIZE_BADGE[p.size || ''];
  const keepOriginal = p.size === 'original';

  const upload = async (file?: File) => {
    if (!file) return;
    setBusy(true); setErr('');
    try { onChange({ image: await uploadMedia(file, { original: keepOriginal }) }); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Lỗi tải ảnh'); }
    setBusy(false);
  };

  return (
    <details className="adm-card adm-entity" open={isOpen} onToggle={e => onToggle((e.currentTarget as HTMLDetailsElement).open)}>
      <summary>
        <span className="adm-entity__logo">
          {p.image ? <img src={p.image} alt="" width={44} height={44} loading="lazy" style={{ objectFit: 'cover', objectPosition: p.focus || undefined }} /> : <ImageIcon size={18} />}
        </span>
        <span className="adm-entity__main">
          <b>{p.caption || mediaName(p.image) || `Ảnh ${idx + 1}`}</b>
          <small>{albumLabel} · {p.image || 'Chưa chọn ảnh'}</small>
        </span>
        {sizeBadge && <span className="adm-pill adm-pill--blue">{sizeBadge}</span>}
        <span className={`adm-pill ${p.visible ? 'adm-pill--green' : 'adm-pill--muted'}`}>{p.visible ? 'Đang hiện' : 'Ẩn'}</span>
      </summary>
      <div className="pf">
        <div className="pf-grid">
          <div className="pf-field pf-field--wide eq-files">
            <div className="eq-file">
              <span>Ảnh hiển thị</span>
              {p.image && (
                <img
                  src={p.image}
                  alt={p.alt || p.caption}
                  style={p.size ? { maxWidth: '100%', maxHeight: 240, width: 'auto', height: 'auto', borderRadius: 10, objectFit: 'contain' } : { maxHeight: 180, borderRadius: 10, objectFit: 'cover', objectPosition: p.focus || undefined }}
                />
              )}
              <div className="eq-file__btns">
                <LibraryButton className="ps-libbtn" value={p.image} onPick={image => {
                  if (!RASTER_IMAGE.test(image)) { setErr('Chỉ chọn ảnh WebP, PNG hoặc JPG (không dùng SVG).'); return; }
                  setErr(''); onChange({ image });
                }}>▦ Chọn từ thư viện</LibraryButton>
                <label className="ps-libbtn">
                  {busy ? 'Đang tải…' : `↑ Tải ảnh mới${keepOriginal ? ' (giữ độ phân giải gốc)' : ''}`}
                  <input type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }} />
                </label>
              </div>
            </div>
          </div>
          <label className="pf-field">
            <span>Nhóm ảnh</span>
            <select value={p.album} onChange={e => onChange({ album: e.target.value })}>
              {MEDIA_ALBUMS.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
          </label>
          <label className="pf-field">
            <span>Kích cỡ hiển thị trên trang</span>
            <select value={p.size || ''} onChange={e => onChange({ size: (e.target.value || undefined) as MediaDisplaySize | undefined })}>
              {MEDIA_DISPLAY_SIZES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>
          {!p.size && (
            <label className="pf-field pf-field--wide">
              <span>Phần cần giữ khi ảnh cắt theo khung lưới</span>
              <select value={p.focus} onChange={e => onChange({ focus: e.target.value })}>
                {FOCUS_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </label>
          )}
          <PF label="Chú thích hiện trên ảnh" value={p.caption} max={200} placeholder="vd. Gala tri ân khách hàng" onChange={caption => onChange({ caption })} />
          <PF label="Mô tả ảnh (alt cho Google & người khiếm thị)" value={p.alt} max={240} placeholder="Mô tả ngắn gọn nội dung bức ảnh" onChange={alt => onChange({ alt })} />
          <PF label='Liên kết "Xem thêm" khi mở ảnh lớn (tùy chọn)' value={p.link} max={300} wide placeholder="/du-an/… hoặc https://…" onChange={link => onChange({ link: link.trim() })} />
        </div>
        {err && <p className="mb-err" role="alert">{err}</p>}
        <div className="pf-switches">
          <Switch on={p.visible} title="Hiển thị trên website" sub={`Hiện trong nhóm “${albumLabel}” trên trang /hinh-anh-video/`} onChange={visible => onChange({ visible })} />
        </div>
        <div className="pf-foot" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="ps-libbtn" disabled={idx === 0} onClick={() => onMove(idx - 1)}><ArrowUp size={14} /> Lên</button>
          <button type="button" className="ps-libbtn" disabled={idx === total - 1} onClick={() => onMove(idx + 1)}><ArrowDown size={14} /> Xuống</button>
          {idx > 1 && <button type="button" className="ps-libbtn" onClick={() => onMove(0)}>⇈ Đưa lên đầu</button>}
          <button type="button" className="pf-delete" onClick={onRemove}><Trash2 size={14} /> Gỡ khỏi trang</button>
        </div>
      </div>
    </details>
  );
}
