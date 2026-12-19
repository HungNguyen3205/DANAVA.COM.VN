'use client';
/**
 * Trạng thái một bài đang soạn: khối nội dung, hoàn tác / làm lại, tự lưu, phát hiện phiên khác, lưu nháp, xuất bản, hẹn giờ.
 *  - Tự lưu (1,5 giây sau lần gõ cuối) ghi vào bảng post_work, không đổi website và không đổi bản nháp chung.
 *  - Trạng thái lưu chỉ lấy từ phản hồi thật của máy chủ. Lỗi mạng: giữ một bản trong trình duyệt và tự thử lại.
 *  - Bài cũ chỉ đổi sang dạng khối khi nội dung thật sự bị sửa (touched).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Post } from '@/lib/content';
import { blocksOf, serializeBlocks, type ArticleBlock } from '@/lib/article';
import { emptyBrief, readBrief, type Brief } from '@/lib/post-check';
import { csrfToken } from '../../adminData';

export type Item = { key: string; b: ArticleBlock };
export type Doc = { post: Post; items: Item[]; touched: boolean };
export type Schedule = { at: number; status: 'cho' | 'dang' | 'loi' | 'xong'; error: string; by: string };
export type Sync = { state: 'moi' | 'cho' | 'dang' | 'da' | 'loi'; at: number; error: string };
export type Conflict = { by: string; at: number; opening: boolean };
type Loaded = { post: Post | null; live: Post | null; base: string; rev: number; work: { post: Post; at: number; by: string; stale: boolean } | null; brief: unknown; schedule: Schedule | null; cron: boolean };
type Outcome = { ok: true; warning: string } | { ok: false; error: string };

let n = 0;
export const newKey = () => `k${Date.now().toString(36)}${(n++).toString(36)}`;
export const toItems = (blocks: ArticleBlock[]): Item[] => blocks.map(b => ({ key: newKey(), b }));
export const toPost = (d: Doc): Post => (d.touched || d.post.format === 2 ? { ...d.post, format: 2, body: serializeBlocks(d.items.map(i => i.b)) } : d.post);
const openDoc = (post: Post): Doc => { const items = toItems(blocksOf(post)); return { post, items: items.length ? items : toItems([{ t: 'p', text: '' }]), touched: false }; };

/** Nội dung bài dạng chuỗi để so sánh, không phụ thuộc thứ tự trường. */
export const stamp = (p: Post | null | undefined): string => (p ? JSON.stringify(Object.entries(p).filter(([, v]) => v !== undefined && v !== '').sort(([a], [b]) => (a < b ? -1 : 1))) : '');

const localKey = (id: string) => `danava-bai-${id}`;
const local = {
  get(id: string): { post: Post; at: number } | null { try { const v = JSON.parse(localStorage.getItem(localKey(id)) || 'null'); return v?.post?.id === id ? v : null; } catch { return null; } },
  set(id: string, post: Post) { try { localStorage.setItem(localKey(id), JSON.stringify({ post, at: Date.now() })); } catch {} },
  clear(id: string) { try { localStorage.removeItem(localKey(id)); } catch {} }
};

