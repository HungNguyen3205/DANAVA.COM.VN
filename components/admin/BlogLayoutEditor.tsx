'use client';

import { ArrowLeft, Eye, LayoutGrid, Megaphone, Monitor, Plus, RotateCcw, Save, Smartphone, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SiteData } from '@/lib/content';
import { BLOG_AD_MAX, blogLayout, DEFAULT_BLOG_LAYOUT, EMPTY_AD, safeHref, validBlogAd, validBlogLayout, type BlogAd, type BlogLayout } from '@/lib/blog-layout';
import { knowledgePosts } from '@/lib/site-queries';
import { plainBody } from '@/lib/article';
import { can } from '@/lib/permissions';
import { BlogGrid } from '../site/BlogGrid';
import { BlogCardItem, type BlogCard } from '../site/BlogCardItem';
import { postCover } from '../site/blocks';
import { BlogAdBox, BlogRailTop } from '../site/BlogRail';
import MediaPicker from '../MediaPicker';
import { csrfToken } from '../adminData';
import { Button, ErrorState, LoadingState, PageHeader, useConfirm } from './kit';
import { useAdminUser } from './ui';
import '../../app/(site)/site-blog.css';
import '../../app/admin/blog-layout.css';

type Loaded = { revision: number; layout: BlogLayout; published: BlogLayout };
const SLOT = ['Quảng cáo 1 · đầu cột', 'Quảng cáo 2 · bám theo khi cuộn'];
/** Câu nhắc khi ô quảng cáo chưa hợp lệ (máy chủ cũng từ chối). Rỗng = được. */
function adProblem(a: BlogAd): string {
  if (!a.title.trim() && !a.image) return 'Cần tiêu đề hoặc ảnh banner.';
  if (!a.image && !a.button.trim()) return 'Cần chữ trên nút (ví dụ: Nhận tư vấn).';
  if (!safeHref(a.href)) return 'Đường dẫn phải bắt đầu bằng / (trang trong website) hoặc https://';
  if (a.image && !safeHref(a.image)) return 'Ảnh banner chưa hợp lệ. Chọn lại từ thư viện.';
  return validBlogAd(a) ? '' : 'Nội dung quá dài.';
}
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
  const side = layout.sidebar, adIssues = side.ads.map(adProblem), invalid = adIssues.some(Boolean);
  const setSide = (patch: Partial<BlogLayout['sidebar']>) => change('sidebar', { ...side, ...patch });
  const setAd = (i: number, patch: Partial<BlogAd>) => setSide({ ads: side.ads.map((a, j) => (j === i ? { ...a, ...patch } : a)) });

  if (!saved) return <div><Button variant="ghost" onClick={() => void back()}><ArrowLeft size={16} /> Bài viết</Button>{error ? <ErrorState retry={() => void load()}>{error}</ErrorState> : <LoadingState label="Đang mở bố cục blog…" rows={5} />}</div>;

  return <div className="blog-layout-editor">
    <Button variant="ghost" onClick={() => void back()} disabled={!!busy}><ArrowLeft size={16} /> Bài viết</Button>
    <PageHeader title="Bố cục trang Blogs" actions={<>
      <Button variant="secondary" onClick={() => void send('draft')} disabled={!canDraft || !dirty || !!busy || conflict || invalid} loading={busy === 'draft'}><Save size={16} /> Lưu nháp</Button>
      {canPublish && <Button variant="primary" onClick={() => void send('publish')} disabled={!!busy || conflict || invalid || (!dirty && !pending)} loading={busy === 'publish'}><LayoutGrid size={16} /> Áp dụng lên Blogs</Button>}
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
      <Button variant="ghost" onClick={() => { setLayout({ ...DEFAULT_BLOG_LAYOUT, sidebar: layout.sidebar }); setNotice(''); }}><RotateCcw size={15} /> Chọn lại bố cục mặc định</Button>
    </fieldset>

    <fieldset className="blog-layout-controls blog-rail-controls" disabled={!canDraft || !!busy}>
      <legend><Megaphone size={16} aria-hidden="true" /> Cột bên trong trang bài viết</legend>
      <div className="blog-rail-guide">
        <p><b>Cột này nằm bên phải mỗi bài viết</b> (trên điện thoại thì nằm dưới nội dung bài). Thứ tự từ trên xuống: <b>Quảng cáo 1</b> → ô tìm bài → chuyên mục → bài viết mới → mục lục và <b>Quảng cáo 2</b> (bám theo khi người đọc cuộn).</p>
        <p>Mỗi ô quảng cáo có 2 kiểu: <b>chữ + nút</b> (điền tiêu đề, mô tả, chữ nút) hoặc <b>ảnh banner</b> (chọn ảnh, khuyên dùng ảnh dọc khoảng 600×750). Có ảnh thì ảnh được hiện thay cho chữ. Chưa thêm Quảng cáo 1 thì hiện ô “Nhận tư vấn” mặc định.</p>
        <p>Đường dẫn: trang trong website ghi dạng <code>/lien-he/</code>; trang ngoài ghi đủ <code>https://…</code> (mở tab mới).</p>
      </div>
      <div className="blog-layout-toggles">
        <label><input type="checkbox" checked={side.search} onChange={e => setSide({ search: e.target.checked })} /> Ô tìm bài viết</label>
        <label><input type="checkbox" checked={side.topics} onChange={e => setSide({ topics: e.target.checked })} /> Chuyên mục</label>
        <label><input type="checkbox" checked={side.latest} onChange={e => setSide({ latest: e.target.checked })} /> Bài viết mới</label>
      </div>
      {side.ads.map((a, i) => (
        <div key={i} className="blog-rail-ad">
          <div className="blog-rail-ad__head"><b>{SLOT[i]}</b><Button size="sm" variant="ghost" onClick={() => setSide({ ads: side.ads.filter((_, j) => j !== i) })}><Trash2 size={14} /> Bỏ ô này</Button></div>
          <label>Tiêu đề<input maxLength={90} value={a.title} placeholder="Ví dụ: Dùng thử DANAVA Studio miễn phí" onChange={e => setAd(i, { title: e.target.value })} /></label>
          <label>Mô tả ngắn<textarea rows={2} maxLength={240} value={a.text} placeholder="1–2 câu nói lợi ích cho người đọc" onChange={e => setAd(i, { text: e.target.value })} /></label>
          <label>Chữ trên nút<input maxLength={40} value={a.button} placeholder="Ví dụ: Đăng ký ngay" onChange={e => setAd(i, { button: e.target.value })} /></label>
          <label>Bấm vào thì mở<input maxLength={300} value={a.href} placeholder="/lien-he/ hoặc https://…" onChange={e => setAd(i, { href: e.target.value.trim() })} /></label>
          <label>Màu nền<select value={a.tone} onChange={e => setAd(i, { tone: e.target.value as BlogAd['tone'] })}><option value="navy">Xanh navy</option><option value="orange">Cam DANAVA</option></select></label>
          <div className="blog-rail-ad__img"><MediaPicker label="Ảnh banner (không bắt buộc)" value={a.image} onChange={image => setAd(i, { image })} /></div>
          {adIssues[i] && <p className="blog-rail-ad__err" role="alert">{adIssues[i]}</p>}
        </div>
      ))}
      {side.ads.length < BLOG_AD_MAX && <Button size="sm" variant="secondary" onClick={() => setSide({ ads: [...side.ads, { ...EMPTY_AD }] })}><Plus size={15} /> Thêm {SLOT[side.ads.length]}</Button>}
    </fieldset>

    <section className="blog-layout-preview-panel" aria-label="Xem trước cột bên bài viết">
      <div className="blog-layout-preview-head"><h2><Eye size={19} /> Xem trước cột bên bài viết</h2></div>
      <p className="field-note">Đúng như người đọc thấy bên phải bài viết. Bấm thử nút trong bản xem trước sẽ mở trang thật.</p>
      <div className="blog-rail-preview">
        <BlogRailTop data={data} sidebar={{ ...side, ads: side.ads.filter((_, i) => !adIssues[i]) }} contactHref="/lien-he/" />
        {side.ads[1] && !adIssues[1] && <BlogAdBox ad={side.ads[1]} />}
      </div>
    </section>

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
