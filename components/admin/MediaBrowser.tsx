'use client';
/**
 * Thư viện ảnh: MỌI ảnh của website = ảnh có sẵn (public/assets, danh mục lib/asset-catalog.json) + ảnh tải lên từ admin.
 * Chia nhóm theo khu vực website (lib/media-groups.ts), tìm theo tên / thư mục, xem chi tiết, chép đường dẫn,
 * biết ảnh đang được nội dung nào dùng. mode="pick": bấm ảnh để chọn (nút "Chọn từ thư viện" ở các ô ảnh).
 * Quản lý (mode="manage"): đặt tên hiển thị, gắn tag, gom vào nhóm tự đặt; chọn nhiều ảnh để gom nhóm / gắn tag / xóa hàng loạt.
 * Chỉ xóa được ảnh TẢI LÊN; ảnh có sẵn của website chỉ đặt tên / tag / nhóm. Lưu: app/api/admin/media (lib/media-meta.ts).
 */
import { Check, Copy, ExternalLink, FolderPlus, Pencil, Search, Tag, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import catalog from '@/lib/asset-catalog.json';
import { MEDIA_GROUPS, OTHER_GROUP, groupOf, mediaName } from '@/lib/media-groups';
import type { SiteData } from '@/lib/content';
import { uploadMedia } from '../upload-media';
import { matches } from './ui';
import { ask } from './kit';
import { csrfToken } from '../adminData';

type Meta = { title?: string; tags?: string[]; folder?: string };
async function mediaApi(method: 'PATCH' | 'DELETE', body: unknown) {
  const r = await fetch('/api/admin/media/', { method, headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify(body) });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || 'Không lưu được.');
  return v as { meta?: Record<string, Meta>; folders?: string[]; deleted?: number };
}

type Item = { url: string; bytes: number; w?: number; h?: number; created?: string; uploaded?: boolean };
const PAGE = 60;
const fmtBytes = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

/* ---- Ảnh nào đang được nội dung nào dùng (quét toàn bộ dữ liệu website một lần) ---- */
const AREA: Record<string, string> = {
  posts: 'Bài viết', projects: 'Dự án', services: 'Giải pháp', subServices: 'Giải pháp con', clients: 'Đối tác', staff: 'Đội ngũ',
  showcase: 'Portfolio', testimonials: 'Nhận xét', topics: 'Danh mục bài viết', landings: 'Landing page', pageSeo: 'SEO từng trang',
  blocks: 'Khối nội dung', extras: 'Cấu hình trang', texts: 'Chữ trên trang', homeHero: 'Màn mở đầu trang chủ', careers: 'Tuyển dụng', media: 'Hình ảnh & Video', combo: 'Combo phòng tập', news: 'DANAVA NEWS'
};
function usageIndex(data: SiteData | undefined) {
  const map = new Map<string, Set<string>>();
  if (!data) return map;
  const add = (url: string, where: string) => { const s = map.get(url) || new Set(); s.add(where); map.set(url, s); };
  const walk = (v: unknown, where: string) => {
    if (typeof v === 'string') { for (const m of v.matchAll(/\/assets\/[a-zA-Z0-9/_.-]+\.(?:webp|png|jpe?g|svg)/g)) add(m[0], where); return; }
    if (Array.isArray(v)) { for (const x of v) walk(x, where); return; }
    if (v && typeof v === 'object') for (const x of Object.values(v)) walk(x, where);
  };
  for (const [key, value] of Object.entries(data)) {
    const area = AREA[key] || 'Nội dung khác';
    if (Array.isArray(value)) for (const item of value) {
      const o = item as { title?: string; name?: string; id?: string };
      walk(item, `${area}: ${o?.title || o?.name || o?.id || ''}`.replace(/: $/, ''));
    }
    else walk(value, area);
  }
  return map;
}

