'use client';
/**
 * Nội dung website → Bài viết: danh sách (PostTable) và trình soạn từng bài (components/admin/post/PostEditor.tsx).
 * Trình soạn lưu riêng từng bài; thay đổi trong danh sách (hàng loạt, sửa SEO nhanh…) vẫn theo nút lưu chung như cũ.
 * Vì vậy mở một bài khi danh sách còn thay đổi chưa lưu thì phải lưu nháp phần đó trước, tránh hai nơi ghi đè nhau.
 */
import { useCallback, useEffect, useState } from 'react';
import type { Post, SiteData } from '@/lib/content';
import { PostEditor } from './post/PostEditor';
import { postsApi, type Schedule } from './post/usePostDoc';
import { vnTime, vnToday } from './post/dialogs';
import { PostTable } from './PostTable';
import { BlogLayoutEditor } from './BlogLayoutEditor';
import { useConfirm } from './kit';
import { useQueryParam } from './ui';

type Props = {
  draft: SiteData; setDraft: (d: SiteData) => void;
  /** Bản nháp chung còn thay đổi chưa lưu */
  dirty: boolean; saveDraft: () => Promise<boolean>; refresh: () => Promise<void>;
  /** editing: ẩn nút lưu chung; risky: còn chữ chưa tới máy chủ */
  onEditor: (state: { editing: boolean; risky: boolean }) => void;
};
type Pending = { works: { id: string; title: string; at: number; by: string; isNew: boolean }[]; schedules: ({ id: string; title: string } & Schedule)[] };

export function PostsScreen({ draft, setDraft, dirty, saveDraft, refresh, onEditor }: Props) {
  const confirm = useConfirm();
  const [id, setId] = useQueryParam('id');
  const [fresh, setFresh] = useQueryParam('new');
  const [seed, setSeed] = useState<Post | null>(null);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [pending, setPending] = useState<Pending>({ works: [], schedules: [] });

  const open = useCallback(async (pid: string, post: Post | null = null) => {
    if (dirty) {
      if (!(await confirm({ title: 'Lưu nháp thay đổi trước khi mở bài?', body: 'Danh sách bài còn thay đổi chưa lưu. Lưu nháp để không mất; website chưa đổi.', confirmLabel: 'Lưu nháp rồi mở' }))) return;
      if (!(await saveDraft())) return;
    }
    setLayoutOpen(false); setSeed(post); setId(pid, true);
  }, [dirty, confirm, saveDraft, setId]);
  const create = useCallback(() => {
    const pid = globalThis.crypto.randomUUID();
    void open(pid, { id: pid, slug: `bai-viet-${pid.slice(0, 8)}`, title: '', category: 'Kiến thức', date: vnToday(), body: '', published: false, format: 2 });
  }, [open]);
  const duplicate = (p: Post) => {
    const nid = globalThis.crypto.randomUUID();
    void open(nid, { ...structuredClone(p), id: nid, slug: `${p.slug}-ban-sao`.slice(0, 140), title: `${p.title} (bản sao)`, date: vnToday(), published: false, archived: undefined, updated: undefined, canonical: undefined });
  };
  // Nút Tạo mới / Viết bài mở /admin/bai-viet/?new=1
  useEffect(() => { if (fresh) { setFresh(''); create(); } }, [fresh, setFresh, create]);
  useEffect(() => { onEditor({ editing: !!id || layoutOpen, risky: false }); return () => onEditor({ editing: false, risky: false }); }, [id, layoutOpen, onEditor]);
  useEffect(() => { if (!id) postsApi<Pending>('GET', '').then(setPending, () => {}); }, [id]);
  const onRisk = useCallback((risky: boolean) => onEditor({ editing: true, risky }), [onEditor]);

  const configure = async () => {
    if (dirty) {
      if (!(await confirm({ title: 'Lưu nháp trước khi chỉnh bố cục?', body: 'Danh sách còn thay đổi chưa lưu. Lưu nháp để giữ chúng; website chưa đổi.', confirmLabel: 'Lưu nháp rồi mở' }))) return;
      if (!(await saveDraft())) return;
    }
    setLayoutOpen(true);
  };

  if (layoutOpen) return <BlogLayoutEditor data={draft} onBack={() => { setLayoutOpen(false); void refresh(); }} onSaved={() => void refresh()} onRisk={onRisk} />;

  if (id) return <PostEditor key={id} id={id} seed={seed?.id === id ? seed : null} data={draft} onBack={() => { setSeed(null); setId('', true); void refresh(); }} onSaved={() => void refresh()} onRisk={onRisk} onNew={create} />;

  const loose = pending.works.filter(w => w.isNew || draft.posts.some(p => p.id === w.id));
  return (
    <>
      {(loose.length > 0 || pending.schedules.length > 0) && (
        <section className="pe-pending" aria-label="Bài đang dở và bài hẹn giờ">
          {loose.length > 0 && <div><b>Đang viết dở</b><ul>{loose.slice(0, 6).map(w => <li key={w.id}><button type="button" onClick={() => void open(w.id)}>{w.title || 'Bài chưa có tiêu đề'}</button><small>{w.isNew ? 'Chưa lưu nháp' : 'Có sửa đổi chưa lưu nháp'}, {vnTime(w.at)}{w.by ? `, ${w.by}` : ''}</small></li>)}</ul></div>}
          {pending.schedules.length > 0 && <div><b>Hẹn giờ</b><ul>{pending.schedules.map(x => <li key={x.id}><button type="button" onClick={() => void open(x.id)}>{x.title || 'Bài chưa có tiêu đề'}</button><small className={x.status === 'loi' ? 'is-bad' : ''}>{x.status === 'loi' ? `Không đăng được lúc ${vnTime(x.at)}: ${x.error}` : `Đăng lúc ${vnTime(x.at)}`}</small></li>)}</ul></div>}
        </section>
      )}
      <PostTable draft={draft} setDraft={setDraft} open={pid => void open(pid)} create={create} duplicate={duplicate} configure={() => void configure()} />
    </>
  );
}
