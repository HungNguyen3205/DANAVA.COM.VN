'use client';
/**
 * Thanh tương tác bài viết (kiểu báo điện tử): Thả cảm xúc · Chia sẻ · Lưu bài · In bài.
 * - variant "rail": cột dọc dính bên trái thẻ bài (màn rộng); variant "bar": hàng ngang cuối bài (điện thoại / màn hẹp).
 *   Hai bản dùng chung một kho trạng thái theo slug (bấm ở bản này, bản kia và số "thích" ở hàng meta đổi theo).
 * - Cảm xúc lưu trên máy chủ (app/api/blog/reactions): mã khách ngẫu nhiên chỉ tạo khi khách bấm thả cảm xúc lần đầu,
 *   giữ trong localStorage của trình duyệt; máy chủ chỉ lưu mã băm. Cập nhật lạc quan, lỗi thì trả lại như cũ.
 * - Lưu bài: chỉ trong localStorage (danh sách slug), không gửi đi đâu. Analytics chỉ ghi tên sự kiện + loại thao tác.
 * CSS: app/(site)/site-blog.css (tiền tố s-acts).
 */
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as RPointerEvent, type RefObject } from 'react';
import { Bookmark, BookmarkCheck, Check, ChevronUp, Link2, Printer, Share2, ThumbsUp } from 'lucide-react';
import { applyReaction, emptyCounts, nextReaction, REACTION_EMOJI, REACTIONS, type Reaction, type ReactionCounts } from '@/lib/post-reactions';
import { trackEvent } from './track';

export type ArticleActionLabels = {
  group: string; like: string; love: string; useful: string; wow: string; pick: string;
  share: string; native: string; copy: string; copied: string; save: string; saved: string; print: string; error: string; likes: string;
};

type State = { counts: ReactionCounts; mine: Reaction | null; busy: boolean; saved: boolean; error: string };
type Store = { state: State; server: State; listeners: Set<() => void>; loaded: boolean };

const API = '/api/blog/reactions/';
const READER_KEY = 'danava-reader';
const SAVED_KEY = 'danava-saved-posts';
const stores = new Map<string, Store>();

function storeFor(slug: string, initial: ReactionCounts | null): Store {
  const fresh = (): Store => {
    const state: State = { counts: initial || emptyCounts(), mine: null, busy: false, saved: false, error: '' };
    return { state, server: state, listeners: new Set(), loaded: false };
  };
  // Trên máy chủ không giữ kho chung (module dùng chung giữa các yêu cầu → số cũ của yêu cầu trước)
  if (typeof window === 'undefined') return fresh();
  let s = stores.get(slug);
  if (!s) { s = fresh(); stores.set(slug, s); }
  return s;
}
function update(s: Store, patch: Partial<State>) {
  s.state = { ...s.state, ...patch };
  s.listeners.forEach(l => l());
}

const readSaved = (): string[] => { try { const v = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : []; } catch { return []; } };
const readerId = (create: boolean) => {
  try {
    let id = localStorage.getItem(READER_KEY);
    if (!id && create) { id = crypto.randomUUID(); localStorage.setItem(READER_KEY, id); }
    return id || '';
  } catch { return ''; }
};

/** Kho trạng thái chung của một bài; lần gắn đầu tiên tải số đếm + cảm xúc của khách này. */
function useArticleStore(slug: string, initial: ReactionCounts | null) {
  const s = storeFor(slug, initial);
  const state = useSyncExternalStore(
    useCallback(l => { s.listeners.add(l); return () => { s.listeners.delete(l); }; }, [s]),
    () => s.state,
    () => s.server
  );
  useEffect(() => {
    if (s.loaded) return;
    s.loaded = true;
    update(s, { saved: readSaved().includes(slug) });
    const reader = readerId(false);
    fetch(`${API}?slug=${encodeURIComponent(slug)}`, { cache: 'no-store', headers: reader ? { 'X-Reader-Id': reader } : {} })
      .then(r => (r.ok ? r.json() : null))
      .then((d: { counts?: ReactionCounts; mine?: Reaction | null } | null) => { if (d?.counts && !s.state.busy) update(s, { counts: d.counts, mine: d.mine ?? null }); })
      .catch(() => {});
    const onStorage = (e: StorageEvent) => { if (e.key === SAVED_KEY) update(s, { saved: readSaved().includes(slug) }); };
    addEventListener('storage', onStorage);
    // Rời trang: lần mở lại bài này tải lại số mới
    return () => { removeEventListener('storage', onStorage); s.loaded = false; };
  }, [s, slug]);

  const react = useCallback(async (pick: Reaction) => {
    const before = s.state;
    if (before.busy) return;
    const next = nextReaction(before.mine, pick);
    update(s, { busy: true, error: '', mine: next, counts: applyReaction(before.counts, before.mine, next) });
    if (next) trackEvent('blog_reaction', { reaction: next });
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, visitor: readerId(true), reaction: next }) });
      const d = await r.json().catch(() => null) as { counts?: ReactionCounts; mine?: Reaction | null; error?: string } | null;
      if (!r.ok || !d?.counts) throw new Error(d?.error || '');
      update(s, { busy: false, counts: d.counts, mine: d.mine ?? null });
    } catch (e) {
      // Chưa ghi được: trả lại đúng trạng thái trước khi bấm
      update(s, { busy: false, counts: before.counts, mine: before.mine, error: (e as Error).message || 'error' });
    }
  }, [s, slug]);

  const toggleSave = useCallback(() => {
    const list = readSaved().filter(x => x !== slug);
    const saved = !s.state.saved;
    if (saved) list.unshift(slug);
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(list.slice(0, 200))); } catch { return; }
    update(s, { saved });
    if (saved) trackEvent('blog_save');
  }, [s, slug]);

  return { state, react, toggleSave };
}