export function MediaBrowser({ mode = 'manage', data, onPick, value }: { mode?: 'manage' | 'pick'; data?: SiteData; onPick?: (url: string) => void; value?: string }) {
  const [uploads, setUploads] = useState<Item[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [group, setGroup] = useState('');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(PAGE);
  const [sel, setSel] = useState('');
  const [copied, setCopied] = useState('');
  const [meta, setMeta] = useState<Record<string, Meta>>({});
  const [folders, setFolders] = useState<string[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [newTag, setNewTag] = useState('');
  const [keepOriginal, setKeepOriginal] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const manage = mode === 'manage';

  const load = () => fetch('/api/admin/media/', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw Error('Không tải được ảnh tải lên.'); return r.json(); })
    .then(v => {
      setUploads((v.items as { url: string; bytes: number; created: string }[]).map(x => ({ ...x, uploaded: true })));
      setMeta(v.meta || {}); setFolders(v.folders || []);
    })
    .catch(e => setError(e.message));
  /** Lưu thông tin ảnh / nhóm rồi cập nhật ngay danh sách */
  async function save(body: unknown) {
    setError('');
    try { const v = await mediaApi('PATCH', body); if (v.meta) setMeta(v.meta); if (v.folders) setFolders(v.folders); }
    catch (e) { setError((e as Error).message); }
  }
  const titleOf = (url: string) => meta[url]?.title || mediaName(url);
  useEffect(() => { void load(); }, []);

  const all: Item[] = useMemo(() => [...uploads, ...(catalog as Item[])], [uploads]);
  const usage = useMemo(() => usageIndex(data), [data]);
  const counts = useMemo(() => { const c = new Map<string, number>(); for (const it of all) { const g = groupOf(it.url).id; c.set(g, (c.get(g) || 0) + 1); } return c; }, [all]);
  // Nhóm tự đặt (f:<tên>) và tag (t:<tag>)
  const folderCount = useMemo(() => { const c = new Map<string, number>(); for (const m of Object.values(meta)) if (m.folder) c.set(m.folder, (c.get(m.folder) || 0) + 1); return c; }, [meta]);
  const tagCount = useMemo(() => { const c = new Map<string, number>(); for (const m of Object.values(meta)) for (const t of m.tags || []) c.set(t, (c.get(t) || 0) + 1); return [...c.entries()].sort((a, b) => b[1] - a[1]); }, [meta]);
  const inGroup = (url: string) => !group || (group.startsWith('f:') ? meta[url]?.folder === group.slice(2) : group.startsWith('t:') ? !!meta[url]?.tags?.includes(group.slice(2)) : groupOf(url).id === group);
  const groups = [...MEDIA_GROUPS, OTHER_GROUP].filter(g => counts.get(g.id));
  const sections = [...new Set(groups.map(g => g.section))];

  const shown = all.filter(it => inGroup(it.url) && matches(q, mediaName(it.url), meta[it.url]?.title || '', (meta[it.url]?.tags || []).join(' '), meta[it.url]?.folder || '', it.url, groupOf(it.url).label));
  const checkedList = [...checked];
  const checkedUploads = checkedList.filter(u => u.startsWith('/assets/uploads/'));
  const toggle = (url: string) => setChecked(c => { const n = new Set(c); if (n.has(url)) n.delete(url); else n.add(url); return n; });
  async function remove(urls: string[]) {
    const ups = urls.filter(u => u.startsWith('/assets/uploads/'));
    if (!ups.length) return;
    const used = ups.filter(u => usage.get(u)?.size);
    if (!(await ask(`Xóa ${ups.length} ảnh tải lên?`, { body: used.length ? `${used.length} ảnh đang được nội dung dùng — chỗ đó sẽ mất ảnh. Không hoàn tác được.` : 'Ảnh bị xóa vĩnh viễn, không hoàn tác được.', confirmLabel: 'Xóa ảnh' }))) return;
    setError('');
    try { await mediaApi('DELETE', { urls: ups }); setChecked(new Set()); if (ups.includes(sel)) setSel(''); await load(); }
    catch (e) { setError((e as Error).message); }
  }
  async function newFolder(urls?: string[]) {
    const name = prompt('Tên nhóm mới (vd. Đội ngũ 2026, Ảnh sự kiện, Banner):')?.trim();
    if (!name) return;
    if (urls?.length) await save({ urls, folder: name }); else await save({ createFolder: name });
    setGroup('f:' + name);
  }
  const current = all.find(it => it.url === sel);

  async function upload(f?: File) {
    if (!f) return;
    setBusy(true); setError('');
    try {
      const url = await uploadMedia(f, { original: keepOriginal });
      await load();
      setGroup('uploads'); setQ(''); setSel(url);
      if (mode === 'pick') onPick?.(url);
    } catch (e) { setError(e instanceof Error ? e.message : 'Lỗi tải ảnh'); }
    setBusy(false);
  }
  const copy = (url: string) => { void navigator.clipboard?.writeText(url).then(() => { setCopied(url); setTimeout(() => setCopied(''), 1500); }); };

  return (
    <div className={`mb mb--${mode}`}>
      <aside className="mb-side" aria-label="Nhóm ảnh">
        <button type="button" className={!group ? 'is-on' : ''} onClick={() => { setGroup(''); setLimit(PAGE); }}>Tất cả ảnh <span>{all.length}</span></button>
        {(folders.length > 0 || manage) && (
          <div className="mb-side__sec">
            <b>Nhóm của bạn</b>
            {folders.map(f => <button key={f} type="button" className={group === 'f:' + f ? 'is-on' : ''} onClick={() => { setGroup('f:' + f); setLimit(PAGE); }}>{f} <span>{folderCount.get(f) || 0}</span></button>)}
            {manage && <button type="button" className="mb-side__add" onClick={() => newFolder()}><FolderPlus size={14} /> Tạo nhóm</button>}
          </div>
        )}
        {tagCount.length > 0 && (
          <div className="mb-side__sec">
            <b>Tag</b>
            <div className="mb-tags">{tagCount.map(([t, n]) => <button key={t} type="button" className={`mb-tag${group === 't:' + t ? ' is-on' : ''}`} onClick={() => { setGroup(group === 't:' + t ? '' : 't:' + t); setLimit(PAGE); }}>#{t} <span>{n}</span></button>)}</div>
          </div>
        )}
        {sections.map(sec => (
          <div key={sec} className="mb-side__sec">
            <b>{sec}</b>
            {groups.filter(g => g.section === sec).map(g => (
              <button key={g.id} type="button" title={g.hint} className={group === g.id ? 'is-on' : ''} onClick={() => { setGroup(g.id); setLimit(PAGE); }}>{g.label} <span>{counts.get(g.id)}</span></button>
            ))}
          </div>
        ))}
      </aside>

      <div className="mb-main">
        <div className="mb-bar">
          <div className="mb-search"><Search size={16} aria-hidden="true" /><input type="search" value={q} onChange={e => { setQ(e.target.value); setLimit(PAGE); }} placeholder="Tìm theo tên ảnh, thư mục…" aria-label="Tìm ảnh" /></div>
          <label className="toggle-label" style={{ fontSize: 13, whiteSpace: 'nowrap' }} title="Giữ nguyên độ phân giải gốc của ảnh tải lên (tối đa 15 MB)">
            <input type="checkbox" checked={keepOriginal} onChange={e => setKeepOriginal(e.target.checked)} /> Giữ kích cỡ gốc
          </label>
          <button type="button" className="mb-upload" disabled={busy} onClick={() => file.current?.click()}><Upload size={16} /> {busy ? 'Đang tải…' : 'Tải ảnh mới'}</button>
          <input ref={file} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; void upload(f); }} />
        </div>
        <p className="mb-meta">
          {group.startsWith('f:') ? <><b>Nhóm: {group.slice(2)}</b>{manage && <> · <button type="button" className="mb-link" onClick={() => { const to = prompt('Đổi tên nhóm:', group.slice(2))?.trim(); if (to && to !== group.slice(2)) { void save({ renameFolder: { from: group.slice(2), to } }); setGroup('f:' + to); } }}>Đổi tên</button> · <button type="button" className="mb-link mb-link--danger" onClick={async () => { if (await ask(`Xóa nhóm “${group.slice(2)}”?`, { body: 'Ảnh trong nhóm vẫn giữ nguyên, chỉ bỏ khỏi nhóm.', confirmLabel: 'Xóa nhóm' })) { void save({ deleteFolder: group.slice(2) }); setGroup(''); } }}>Xóa nhóm</button></>} · </>
            : group.startsWith('t:') ? <><b>Tag #{group.slice(2)}</b> · </>
            : group ? <><b>{groups.find(g => g.id === group)?.label}</b> · {groups.find(g => g.id === group)?.hint} · </> : null}
          {shown.length} ảnh{mode === 'pick' ? ' · bấm vào ảnh để chọn' : ''}
        </p>
        {error && <p className="mb-err" role="alert">{error}</p>}
        {manage && checked.size > 0 && (
          <div className="mb-bulk" role="toolbar" aria-label="Thao tác với ảnh đã chọn">
            <b>Đã chọn {checked.size}</b>
            <select value="" aria-label="Gom vào nhóm" onChange={e => { const v = e.target.value; if (v === '__new') void newFolder(checkedList); else if (v === '__none') void save({ urls: checkedList, folder: '' }); else if (v) void save({ urls: checkedList, folder: v }); }}>
              <option value="">Gom vào nhóm…</option>
              {folders.map(f => <option key={f} value={f}>{f}</option>)}
              <option value="__new">+ Nhóm mới…</option>
              <option value="__none">Bỏ khỏi nhóm</option>
            </select>
            <button type="button" onClick={() => { const t = prompt('Gắn tag cho ảnh đã chọn (cách nhau bằng dấu phẩy):')?.split(',').map(x => x.trim()).filter(Boolean); if (t?.length) void save({ urls: checkedList, addTags: t }); }}><Tag size={14} /> Gắn tag</button>
            {checkedUploads.length > 0 && <button type="button" className="mb-bulk__del" onClick={() => remove(checkedUploads)}><Trash2 size={14} /> Xóa {checkedUploads.length} ảnh tải lên</button>}
            <button type="button" onClick={() => setChecked(new Set(shown.slice(0, limit).map(it => it.url)))}>Chọn cả trang</button>
            <button type="button" onClick={() => setChecked(new Set())}>Bỏ chọn</button>
          </div>
        )}

        <ul className="mb-grid">
          {shown.slice(0, limit).map(it => {
            const used = usage.get(it.url)?.size || 0;
            const picked = mode === 'pick' ? value === it.url : sel === it.url;
            return (
              <li key={it.url} className={checked.has(it.url) ? 'is-checked' : ''}>
                {manage && <label className="mb-check" title="Chọn để gom nhóm / gắn tag / xóa"><input type="checkbox" checked={checked.has(it.url)} onChange={() => toggle(it.url)} aria-label={`Chọn ${titleOf(it.url)}`} /></label>}
                <button type="button" className={`mb-card${picked ? ' is-on' : ''}`} onClick={() => (mode === 'pick' ? onPick?.(it.url) : setSel(it.url))} title={it.url}>
                  <span className="mb-card__img"><img src={it.url} alt="" loading="lazy" decoding="async" /></span>
                  <span className="mb-card__name">{titleOf(it.url)}</span>
                  {(meta[it.url]?.folder || meta[it.url]?.tags?.length) ? <span className="mb-card__tags">{meta[it.url]?.folder && <i>▣ {meta[it.url]!.folder}</i>}{meta[it.url]?.tags?.slice(0, 2).map(t => <i key={t}>#{t}</i>)}</span> : null}
                  <span className="mb-card__info">{it.w ? `${it.w}×${it.h} · ` : ''}{fmtBytes(it.bytes)}{used ? <i className="mb-used" title="Đang dùng trong nội dung">● {used}</i> : null}</span>
                  {picked && <span className="mb-card__tick" aria-hidden="true"><Check size={14} /></span>}
                </button>
              </li>
            );
          })}
        </ul>
        {shown.length === 0 && <p className="mb-empty">Không có ảnh nào khớp.</p>}
        {shown.length > limit && <div className="mb-more"><button type="button" onClick={() => setLimit(limit + PAGE)}>Xem thêm {Math.min(PAGE, shown.length - limit)} ảnh</button></div>}
      </div>

      {mode === 'manage' && current && (
        <aside className="mb-detail" aria-label="Chi tiết ảnh">
          <button type="button" className="mb-detail__x" onClick={() => setSel('')} aria-label="Đóng"><X size={16} /></button>
          <a href={current.url} target="_blank" rel="noopener noreferrer" className="mb-detail__img"><img src={current.url} alt="" /></a>
          <label className="mb-field"><span><Pencil size={12} /> Tên hiển thị</span>
            <input key={current.url} defaultValue={meta[current.url]?.title || ''} placeholder={mediaName(current.url)} maxLength={120}
              onBlur={e => { const v = e.currentTarget.value.trim(); if (v !== (meta[current.url]?.title || '')) void save({ urls: [current.url], title: v }); }}
              onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
          </label>
          <label className="mb-field"><span>Nhóm</span>
            <select value={meta[current.url]?.folder || ''} onChange={e => { const v = e.target.value; if (v === '__new') void newFolder([current.url]); else void save({ urls: [current.url], folder: v }); }}>
              <option value="">— Chưa có nhóm —</option>
              {folders.map(f => <option key={f} value={f}>{f}</option>)}
              <option value="__new">+ Nhóm mới…</option>
            </select>
          </label>
          <div className="mb-field"><span><Tag size={12} /> Tag</span>
            <div className="mb-tags">
              {(meta[current.url]?.tags || []).map(t => <span key={t} className="mb-tag is-on">#{t}<button type="button" aria-label={`Bỏ tag ${t}`} onClick={() => save({ urls: [current.url], tags: (meta[current.url]?.tags || []).filter(x => x !== t) })}>×</button></span>)}
            </div>
            <input value={newTag} onChange={e => setNewTag(e.target.value)} placeholder="Thêm tag rồi nhấn Enter" maxLength={30}
              onKeyDown={e => { if (e.key === 'Enter' && newTag.trim()) { e.preventDefault(); void save({ urls: [current.url], addTags: [newTag.trim()] }); setNewTag(''); } }} />
          </div>
          <dl>
            <dt>Nhóm</dt><dd>{groupOf(current.url).label}</dd>
            {current.w ? <><dt>Kích thước</dt><dd>{current.w} × {current.h} px</dd></> : null}
            <dt>Dung lượng</dt><dd>{fmtBytes(current.bytes)}</dd>
            {current.created && <><dt>Tải lên</dt><dd>{new Date(current.created).toLocaleString('vi-VN')}</dd></>}
          </dl>
          <div className="mb-path"><code>{current.url}</code><button type="button" onClick={() => copy(current.url)}>{copied === current.url ? <><Check size={14} /> Đã chép</> : <><Copy size={14} /> Chép</>}</button></div>
          <a className="mb-open" href={current.url} target="_blank" rel="noopener noreferrer"><ExternalLink size={14} /> Mở ảnh gốc</a>
          {current.uploaded
            ? <button type="button" className="mb-delete" onClick={() => remove([current.url])}><Trash2 size={14} /> Xóa ảnh này</button>
            : <small className="mb-note">Ảnh có sẵn của website: đặt tên / nhóm / tag được, không xóa được.</small>}
          <div className="mb-usage">
            <b>Đang dùng trong nội dung</b>
            {usage.get(current.url)?.size
              ? <ul>{[...usage.get(current.url)!].slice(0, 12).map(u => <li key={u}>{u}</li>)}</ul>
              : <small>{current.uploaded ? 'Chưa nội dung nào dùng ảnh này.' : 'Không thấy trong nội dung sửa được; có thể đang dùng trong giao diện cố định của website.'}</small>}
          </div>
        </aside>
      )}
    </div>
  );
}