class ApiError extends Error { status: number; data: Record<string, unknown>; constructor(status: number, data: Record<string, unknown>, text: string) { super(text); this.status = status; this.data = data; } }
export async function postsApi<T>(method: 'GET' | 'PUT' | 'POST', query: string, body?: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/admin/posts/${query}`, {
      method, cache: 'no-store', signal: AbortSignal.timeout(45_000),
      ...(body ? { headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify(body) } : {})
    });
  } catch { throw new ApiError(0, {}, 'Không kết nối được máy chủ.'); }
  const v = await r.json().catch(() => ({})) as Record<string, unknown>;
  if (!r.ok) throw new ApiError(r.status, v, r.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại ở một tab khác rồi bấm Thử lại.' : typeof v.error === 'string' ? v.error : `Máy chủ báo lỗi ${r.status}.`);
  return v as T;
}

const HISTORY = 100;

export function usePostDoc(id: string, seed: Post | null, onSaved: () => void) {
  const [doc, setDocState] = useState<Doc | null>(null);
  const [brief, setBriefState] = useState<Brief>(emptyBrief);
  const [loadError, setLoadError] = useState('');
  const [live, setLive] = useState<Post | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [cron, setCron] = useState(false);
  const [sync, setSync] = useState<Sync>({ state: 'moi', at: 0, error: '' });
  const [conflict, setConflictState] = useState<Conflict | null>(null);
  const [rescue, setRescue] = useState<{ post: Post; at: number } | null>(null);
  const [busy, setBusy] = useState<'' | 'save' | 'publish' | 'schedule' | 'unschedule'>('');
  const [official, setOfficial] = useState('');

  const ref = useRef<Doc | null>(null), briefRef = useRef<Brief>(brief), conflictRef = useRef<Conflict | null>(null);
  const meta = useRef({ rev: 0, base: '', saved: '', session: newKey() + Math.random().toString(36).slice(2, 8), fails: 0, alive: true });
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const chain = useRef<Promise<unknown>>(Promise.resolve());
  const past = useRef<Doc[]>([]), future = useRef<Doc[]>([]), last = useRef({ tag: '', at: 0 });
  const [, tick] = useState(0);

  const setDoc = (d: Doc) => { ref.current = d; setDocState(d); };
  const setConflict = (c: Conflict | null) => { conflictRef.current = c; setConflictState(c); };
  const payload = () => JSON.stringify([ref.current && toPost(ref.current), briefRef.current]);
  const pending = () => !!ref.current && payload() !== meta.current.saved;

  /* ------------------------------------------------------------- Tải bài */
  const adopt = useCallback((s: Loaded, source: 'work' | 'post') => {
    const post = source === 'work' && s.work ? s.work.post : s.post!;
    const d = openDoc(post);
    ref.current = d; setDocState(d);
    briefRef.current = readBrief(s.brief); setBriefState(briefRef.current);
    meta.current.rev = s.rev; meta.current.base = s.base; meta.current.saved = JSON.stringify([toPost(d), briefRef.current]);
    setLive(s.live); setSchedule(s.schedule); setCron(s.cron); setOfficial(stamp(s.post));
    setSync({ state: source === 'work' && s.work ? 'da' : 'moi', at: source === 'work' && s.work ? s.work.at : 0, error: '' });
  }, []);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const s = await postsApi<Loaded>('GET', `?id=${encodeURIComponent(id)}`);
      if (!meta.current.alive) return;
      if (!s.post && !s.work) {
        if (!seed) { setLoadError('Không tìm thấy bài này. Có thể bài đã bị xóa hoặc chưa từng được lưu.'); const r = local.get(id); if (r) setRescue(r); return; }
        adopt({ ...s, post: seed }, 'post');
        setOfficial('');
      } else {
        adopt(s, s.work ? 'work' : 'post');
        if (s.work?.stale && s.post) setConflict({ by: s.work.by, at: s.work.at, opening: true });
      }
      const r = local.get(id);
      if (r && r.at > (s.work?.at || 0) && JSON.stringify(r.post) !== JSON.stringify(ref.current && toPost(ref.current))) setRescue(r);
    } catch (e) { if (meta.current.alive) setLoadError((e as Error).message); }
    // seed chỉ dùng lúc mở bài mới
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, adopt]);

  /* --------------------------------------------------------------- Tự lưu */
  const push = async (force = false): Promise<boolean> => {
    clearTimeout(timer.current);
    const d = ref.current;
    if (!d || (conflictRef.current && !force)) return false;
    const sent = payload();
    if (sent === meta.current.saved) { setSync(s => (s.state === 'cho' ? { ...s, state: s.at ? 'da' : 'moi' } : s)); return true; }
    const post = toPost(d);
    setSync(s => ({ ...s, state: 'dang', error: '' }));
    try {
      const r = await postsApi<{ rev: number; at: number }>('PUT', '', { post, brief: briefRef.current, rev: meta.current.rev, base: meta.current.base, session: meta.current.session, force });
      meta.current.rev = r.rev; meta.current.saved = sent; meta.current.fails = 0;
      local.clear(id);
      if (!meta.current.alive) return true;
      setRescue(null);
      if (payload() !== sent) { setSync({ state: 'cho', at: r.at, error: '' }); later(); } else setSync({ state: 'da', at: r.at, error: '' });
      return true;
    } catch (e) {
      const x = e as ApiError;
      local.set(id, post);
      if (!meta.current.alive) return false;
      if (x.status === 409) { setConflict({ by: String(x.data.by || ''), at: Number(x.data.at) || 0, opening: false }); setSync(s => ({ ...s, state: 'loi', error: 'Bài đang được sửa ở phiên khác.' })); return false; }
      setSync(s => ({ ...s, state: 'loi', error: x.message }));
      // Lỗi mạng / máy chủ: tự thử lại thưa dần. Lỗi do dữ liệu hoặc phiên đăng nhập: chờ người dùng.
      if (x.status === 0 || x.status >= 500) later(Math.min(60_000, 5000 * 2 ** meta.current.fails++));
      return false;
    }
  };
  const pushRef = useRef(push); pushRef.current = push;
  const queue = <T,>(fn: () => Promise<T>): Promise<T> => { const p = chain.current.then(fn, fn); chain.current = p.catch(() => {}); return p; };
  const flush = (force = false) => queue(() => pushRef.current(force));
  function later(ms = 1500) { clearTimeout(timer.current); timer.current = setTimeout(() => void queue(() => pushRef.current()), ms); }
  const changed = () => { setSync(s => (s.state === 'dang' || conflictRef.current ? s : { ...s, state: 'cho' })); later(); };

  useEffect(() => {
    const m = meta.current; m.alive = true;
    void load();
    const leave = () => { if (ref.current && pending()) local.set(id, toPost(ref.current)); };
    const hidden = () => { if (document.visibilityState === 'hidden' && pending()) { leave(); void queue(() => pushRef.current()); } };
    const online = () => { if (pending()) { m.fails = 0; later(200); } };
    const warn = (e: BeforeUnloadEvent) => { if (pending()) { leave(); e.preventDefault(); } };
    addEventListener('beforeunload', warn); addEventListener('pagehide', leave); addEventListener('online', online); document.addEventListener('visibilitychange', hidden);
    return () => {
      leave(); m.alive = false; clearTimeout(timer.current);
      // Rời trình soạn trong admin: gửi nốt phần chưa lưu (bản trong trình duyệt chỉ bị xóa khi máy chủ nhận được)
      if (ref.current && pending()) void pushRef.current();
      removeEventListener('beforeunload', warn); removeEventListener('pagehide', leave); removeEventListener('online', online); document.removeEventListener('visibilitychange', hidden);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  /* --------------------------------------------------------- Sửa, hoàn tác */
  /** tag giống nhau trong 1,2 giây được gộp thành một bước hoàn tác (gõ chữ). */
  const commit = (next: Doc, tag = '') => {
    const cur = ref.current;
    if (!cur) return;
    const now = Date.now();
    if (!tag || tag !== last.current.tag || now - last.current.at > 1200) past.current = [...past.current.slice(-HISTORY + 1), cur];
    last.current = { tag, at: now };
    future.current = [];
    setDoc(next); changed();
  };
  const edit = (patch: Partial<Post>, tag = '') => { if (ref.current) commit({ ...ref.current, post: { ...ref.current.post, ...patch } }, tag); };
  const setItems = (fn: (items: Item[]) => Item[], tag = '') => {
    const d = ref.current;
    if (!d) return;
    const items = fn(d.items);
    if (items !== d.items) commit({ ...d, items: items.length ? items : toItems([{ t: 'p', text: '' }]), touched: true }, tag);
  };
  const step = (from: typeof past, to: typeof past) => {
    const d = ref.current, x = from.current[from.current.length - 1];
    if (!d || !x) return false;
    from.current = from.current.slice(0, -1); to.current = [...to.current, d];
    last.current = { tag: '', at: 0 };
    setDoc(x); changed(); tick(v => v + 1);
    return true;
  };
  const undo = () => step(past, future), redo = () => step(future, past);
  const setBrief = (patch: Partial<Brief>) => { briefRef.current = { ...briefRef.current, ...patch }; setBriefState(briefRef.current); changed(); };

  /* ---------------------------------------------- Xung đột & bản cứu hộ */
  /** Giữ nội dung đang có trong khung soạn (phiên kia sẽ nhận cảnh báo khi lưu). */
  const keepMine = () => queue(async () => {
    try {
      const s = await postsApi<Loaded>('GET', `?id=${encodeURIComponent(id)}`);
      meta.current.rev = s.rev; meta.current.base = s.base; meta.current.saved = '';
      setLive(s.live); setSchedule(s.schedule); setConflict(null);
      await pushRef.current(true);
    } catch (e) { setSync(x => ({ ...x, state: 'loi', error: (e as Error).message })); }
  });
  /** Mở bản mới nhất trên máy chủ; nội dung đang có vẫn lấy lại được bằng Hoàn tác. */
  const takeTheirs = () => queue(async () => {
    try {
      const mine = ref.current, opening = conflictRef.current?.opening;
      const s = await postsApi<Loaded>('GET', `?id=${encodeURIComponent(id)}`);
      if (mine) past.current = [...past.current, mine];
      adopt(s, opening || !s.work ? 'post' : 'work');
      setConflict(null);
    } catch (e) { setSync(x => ({ ...x, state: 'loi', error: (e as Error).message })); }
  });
  const restoreRescue = () => {
    if (!rescue) return;
    if (ref.current) commit({ ...openDoc(rescue.post), touched: rescue.post.format === 2 }); else { setDoc(openDoc(rescue.post)); setLoadError(''); meta.current.saved = ''; changed(); }
    setRescue(null);
  };
  const dropRescue = () => { local.clear(id); setRescue(null); };

  /* ----------------------------------------- Lưu nháp, xuất bản, hẹn giờ */
  const send = (action: 'save' | 'publish' | 'schedule' | 'unschedule', patch: Partial<Post> = {}, at = 0): Promise<Outcome> => queue(async () => {
    const d = ref.current;
    if (!d) return { ok: false, error: 'Bài chưa tải xong.' };
    if (conflictRef.current) return { ok: false, error: 'Chọn giữ bản nào trước khi lưu (xem cảnh báo phía trên).' };
    clearTimeout(timer.current);
    setBusy(action);
    const sent: Post = { ...toPost(d), ...patch };
    try {
      if (action === 'unschedule') {
        const s = await postsApi<Loaded>('POST', '', { action, id });
        setSchedule(s.schedule);
        return { ok: true, warning: '' };
      }
      const r = await postsApi<{ post: Post; base: string; rev: number; warning: string; live: boolean; schedule?: Schedule }>('POST', '', { action, post: sent, base: meta.current.base, session: meta.current.session, at });
      meta.current.base = r.base; meta.current.rev = r.rev;
      // Nhận các trường máy chủ vừa điền hoặc đổi; phần người dùng gõ thêm trong lúc chờ được giữ
      const cur = ref.current!, got = r.post as unknown as Record<string, unknown>, mine = toPost(d) as unknown as Record<string, unknown>;
      const change = Object.fromEntries([...new Set([...Object.keys(got), ...Object.keys(patch)])].filter(k => k !== 'body' && k !== 'format' && JSON.stringify(got[k]) !== JSON.stringify(mine[k])).map(k => [k, got[k]]));
      const same = cur === d;
      const next: Doc = { ...cur, post: { ...cur.post, ...change } };
      setDoc(next);
      setOfficial(stamp(same ? toPost(next) : { ...toPost(d), ...change }));
      if (same) { meta.current.saved = payload(); local.clear(id); setSync({ state: 'da', at: Date.now(), error: '' }); } else changed();
      if (action === 'publish') { setLive(r.live ? r.post : null); setSchedule(null); }
      if (r.schedule) setSchedule(r.schedule);
      onSaved();
      return { ok: true, warning: r.warning || '' };
    } catch (e) {
      const x = e as ApiError;
      local.set(id, toPost(ref.current || d));
      if (x.data.conflict) setConflict({ by: '', at: 0, opening: false });
      else later(3000); // vẫn giữ bản tự lưu cho phần chưa lưu được
      return { ok: false, error: x.message };
    } finally { if (meta.current.alive) setBusy(''); }
  });

  const post = useMemo(() => (doc ? toPost(doc) : null), [doc]);
  const unsaved = useMemo(() => !!post && stamp(post) !== official, [post, official]);

  return {
    doc, post, brief, setBrief, loadError, reload: load, live, schedule, cron, sync, conflict, rescue, busy,
    /** Khác bản nháp chính thức gần nhất (cần bấm Lưu nháp hoặc Xuất bản) */
    unsaved,
    /** Còn chữ chưa tới máy chủ */
    risky: sync.state === 'cho' || sync.state === 'dang' || sync.state === 'loi',
    edit, setItems, commitDoc: commit, undo, redo, canUndo: past.current.length > 0, canRedo: future.current.length > 0,
    /** Số bước đã làm: dùng để biết bước gần nhất có phải bước vừa áp dụng không */
    steps: () => past.current.length, current: () => ref.current,
    flush, keepMine, takeTheirs, restoreRescue, dropRescue, send
  };
}
export type PostDoc = ReturnType<typeof usePostDoc>;