const fmt = (n: number) => n.toLocaleString('vi-VN');
const FbIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" /></svg>;
const shareUrl = (fallback: string) => { try { return location.origin + location.pathname; } catch { return fallback; } };

/** Đóng khung bật lên khi bấm ra ngoài hoặc nhấn Esc. */
function useDismiss(open: boolean, close: () => void, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); };
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key); };
  }, [open, close, ref]);
}

export function ArticleActions({ slug, url, title, initial, labels, variant }: {
  slug: string; url: string; title: string; initial: ReactionCounts | null; labels: ArticleActionLabels; variant: 'rail' | 'bar';
}) {
  const { state, react, toggleSave } = useArticleStore(slug, initial);
  const [picker, setPicker] = useState(false);
  const [share, setShare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  const reactBox = useRef<HTMLDivElement>(null);
  const shareBox = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressed = useRef(false);
  useEffect(() => setNative(typeof navigator.share === 'function'), []);
  useDismiss(picker, useCallback(() => setPicker(false), []), reactBox);
  useDismiss(share, useCallback(() => setShare(false), []), shareBox);
  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); if (pressTimer.current) clearTimeout(pressTimer.current); }, []);

  const name: Record<Reaction, string> = { like: labels.like, love: labels.love, useful: labels.useful, wow: labels.wow };
  const { counts, mine, busy, saved, error } = state;
  const rail = variant === 'rail';

  // Chuột: rê vào nút thích mở bảng cảm xúc; cảm ứng: giữ ~0,45 giây
  const hover = (open: boolean) => (e: RPointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setPicker(open), open ? 350 : 300);
  };
  const pressStart = (e: RPointerEvent) => {
    if (e.pointerType === 'mouse') return;
    longPressed.current = false;
    pressTimer.current = setTimeout(() => { longPressed.current = true; setPicker(true); }, 450);
  };
  const pressEnd = () => { if (pressTimer.current) clearTimeout(pressTimer.current); };
  const mainClick = () => {
    if (longPressed.current) { longPressed.current = false; return; }
    setPicker(false);
    void react(mine || 'like');
  };
  const pick = (r: Reaction) => { setPicker(false); void react(r); };

  const copy = async () => {
    const link = shareUrl(url);
    trackEvent('blog_share', { method: 'copy' });
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { prompt(labels.copy, link); }
  };
  const nativeShare = async () => {
    trackEvent('blog_share', { method: 'native' });
    setShare(false);
    try { await navigator.share({ title, url: shareUrl(url) }); } catch { /* người dùng đóng hộp chia sẻ */ }
  };
  const doPrint = () => { trackEvent('blog_print'); window.print(); };

  const mineLabel = mine ? name[mine] : labels.like;
  return (
    <div className={`s-acts s-acts--${variant}`} role="group" aria-label={labels.group}>
      {/* Thả cảm xúc */}
      <div className="s-acts__item s-acts__react" ref={reactBox} onPointerEnter={hover(true)} onPointerLeave={hover(false)}>
        <button
          type="button" className={`s-acts__btn s-acts__like${mine ? ' is-on' : ''}`} aria-pressed={!!mine} aria-busy={busy || undefined}
          aria-label={`${mineLabel}${counts.total ? ` (${fmt(counts.total)})` : ''}`} data-tip={mineLabel}
          onClick={mainClick} onPointerDown={pressStart} onPointerUp={pressEnd} onPointerCancel={pressEnd} onContextMenu={e => { if (longPressed.current) e.preventDefault(); }}
        >
          <span className="s-acts__ico s-acts__ico--like" aria-hidden="true">{mine && mine !== 'like' ? <span className="s-acts__emoji">{REACTION_EMOJI[mine]}</span> : <ThumbsUp />}</span>
          {rail ? (counts.total > 0 && <span className="s-acts__count">{fmt(counts.total)}</span>) : <span className="s-acts__text">{mineLabel}{counts.total > 0 && <b> · {fmt(counts.total)}</b>}</span>}
        </button>
        <button type="button" className="s-acts__more" aria-label={labels.pick} aria-expanded={picker} aria-haspopup="true" onClick={() => setPicker(v => !v)}><ChevronUp aria-hidden="true" /></button>
        {picker && (
          <div className="s-acts__pop s-acts__picker" role="group" aria-label={labels.pick}>
            {REACTIONS.map(r => (
              <button key={r} type="button" className={`s-acts__emo${mine === r ? ' is-on' : ''}`} aria-pressed={mine === r} aria-label={`${name[r]}${counts[r] ? ` (${fmt(counts[r])})` : ''}`} data-tip={name[r]} onClick={() => pick(r)}>
                <span aria-hidden="true">{REACTION_EMOJI[r]}</span>
                {counts[r] > 0 && <small aria-hidden="true">{fmt(counts[r])}</small>}
              </button>
            ))}
          </div>
        )}
        <span className="s-acts__sr" role="status" aria-live="polite">{error ? labels.error : ''}</span>
      </div>

      {/* Chia sẻ */}
      <div className="s-acts__item s-acts__share" ref={shareBox}>
        <button type="button" className="s-acts__btn" aria-label={labels.share} aria-expanded={share} aria-haspopup="true" data-tip={labels.share} onClick={() => setShare(v => !v)}>
          <span className="s-acts__ico" aria-hidden="true"><Share2 /></span>{!rail && <span className="s-acts__text">{labels.share}</span>}
        </button>
        {share && (
          <div className="s-acts__pop s-acts__menu">
            <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" onClick={e => { trackEvent('blog_share', { method: 'facebook' }); e.currentTarget.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl(url))}`; setShare(false); }}>
              <span className="s-acts__mi s-acts__mi--fb"><FbIcon /></span>Facebook
            </a>
            {native && <button type="button" onClick={nativeShare}><span className="s-acts__mi"><Share2 aria-hidden="true" /></span>{labels.native}</button>}
            <button type="button" onClick={copy} aria-live="polite"><span className="s-acts__mi">{copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}</span>{copied ? labels.copied : labels.copy}</button>
          </div>
        )}
      </div>

      {/* Lưu bài (chỉ trên trình duyệt này) */}
      <div className="s-acts__item">
        <button type="button" className={`s-acts__btn s-acts__save${saved ? ' is-on' : ''}`} aria-pressed={saved} aria-label={saved ? labels.saved : labels.save} data-tip={saved ? labels.saved : labels.save} onClick={toggleSave}>
          <span className="s-acts__ico" aria-hidden="true">{saved ? <BookmarkCheck /> : <Bookmark />}</span>{!rail && <span className="s-acts__text">{saved ? labels.saved : labels.save}</span>}
        </button>
      </div>

      {/* In bài */}
      <div className="s-acts__item">
        <button type="button" className="s-acts__btn" aria-label={labels.print} data-tip={labels.print} onClick={doPrint}>
          <span className="s-acts__ico" aria-hidden="true"><Printer /></span>{!rail && <span className="s-acts__text">{labels.print}</span>}
        </button>
      </div>
    </div>
  );
}

/** Số "thích" ở hàng meta dưới tiêu đề: cập nhật theo kho chung; 0 thì ẩn. */
export function ArticleLikeCount({ slug, initial, label }: { slug: string; initial: ReactionCounts | null; label: string }) {
  const s = storeFor(slug, initial);
  const state = useSyncExternalStore(
    useCallback(l => { s.listeners.add(l); return () => { s.listeners.delete(l); }; }, [s]),
    () => s.state,
    () => s.server
  );
  if (!state.counts.total) return null;
  return <span className="s-article-likes"><ThumbsUp aria-hidden="true" />{fmt(state.counts.total)} {label}</span>;
}
