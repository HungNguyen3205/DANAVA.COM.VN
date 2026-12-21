'use client';

import { ArrowLeft, Eye, LayoutGrid, Monitor, RotateCcw, Save, Smartphone } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SiteData } from '@/lib/content';
import { blogLayout, DEFAULT_BLOG_LAYOUT, validBlogLayout, type BlogLayout } from '@/lib/blog-layout';
import { knowledgePosts } from '@/lib/site-queries';
import { plainBody } from '@/lib/article';
import { can } from '@/lib/permissions';
import { BlogGrid } from '../site/BlogGrid';
import { BlogCardItem, type BlogCard } from '../site/BlogCardItem';
import { postCover } from '../site/blocks';
import { csrfToken } from '../adminData';
import { Button, ErrorState, LoadingState, PageHeader, useConfirm } from './kit';
import { useAdminUser } from './ui';
import '../../app/(site)/site-blog.css';
import '../../app/admin/blog-layout.css';

type Loaded = { revision: number; layout: BlogLayout; published: BlogLayout };
const stamp = (value: BlogLayout) => JSON.stringify(blogLayout(value));

async function api(body?: unknown): Promise<Loaded> {
  let r: Response;
  try { r = await fetch('/api/admin/blog-layout/', {
    method: body ? 'PUT' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(30_000),
    ...(body ? { headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify(body) } : {})
  }); } catch { throw new Error('Chưa kết nối được máy chủ. Các lựa chọn trên màn hình vẫn được giữ.'); }
  const value = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(r.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại ở tab khác rồi thử lại.' : value.error || 'Chưa tải được bố cục.'), { status: r.status });
  if (!Number.isSafeInteger(value.revision) || !validBlogLayout(value.layout) || !validBlogLayout(value.published)) throw new Error('Máy chủ chưa trả về cấu hình hợp lệ. Hãy thử lại sau.');
  return value;
}

export function BlogLayoutEditor({ data, onBack, onSaved, onRisk }: {
  data: SiteData; onBack: () => void; onSaved: () => void; onRisk: (risky: boolean) => void;
}) {
  const user = useAdminUser(), confirm = useConfirm();
  const [saved, setSaved] = useState<Loaded | null>(null);
  const [layout, setLayout] = useState<BlogLayout>({ ...DEFAULT_BLOG_LAYOUT });
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [busy, setBusy] = useState(''), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const [conflict, setConflict] = useState(false);
  const dirty = !!saved && stamp(layout) !== stamp(saved.layout);
  const canDraft = can(user.role, 'content.draft'), canPublish = can(user.role, 'content.publish');
  const posts = useMemo(() => knowledgePosts(data), [data]);
  const featured = posts.find(p => p.id === layout.featuredPostId) || posts.find(p => postCover(p)) || posts[0];
  const preview = posts.filter(p => p.id !== featured?.id).slice(0, 6);

  const load = useCallback(async () => {
    setError(''); setBusy('load');
    try { const value = await api(); setSaved(value); setLayout(value.layout); setConflict(false); }
    catch (e) { setError(e instanceof Error ? e.message : 'Không kết nối được máy chủ.'); }
    finally { setBusy(''); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { onRisk(dirty); return () => onRisk(false); }, [dirty, onRisk]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const back = async () => {
    if (dirty && !(await confirm({ title: 'Rời phần chỉnh bố cục?', body: 'Các lựa chọn chưa lưu sẽ mất. Website hiện tại chưa thay đổi.', confirmLabel: 'Rời đi' }))) return;
    onBack();
  };
  const send = async (mode: 'draft' | 'publish') => {
    if (!saved || busy) return;
    if (mode === 'publish' && !(await confirm({ title: 'Áp dụng bố cục lên trang Blogs?', body: 'Chỉ cập nhật cách trình bày blog. Bản nháp bài viết và các nội dung khác không bị xuất bản.', confirmLabel: 'Áp dụng bố cục' }))) return;
    setBusy(mode); setError(''); setNotice('');
    try {
      const value = await api({ mode, layout, revision: saved.revision });
      setSaved(value); setLayout(value.layout); setConflict(false);
      setNotice(mode === 'publish' ? 'Đã áp dụng bố cục lên trang Blogs.' : 'Đã lưu nháp bố cục. Website chưa thay đổi.');
      onSaved();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không kết nối được máy chủ. Các lựa chọn vẫn được giữ.');
      setConflict((e as { status?: number }).status === 409);
    } finally { setBusy(''); }
  };
  const change = <K extends keyof BlogLayout>(key: K, value: BlogLayout[K]) => { setLayout(old => ({ ...old, [key]: value })); setNotice(''); };
  const pending = saved && stamp(saved.layout) !== stamp(saved.published);

  if (!saved) return <div><Button variant="ghost" onClick={() => void back()}><ArrowLeft size={16} /> Bài viết</Button>{error ? <ErrorState retry={() => void load()}>{error}</ErrorState> : <LoadingState label="Đang mở bố cục blog…" rows={5} />}</div>;

  return <div className="blog-layout-editor">
    <Button variant="ghost" onClick={() => void back()} disabled={!!busy}><ArrowLeft size={16} /> Bài viết</Button>
    <PageHeader title="Bố cục trang Blogs" actions={<>
      <Button variant="secondary" onClick={() => void send('draft')} disabled={!canDraft || !dirty || !!busy || conflict} loading={busy === 'draft'}><Save size={16} /> Lưu nháp</Button>
      {canPublish && <Button variant="primary" onClick={() => void send('publish')} disabled={!!busy || conflict || (!dirty && !pending)} loading={busy === 'publish'}><LayoutGrid size={16} /> Áp dụng lên Blogs</Button>}
    </>} />
    <p className="field-note">Giữ nguyên thương hiệu, đầu trang và chân trang. Chỉnh lưới bài viết, xem trước rồi áp dụng cho mọi khách truy cập.</p>
    <p className="blog-layout-state" role="status">{dirty ? 'Có thay đổi chưa lưu.' : pending ? 'Đang xem bản nháp bố cục, chưa áp dụng lên website.' : 'Đang xem bố cục đã áp dụng.'} <a href="/blogs/" target="_blank" rel="noopener">Mở trang Blogs</a></p>
    {notice && <div className="pe-banner is-ok" role="status">{notice}</div>}
    {error && <div className="pe-banner is-warn" role="alert"><span>{error}</span>{conflict && <Button size="sm" variant="secondary" onClick={async () => {
      if (!dirty || await confirm({ title: 'Tải bố cục mới nhất?', body: 'Các lựa chọn chưa lưu trên màn hình này sẽ được thay bằng bản máy chủ.', confirmLabel: 'Tải bản mới nhất' })) void load();
    }}>Tải bản mới nhất</Button>}</div>}

    <fieldset className="blog-layout-controls" disabled={!canDraft || !!busy}>
      <legend>Tùy chỉnh trình bày</legend>
      <label>Kiểu bố cục<select value={layout.mode} onChange={e => change('mode', e.target.value as BlogLayout['mode'])}>
        <option value="magazine">Tạp chí · xen kẽ thẻ lớn</option><option value="grid">Lưới đều</option><option value="list">Danh sách · ảnh cạnh nội dung</option>
      </select></label>
      <label>Số cột trên máy tính<select value={layout.columns} disabled={layout.mode === 'list'} onChange={e => change('columns', Number(e.target.value) as BlogLayout['columns'])}>
        <option value={2}>2 cột</option><option value={3}>3 cột</option><option value={4}>4 cột</option>
      </select><small>Máy tính bảng tối đa 2 cột, điện thoại 1 cột.</small></label>
      <label>Khoảng cách giữa các thẻ<select value={layout.gap} onChange={e => change('gap', e.target.value as BlogLayout['gap'])}>
        <option value="compact">Gọn · 14px</option><option value="normal">Vừa · 22px</option><option value="airy">Thoáng · 32px</option>
      </select></label>
      <label>Tỉ lệ khung ảnh<select value={layout.imageRatio} onChange={e => change('imageRatio', e.target.value as BlogLayout['imageRatio'])}>
        <option value="original">Hiện tại · 16:10</option><option value="16-9">Ngang · 16:9</option><option value="4-3">Cân đối · 4:3</option><option value="square">Vuông · 1:1</option>
      </select><small>Chỉ đổi khung hiển thị, không cắt hay ghi đè file ảnh.</small></label>
      <label className="blog-layout-featured">Bài tiêu điểm đầu trang<select value={layout.featuredPostId} onChange={e => change('featuredPostId', e.target.value)}>
        <option value="">Tự chọn bài mới có ảnh</option>{posts.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
      </select></label>
      <div className="blog-layout-toggles">
        <label><input type="checkbox" checked={layout.showExcerpt} onChange={e => change('showExcerpt', e.target.checked)} /> Tóm tắt trên thẻ</label>
        <label><input type="checkbox" checked={layout.showDate} onChange={e => change('showDate', e.target.checked)} /> Ngày đăng trên thẻ</label>
        <label><input type="checkbox" checked={layout.showReadingTime} onChange={e => change('showReadingTime', e.target.checked)} /> Thời gian đọc</label>
      </div>
      <Button variant="ghost" onClick={() => { setLayout({ ...DEFAULT_BLOG_LAYOUT }); setNotice(''); }}><RotateCcw size={15} /> Chọn lại bố cục mặc định</Button>
    </fieldset>

    <section className="blog-layout-preview-panel" aria-label="Xem trước bố cục">
      <div className="blog-layout-preview-head"><h2><Eye size={19} /> Xem trước lưới bài viết</h2><div role="group" aria-label="Thiết bị xem trước">
        <Button size="sm" variant={device === 'desktop' ? 'primary' : 'secondary'} aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}><Monitor size={15} /> Máy tính</Button>
        <Button size="sm" variant={device === 'mobile' ? 'primary' : 'secondary'} aria-pressed={device === 'mobile'} onClick={() => setDevice('mobile')}><Smartphone size={15} /> Điện thoại</Button>
      </div></div>
      <p className="field-note">Dùng cùng thành phần thẻ với trang thật. Lựa chọn ở đây chưa làm thay đổi website; bài tiêu điểm được hiển thị riêng ở đầu trang.</p>
      <div className={`blog-layout-preview bl${device === 'mobile' ? ' bl-preview--mobile' : ''}`}>
        {preview.length ? <BlogGrid layout={layout}>{preview.map((p, i) => {
          const plain = plainBody(p).replace(/<[^>]+>/g, ' ');
          const card: BlogCard = { id: p.id, href: `/blogs/${p.slug}/`, title: p.title, excerpt: p.excerpt || plain.slice(0, 150), cover: postCover(p), date: p.date, dateLabel: p.date.split('-').reverse().join('/'), minutes: Math.max(1, Math.round(plain.split(/\s+/).length / 220)), topic: p.topicId || '' };
          return <BlogCardItem key={p.id} data={data} card={card} topicName={data.topics?.find(t => t.id === p.topicId)?.name || p.category} tone={i % 6} wide={layout.mode === 'magazine' && i % 7 === 0} preview />;
        })}</BlogGrid> : <p>Chưa có bài công khai để xem trước. Hãy viết và xuất bản bài đầu tiên.</p>}
      </div>
    </section>
  </div>;
}
