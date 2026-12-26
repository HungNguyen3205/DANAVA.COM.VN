'use client';
/**
 * Tải ảnh vào bài mà ảnh nằm đúng chỗ đã chọn:
 *  1. Chèn ngay một khối ảnh (khóa cố định) tại vị trí đích, hiện từng ảnh "đang tải".
 *  2. Tải lên (tối đa 3 file cùng lúc); xong thì cập nhật đúng khối đó theo khóa, không theo con trỏ hiện tại.
 *  3. Khối đã bị xóa / hoàn tác, hoặc đã rời bài → bỏ kết quả, không chèn lại. Lỗi: Thử lại / Hủy ngay tại chỗ.
 * Lịch sử hoàn tác: một bước chèn khối, các ảnh xong gần nhau gộp một bước (tag `up-<khóa>`), không ghi theo tiến độ.
 */
import { useEffect, useRef, useState } from 'react';
import { uploadMedia } from '../../upload-media';
import { applyUploads, insertAt, replaceImage, type Item, type Place, type UpFile } from './placeTools';
import { newKey } from './usePostDoc';

type Deps = { postId: string; current: () => { post: { id: string }; items: Item[] } | null; setItems: (fn: (items: Item[]) => Item[], tag?: string) => void };
export type Target = Place | { into: string };
export const MAX_FILES = 12;

export function useImageUploads({ postId, current, setItems }: Deps) {
  const files = useRef<UpFile[]>([]), raw = useRef(new Map<string, File>()), alive = useRef(true), made = useRef(new Set<string>());
  const [, render] = useState(0);
  const deps = useRef({ postId, current, setItems }); deps.current = { postId, current, setItems };
  const update = (fn: (l: UpFile[]) => UpFile[]) => { files.current = fn(files.current); render(x => x + 1); };
  const release = (l: UpFile[]) => l.forEach(f => { URL.revokeObjectURL(f.preview); raw.current.delete(f.id); });
  useEffect(() => { alive.current = true; return () => { alive.current = false; release(files.current); files.current = []; }; }, []);
  /** Còn đúng bài lúc bắt đầu tải không */
  const same = () => alive.current && deps.current.current()?.post.id === deps.current.postId;

  /** Đặt các ảnh đã xong vào khối; khối không còn → bỏ hết file của khối đó. */
  function settle(block: string) {
    if (!same()) return;
    const d = deps.current.current()!, r = applyUploads(d.items, block, files.current);
    if (!r) { const gone = files.current.filter(f => f.block === block); release(gone); update(l => l.filter(f => f.block !== block)); return; }
    if (r.placed.length) deps.current.setItems(() => r.items, `up-${block}`);
    update(l => {
      const next = l.map(f => (r.placed.includes(f.id) ? { ...f, placed: true } : f));
      const mine = next.filter(f => f.block === block);
      // Cả lượt đã xong (đặt rồi hoặc hủy) → dọn
      if (mine.every(f => f.placed || f.state === 'huy')) { release(mine); return next.filter(f => f.block !== block); }
      return next;
    });
  }
  async function run(id: string) {
    const file = raw.current.get(id);
    if (!file) return;
    let patch: Partial<UpFile>;
    try { patch = { state: 'xong', src: await uploadMedia(file), error: '' }; }
    catch (e) { patch = { state: 'loi', error: e instanceof Error ? e.message : 'Lỗi tải ảnh' }; }
    if (!alive.current) return;
    const f = files.current.find(x => x.id === id);
    if (!f || f.state !== 'dang') return; // đã hủy hoặc khối đã bị xóa
    update(l => l.map(x => (x.id === id ? { ...x, ...patch } : x)));
    settle(f.block);
  }
  /** Chạy tối đa 3 file cùng lúc; thứ tự trong khối vẫn theo thứ tự chọn (placeUploads). */
  async function pool(ids: string[]) {
    const queue = [...ids];
    await Promise.all(Array.from({ length: Math.min(3, queue.length) }, async () => { while (queue.length) await run(queue.shift()!); }));
  }

  /** Bắt đầu tải: chèn khối giữ chỗ tại `to` (hoặc thêm vào khối ảnh có sẵn `{ into }`). Trả khóa khối, hoặc '' nếu không làm gì. */
  function start(to: Target, list: File[]): string {
    const pick = list.slice(0, MAX_FILES), d = deps.current.current();
    if (!pick.length || !d) return '';
    let block: string;
    if ('into' in to) {
      block = to.into;
      if (!d.items.some(x => x.key === block && x.b.t === 'images')) return '';
    } else {
      block = newKey();
      const add: Item[] = [{ key: block, b: { t: 'images', images: [] } }];
      const next = insertAt(d.items, to, add, newKey);
      if (next === d.items) return '';
      deps.current.setItems(() => next, `up-${block}`);
      made.current.add(block);
    }
    const fresh: UpFile[] = pick.map(f => { const id = newKey(); raw.current.set(id, f); return { id, block, name: f.name, preview: URL.createObjectURL(f), state: 'dang' }; });
    update(l => [...l, ...fresh]);
    void pool(fresh.map(f => f.id));
    return block;
  }
  const retry = (id: string) => { update(l => l.map(f => (f.id === id ? { ...f, state: 'dang', error: '' } : f))); void pool([id]); };
  /** Hủy một ảnh lỗi / đang tải. Khối giữ chỗ do mình tạo mà không còn gì (không ảnh, không gợi ý) thì gỡ luôn. */
  function cancel(id: string) {
    const f = files.current.find(x => x.id === id);
    if (!f) return;
    update(l => l.map(x => (x.id === id ? { ...x, state: 'huy' } : x)));
    const left = files.current.filter(x => x.block === f.block && x.state !== 'huy' && !x.placed);
    if (!left.length && made.current.has(f.block) && same()) {
      const it = deps.current.current()!.items.find(x => x.key === f.block);
      if (it?.b.t === 'images' && !it.b.images.length && !it.b.hint) deps.current.setItems(l => l.filter(x => x.key !== f.block), `up-${f.block}`);
    }
    settle(f.block);
  }
  /** Thay một ảnh: giữ vị trí, mô tả, chú thích. Trả lời lỗi (chuỗi rỗng là xong); ảnh / khối không còn thì bỏ qua. */
  async function replace(block: string, at: number, oldSrc: string, file: File): Promise<string> {
    let src: string;
    try { src = await uploadMedia(file); } catch (e) { return e instanceof Error ? e.message : 'Lỗi tải ảnh'; }
    if (!same()) return '';
    const next = replaceImage(deps.current.current()!.items, block, oldSrc, at, src);
    if (next) deps.current.setItems(() => next, '');
    return '';
  }
  const of = (block: string) => files.current.filter(f => f.block === block && !f.placed && f.state !== 'huy');
  return { start, retry, cancel, replace, of };
}
export type Uploads = ReturnType<typeof useImageUploads>;
