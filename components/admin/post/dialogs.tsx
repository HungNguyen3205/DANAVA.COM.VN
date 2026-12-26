'use client';
/** Hộp thoại của trình soạn bài: xem trước, phiên bản (so sánh trước khi khôi phục), hẹn giờ, xuất bản. */
import { ExternalLink, Monitor, Smartphone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import type { Post, SiteData } from '@/lib/content';
import { blocksOf, blockText } from '@/lib/article';
import type { Finding } from '@/lib/post-check';
import { POST_TEMPLATES, templateOutline, type PlaceMode, type PostTemplate } from '@/lib/post-templates';
import { Button, Modal } from '../kit';
import { CheckRows, summarize } from './SeoPanel';
import { postsApi, toItems, type PostDoc } from './usePostDoc';

const VN = { timeZone: 'Asia/Ho_Chi_Minh' } as const;
export const vnTime = (ms: number, short = false) => new Date(ms).toLocaleString('vi-VN', short ? { ...VN, hour: '2-digit', minute: '2-digit' } : { ...VN, hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
export const vnToday = () => new Date(Date.now() + 7 * 3600_000).toISOString().slice(0, 10);

/* ------------------------------------------------------------- Xem trước */
export function PreviewDialog({ s, onClose }: { s: PostDoc; onClose: () => void }) {
  const [device, setDevice] = useState<'may-tinh' | 'dien-thoai'>('may-tinh');
  const [state, setState] = useState<'cho' | 'xong' | 'loi'>('cho');
  const id = s.post!.id, src = `/xem-truoc-bai/?id=${encodeURIComponent(id)}`;
  useEffect(() => { void s.flush().then(ok => setState(ok ? 'xong' : 'loi')); /* chỉ lưu một lần khi mở */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="pe-preview ax-scope" role="dialog" aria-modal="true" aria-label="Xem trước bài viết" onKeyDown={e => { if (e.key === 'Escape') onClose(); }}>
      <div className="pe-preview__bar">
        <b>Xem trước</b><small>Đúng mẫu trang công khai. Chỉ người đăng nhập quản trị xem được.</small>
        <div role="group" aria-label="Khổ màn hình">
          <button type="button" aria-pressed={device === 'may-tinh'} onClick={() => setDevice('may-tinh')}><Monitor size={16} /> Máy tính</button>
          <button type="button" aria-pressed={device === 'dien-thoai'} onClick={() => setDevice('dien-thoai')}><Smartphone size={16} /> Điện thoại</button>
        </div>
        <a className="ax-btn ax-btn--secondary ax-btn--sm" href={src} target="_blank" rel="noopener"><ExternalLink size={14} /> Tab mới</a>
        <Button size="sm" variant="primary" onClick={onClose} autoFocus>Quay lại sửa</Button>
      </div>
      {state === 'cho' ? <p className="pe-preview__msg" role="status">Đang lưu bản mới nhất…</p>
        : <>{state === 'loi' && <p className="pe-preview__msg is-bad" role="alert">Chưa lưu được thay đổi mới nhất nên bản xem trước có thể cũ hơn khung soạn.</p>}
          <div className={`pe-preview__stage is-${device}`}><iframe title="Bản xem trước của bài" src={src} /></div></>}
    </div>
  );
}

/* ------------------------------------------------------------- Phiên bản */
type Version = { id: string; at: number; by: string; kind: 'nhap' | 'cong-khai'; title: string };
type Line = { k: ' ' | '+' | '-'; v: string };
/** So sánh theo dòng (LCS). Bài quá dài thì chỉ báo hai bản khác nhau theo tập dòng. */
export function diffLines(a: string[], b: string[]): Line[] {
  if (a.length * b.length > 1_500_000) { const A = new Set(a), B = new Set(b); return [...a.filter(x => !B.has(x)).map((v): Line => ({ k: '-', v })), ...b.filter(x => !A.has(x)).map((v): Line => ({ k: '+', v }))]; }
  const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: Line[] = [];
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { out.push({ k: ' ', v: a[i] }); i++; j++; }
    else if (i < n && (j >= m || t[i + 1][j] >= t[i][j + 1])) out.push({ k: '-', v: a[i++] });
    else out.push({ k: '+', v: b[j++] });
  }
  return out;
}
const textOf = (p: Post) => blocksOf(p).flatMap(b => (b.t === 'images' ? b.images.map(i => `[Ảnh] ${i.src}`) : blockText(b).split('\n'))).filter(Boolean);
const FIELDS: [keyof Post, string][] = [['title', 'Tiêu đề'], ['excerpt', 'Tóm tắt'], ['image', 'Ảnh bìa'], ['seoTitle', 'Tiêu đề SEO'], ['seoDescription', 'Mô tả SEO'], ['topicId', 'Danh mục'], ['tags', 'Thẻ'], ['date', 'Ngày đăng'], ['sourceName', 'Tên nguồn'], ['sourceUrl', 'Link nguồn']];

export function VersionsDialog({ s, id, onClose, onRestored }: { s: PostDoc; id: string; onClose: () => void; onRestored: () => void }) {
  const [list, setList] = useState<Version[] | null>(null), [error, setError] = useState('');
  const [pick, setPick] = useState<{ v: Version; post: Post } | null>(null);
  useEffect(() => { postsApi<{ versions: Version[] }>('GET', `?id=${encodeURIComponent(id)}&versions=1`).then(r => setList(r.versions), e => setError(e.message)); }, [id]);
  const cur = s.post!;
  const diff = useMemo(() => (pick ? diffLines(textOf(cur), textOf(pick.post)) : []), [pick, cur]);
  const fields = pick ? FIELDS.filter(([k]) => JSON.stringify(cur[k] || '') !== JSON.stringify(pick.post[k] || '')) : [];
  const same = !!pick && !fields.length && !diff.some(d => d.k !== ' ');
  async function choose(v: Version) {
    setError('');
    try { setPick({ v, post: (await postsApi<{ post: Post }>('GET', `?id=${encodeURIComponent(id)}&version=${encodeURIComponent(v.id)}`)).post }); } catch (e) { setError((e as Error).message); }
  }
  function restore() {
    if (!pick) return;
    // Giữ đường dẫn và trạng thái hiện tại: khôi phục nội dung không được tự đổi URL hay tự đăng bài
    const post: Post = { ...pick.post, slug: cur.slug, published: cur.published, archived: cur.archived };
    s.commitDoc({ post, items: toItems(blocksOf(post)), touched: post.format === 2 });
    onRestored(); onClose();
  }
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title="Phiên bản đã lưu" size="lg" description={pick ? 'Dòng bị bỏ và dòng được thêm nếu khôi phục phiên bản này.' : 'Mỗi lần Lưu nháp và mỗi lần xuất bản có đổi bài tạo một phiên bản.'}
      footer={pick ? <><Button variant="ghost" onClick={() => setPick(null)}>Danh sách</Button><Button variant="primary" disabled={same} onClick={restore}>Đưa vào khung soạn</Button></> : undefined}>
      {error && <p className="pe-err" role="alert">{error}</p>}
      {!pick && !list && !error && <p role="status">Đang tải…</p>}
      {!pick && list && !list.length && <p>Bài chưa có phiên bản nào. Bấm Lưu nháp để tạo phiên bản đầu tiên.</p>}
      {!pick && !!list?.length && (
        <ul className="pe-versions">{list.map(v => (
          <li key={v.id}><button type="button" onClick={() => void choose(v)}><b>{vnTime(v.at)}</b><span>{v.kind === 'cong-khai' ? 'Xuất bản' : 'Lưu nháp'}{v.by ? ` · ${v.by}` : ''}</span><small>{v.title}</small></button></li>
        ))}</ul>
      )}
      {pick && (
        <div className="pe-diff">
          <p><b>{vnTime(pick.v.at)}</b> · {pick.v.kind === 'cong-khai' ? 'Xuất bản' : 'Lưu nháp'}{pick.v.by ? ` · ${pick.v.by}` : ''}</p>
          {same && <p>Giống nội dung đang soạn.</p>}
          {fields.map(([k, label]) => <div key={k}><b>{label}</b><del>{String(cur[k] || '(trống)')}</del><ins>{String(pick.post[k] || '(trống)')}</ins></div>)}
          {diff.map((d, i) => (d.k === ' ' ? (diff[i - 1]?.k && diff[i - 1].k !== ' ') || (diff[i + 1]?.k && diff[i + 1].k !== ' ') ? <p key={i} className="is-ctx">{d.v}</p> : null : d.k === '-' ? <del key={i}>{d.v}</del> : <ins key={i}>{d.v}</ins>))}
        </div>
      )}
    </Modal>
  );
}

/* --------------------------------------------------------------- Hẹn giờ */
export function ScheduleDialog({ s, blocking, onClose, onDone }: { s: PostDoc; blocking: number; onClose: () => void; onDone: (text: string) => void }) {
  const local = (ms: number) => new Date(ms + 7 * 3600_000).toISOString().slice(0, 16);
  const [at, setAt] = useState(() => local(s.schedule?.status === 'cho' ? s.schedule.at : Math.ceil((Date.now() + 3600_000) / 1800_000) * 1800_000));
  const [error, setError] = useState('');
  // Giá trị ô nhập luôn hiểu là giờ Việt Nam, không theo múi giờ của máy đang dùng
  const ms = Date.parse(`${at}:00+07:00`), bad = !Number.isFinite(ms) || ms < Date.now() + 60_000;
  async function go() {
    const r = await s.send('schedule', {}, ms);
    if (r.ok) { onDone(`Đã hẹn đăng lúc ${vnTime(ms)} (giờ Việt Nam).`); onClose(); } else setError(r.error);
  }
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title="Hẹn giờ đăng" size="sm" description="Máy chủ đăng đúng nội dung tại thời điểm bạn bấm hẹn."
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button variant="primary" disabled={bad || blocking > 0} loading={s.busy === 'schedule'} onClick={() => void go()}>Hẹn đăng</Button></>}>
      <div className="pe-form">
        <label>Ngày giờ đăng (giờ Việt Nam)<input type="datetime-local" value={at} min={local(Date.now() + 120_000)} onChange={e => setAt(e.target.value)} /></label>
        {bad ? <p className="pe-err">Chọn thời điểm sau hiện tại.</p> : <p className="field-note">Bài lên website vào {vnTime(ms)}, có thể trễ tối đa 5 phút theo lịch chạy của máy chủ.</p>}
        {blocking > 0 && <p className="pe-err" role="alert">Còn {blocking} việc bắt buộc phải sửa trước khi đăng. Xem tab Kiểm tra.</p>}
        {error && <p className="pe-err" role="alert">{error}</p>}
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------- Xuất bản */
export function PublishDialog({ s, findings, data, onClose, openCheck, onDone }: { s: PostDoc; findings: Finding[]; data: SiteData; onClose: () => void; openCheck: () => void; onDone: (text: string) => void }) {
  const post = s.post!, live = s.live;
  const [touch, setTouch] = useState(false), [error, setError] = useState('');
  // Chỉ lỗi chặn sẵn có của checkPost mới khóa nút đăng; nhóm Nên làm chỉ để nhắc
  const c = summarize(post, findings, s.brief), stop = c.stop, todo = c.should.filter(r => r.state !== 'ok');
  const topic = data.topics?.find(t => t.id === post.topicId)?.name;
  async function go() {
    setError('');
    const r = await s.send('publish', { published: true, archived: undefined, ...(live ? (touch ? { updated: vnToday() } : {}) : { date: vnToday() }) });
    if (!r.ok) return setError(r.error);
    onDone(`${live ? 'Đã cập nhật bài trên website.' : 'Đã đăng bài lên website.'}${r.warning ? ` ${r.warning}` : ''}`);
    onClose();
  }
  return (
    <Modal open onOpenChange={o => { if (!o) onClose(); }} title={live ? 'Cập nhật bài trên website?' : 'Đăng bài lên website?'} description="Chỉ bài này được đăng. Các bản nháp khác của website giữ nguyên."
      footer={<><Button variant="ghost" onClick={onClose}>Hủy</Button><Button variant="primary" disabled={stop.length > 0} loading={s.busy === 'publish'} onClick={() => void go()}>{live ? 'Cập nhật ngay' : 'Đăng ngay'}</Button></>}>
      <div className="pe-form">
        <dl className="pe-facts">
          <div><dt>Tiêu đề</dt><dd>{post.title || '(trống)'}</dd></div>
          <div><dt>Địa chỉ</dt><dd>/blogs/{post.slug}/{live && live.slug !== post.slug && <small>Địa chỉ cũ /blogs/{live.slug}/ sẽ tự chuyển hướng sang địa chỉ này.</small>}</dd></div>
          <div><dt>Danh mục</dt><dd>{topic || 'Chưa chọn'}</dd></div>
          <div><dt>Ngày đăng</dt><dd>{live ? post.date : `${vnToday()} (hôm nay)`}</dd></div>
        </dl>
        {live && <label className="toggle-label"><input type="checkbox" checked={touch} onChange={e => setTouch(e.target.checked)} /> Ghi ngày cập nhật là hôm nay (khi nội dung đổi đáng kể)</label>}
        <div className={`pe-findings pe-group${stop.length ? ' is-stop' : ''}`}>
          <b>Bắt buộc trước khi đăng</b>
          {stop.length ? <CheckRows rows={c.must.filter(r => r.state !== 'ok')} /> : <p>Đã đủ: có tiêu đề, nội dung và đường dẫn hợp lệ.</p>}
        </div>
        {(todo.length > 0 || c.tips.length > 0) && <div className="pe-findings pe-group">
          <b>Nên làm ({c.shouldDo}, không bắt buộc)</b>
          {todo.length > 0 && <CheckRows rows={todo} />}
          {c.tips.length > 0 && <ul>{c.tips.slice(0, 3).map(f => <li key={f.id}>{f.text}</li>)}</ul>}
          <button type="button" className="pe-link" onClick={openCheck}>Xem và sửa trong tab Kiểm tra</button>
        </div>}
        {error && <p className="pe-err" role="alert">{error}</p>}
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------- Khung bài mẫu */
const ROW_ICON = { h2: 'H2', h3: 'H3', anh: 'Ảnh', khung: 'Khung', 'hoi-dap': 'Hỏi đáp', trich: 'Trích', cta: 'Nút', doan: '¶' } as const;
/**
 * Chọn khung → xem cấu trúc (đề mục, chỗ đặt ảnh, khung nổi bật) → chọn cách đưa vào bài.
 * Bài trống: một nút "Dùng khung này". Bài đã có chữ: Thêm vào cuối / Chèn sau khối đang chọn / Thay toàn bộ (PostEditor hỏi xác nhận).
 */
export function TemplatesDialog({ open, onClose, empty, activeLabel, onApply }: {
  open: boolean; onClose: () => void; empty: boolean;
  /** Tên khối đang chọn (để chèn ngay sau); rỗng = không có khối nào đang chọn */
  activeLabel: string;
  onApply: (t: PostTemplate, mode: PlaceMode) => void;
}) {
  const [pick, setPick] = useState<PostTemplate | null>(null);
  useEffect(() => { if (!open) setPick(null); }, [open]);
  const rows = useMemo(() => (pick ? templateOutline(pick.blocks) : []), [pick]);
  const slots = rows.filter(r => r.kind === 'anh').length;
  const footer = pick ? <>
    <Button variant="ghost" onClick={() => setPick(null)}>Chọn khung khác</Button>
    {empty ? <Button variant="primary" autoFocus onClick={() => onApply(pick, 'cuoi')}>Dùng khung này</Button> : <>
      <Button variant="danger" onClick={() => onApply(pick, 'thay')}>Thay toàn bộ nội dung</Button>
      {activeLabel && <Button variant="secondary" onClick={() => onApply(pick, 'tai-cho')}>Chèn tại vị trí đang chọn</Button>}
      <Button variant="primary" autoFocus onClick={() => onApply(pick, 'cuoi')}>Thêm vào cuối bài</Button>
    </>}
  </> : undefined;
  return (
    <Modal open={open} onOpenChange={o => { if (!o) onClose(); }} size="lg" footer={footer}
      title={pick ? `Khung “${pick.name}”` : 'Khung bài mẫu'}
      description={pick ? pick.use : 'Khung có sẵn đề mục, chỗ đặt ảnh và chỗ trống [cần …] để điền. Không có số liệu hay kết quả dựng sẵn.'}>
      {!pick ? (
        <div className="pe-add"><section><div>{POST_TEMPLATES.map(t => <button key={t.id} type="button" onClick={() => setPick(t)}><b>{t.name}</b><small>{t.use}</small></button>)}</div></section></div>
      ) : (
        <div className="pe-tpl">
          <p className="field-note">Cấu trúc khung: {rows.filter(r => r.kind === 'h2').length} phần chính, {slots} chỗ đặt ảnh (khung nét đứt để bạn chọn ảnh; chưa có ảnh thì trang công khai không hiện).</p>
          <ol className="pe-tpl__rows">{rows.map((r, i) => <li key={i} className={`is-${r.kind}`}><span>{ROW_ICON[r.kind]}</span><div>{r.text}{r.size && <small>Khung ảnh: {r.size}</small>}</div></li>)}</ol>
          {!empty && <p className="field-note"><b>Bài đang có nội dung.</b> “Thêm vào cuối” và “Chèn tại vị trí đang chọn”{activeLabel ? ` (sau khối ${activeLabel})` : ''} giữ nguyên chữ đang có. “Thay toàn bộ” sẽ hỏi lại trước khi thay; bấm Hoàn tác (Ctrl + Z) để lấy lại.</p>}
        </div>
      )}
    </Modal>
  );
}
