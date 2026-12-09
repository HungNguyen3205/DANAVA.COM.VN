'use client';
/** Cài đặt một website: tên, địa chỉ thử nghiệm, tên miền mong muốn (chưa xác minh), lịch sử phiên bản, khách liên hệ, thùng rác. */
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowLeft, ExternalLink, History, Inbox, PenLine, RotateCcw, Trash2, Upload } from 'lucide-react';
import { api, ApiError, fmtDate } from './client';
import { canEdit, canManage, useBuilder } from './BuilderGate';
import { publicUrl, StatusBadge, type SiteCard } from './WebsitesScreen';
import { Confirm, toast } from './ui';

type Meta = Omit<SiteCard, 'preview' | 'newLeads'> & { workspaceId: string; trashedAt: number | null };
type Version = { version: number; createdAt: number; author: string; note: string; live: boolean };

export function SiteSettingsScreen({ siteId }: { siteId: string }) {
  const router = useRouter();
  const { ws, workspaces, setWs } = useBuilder();
  const [meta, setMeta] = useState<Meta | null>(null);
  const [versions, setVersions] = useState<Version[]>([]);
  const [error, setError] = useState<ApiError | null>(null);
  const [form, setForm] = useState({ name: '', slug: '', domain: '' });
  const [saving, setSaving] = useState(false);
  const [restore, setRestore] = useState<{ v: Version; mode: 'draft' | 'publish' } | null>(null);
  const [destroy, setDestroy] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [s, v] = await Promise.all([api<{ meta: Meta }>(`/api/builder/sites/${siteId}/`), api<{ versions: Version[] }>(`/api/builder/sites/${siteId}/versions/`)]);
      setMeta(s.meta); setVersions(v.versions);
      setForm({ name: s.meta.name, slug: s.meta.slug, domain: s.meta.settings.domain || '' });
    } catch (e) { setError(e as ApiError); }
  }, [siteId]);
  useEffect(() => { load(); }, [load]);
  // Website thuộc không gian khác với không gian đang chọn: chuyển theo để quyền hiển thị đúng
  useEffect(() => { if (meta && ws && meta.workspaceId !== ws.id && workspaces.some(w => w.id === meta.workspaceId)) setWs(meta.workspaceId); }, [meta, ws, workspaces, setWs]);

  const editable = canEdit(ws), manager = canManage(ws);
  const dirty = !!meta && (form.name !== meta.name || form.slug !== meta.slug || form.domain !== (meta.settings.domain || ''));

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!meta) return;
    setSaving(true);
    try {
      const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/`, { method: 'PATCH', body: { action: 'settings', name: form.name, slug: form.slug, domain: form.domain } });
      setMeta(v.meta); setForm({ name: v.meta.name, slug: v.meta.slug, domain: v.meta.settings.domain || '' });
      toast('Đã lưu cài đặt website.');
    } catch (err) { toast((err as Error).message, 'error'); }
    setSaving(false);
  }
  async function doRestore() {
    if (!restore) return;
    setBusy(true);
    try {
      const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/versions/`, { method: 'POST', body: { version: restore.v.version, mode: restore.mode } });
      setMeta(v.meta); setRestore(null);
      toast(restore.mode === 'publish' ? `Đã xuất bản lại phiên bản #${restore.v.version}.` : `Đã đưa phiên bản #${restore.v.version} vào bản nháp.`);
      load();
    } catch (err) { toast((err as Error).message, 'error'); }
    setBusy(false);
  }
  async function trash(on: boolean) {
    try { const v = await api<{ meta: Meta }>(`/api/builder/sites/${siteId}/`, { method: 'PATCH', body: { action: on ? 'trash' : 'restore' } }); setMeta(v.meta); toast(on ? 'Đã chuyển vào thùng rác. Trang công khai tạm ngừng.' : 'Đã khôi phục website.'); }
    catch (err) { toast((err as Error).message, 'error'); }
  }
  async function doDestroy() {
    setBusy(true);
    try { await api(`/api/builder/sites/${siteId}/`, { method: 'DELETE' }); toast('Đã xóa vĩnh viễn website.'); router.push('/builder/'); }
    catch (err) { toast((err as Error).message, 'error'); setBusy(false); }
  }

  if (error) return (
    <div className="bd-page"><div className="bd-state" role="alert"><AlertTriangle aria-hidden="true" className="bd-state__icon" /><h2>{error.status === 404 ? 'Không tìm thấy website' : 'Chưa tải được website'}</h2><p>{error.message}</p>
      <div className="bd-state__actions"><Link className="bd-btn" href="/builder/">Về danh sách</Link>{error.status !== 404 && <button className="bd-btn" onClick={load}>Thử lại</button>}</div></div></div>
  );
  if (!meta) return <div className="bd-page"><p className="bd-muted" role="status">Đang tải…</p></div>;
  const trashed = meta.status === 'trashed';

  return (
    <div className="bd-page bd-page--narrow">
      <Link href="/builder/" className="bd-back"><ArrowLeft aria-hidden="true" /> Website của tôi</Link>
      <div className="bd-page__head">
        <div><h1>{meta.name}</h1><p><StatusBadge status={meta.status} /> {meta.kind === 'landing' ? 'Landing page' : 'Website nhiều trang'} · sửa lần cuối {fmtDate(meta.updatedAt)}{meta.updatedBy ? ` bởi ${meta.updatedBy}` : ''}</p></div>
        <div className="bd-page__actions">
          {!trashed && <Link className="bd-btn bd-btn--primary" href={`/builder/w/${siteId}/`}><PenLine aria-hidden="true" /> {editable ? 'Sửa nội dung' : 'Xem nội dung'}</Link>}
          {meta.publishedVersion != null && !trashed && <a className="bd-btn" href={publicUrl(meta.slug)} target="_blank" rel="noopener"><ExternalLink aria-hidden="true" /> Trang thử nghiệm</a>}
        </div>
      </div>

      {trashed && <div className="bd-alert bd-alert--warn" role="status"><Trash2 aria-hidden="true" /> Website đang trong thùng rác, trang công khai tạm ngừng.{editable && <button className="bd-btn bd-btn--sm" onClick={() => trash(false)}>Khôi phục</button>}</div>}

      <form className="bd-card" onSubmit={save} aria-labelledby="ss-basic">
        <h2 id="ss-basic">Thông tin chung</h2>
        <label className="bd-field"><span>Tên website (chỉ dùng trong Web Builder)</span><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={150} readOnly={!editable} required /></label>
        <label className="bd-field"><span>Địa chỉ thử nghiệm</span>
          <div className="bd-affix"><span>{typeof location !== 'undefined' ? location.host : ''}/s/</span><input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })} maxLength={40} readOnly={!editable} pattern="[a-z0-9]+(-[a-z0-9]+)*" required /><span>/</span></div>
          <small>Chữ thường không dấu, số, gạch ngang. Đổi địa chỉ thì liên kết cũ ngừng hoạt động.</small>
        </label>
        <label className="bd-field"><span>Tên miền riêng mong muốn</span><input value={form.domain} onChange={e => setForm({ ...form, domain: e.target.value.trim() })} placeholder="vidu.vn" maxLength={253} readOnly={!editable} inputMode="url" />
          <small>Chỉ ghi nhận để DANAVA chuẩn bị. <b>Chưa xác minh — giai đoạn sau</b>: kết nối tên miền, kiểm tra DNS và cấp SSL tự động chưa có trong bản MVP.</small>
        </label>
        {form.domain && (
          <div className="bd-dns">
            <p><b>Hướng dẫn cho giai đoạn sau</b> (chưa cần làm bây giờ): khi tính năng mở, bạn sẽ trỏ bản ghi DNS của <code>{form.domain}</code> theo thông số DANAVA cung cấp. Đừng đổi DNS khi chưa có hướng dẫn chính thức.</p>
          </div>
        )}
        {editable && <div className="bd-card__foot"><button className="bd-btn bd-btn--primary" disabled={!dirty || saving}>{saving ? 'Đang lưu…' : 'Lưu cài đặt'}</button>{dirty && <button type="button" className="bd-btn" onClick={() => setForm({ name: meta.name, slug: meta.slug, domain: meta.settings.domain || '' })}>Hoàn tác</button>}</div>}
      </form>

      <section className="bd-card" id="phien-ban" aria-labelledby="ss-ver">
        <h2 id="ss-ver"><History aria-hidden="true" /> Lịch sử xuất bản</h2>
        <p className="bd-muted">Mỗi lần xuất bản lưu một phiên bản cố định. Có thể đưa phiên bản cũ vào bản nháp để xem lại, hoặc xuất bản lại ngay.</p>
        {!versions.length ? <p className="bd-muted">Chưa xuất bản lần nào.</p> : (
          <ol className="bd-versions">
            {versions.map(v => (
              <li key={v.version} className={v.live ? 'is-live' : ''}>
                <div><strong>Phiên bản #{v.version}</strong>{v.live && <span className="bd-badge bd-badge--live">Đang công khai</span>}<small>{fmtDate(v.createdAt)} · {v.author || '—'}</small>{v.note && <p>{v.note}</p>}</div>
                {editable && !trashed && <div className="bd-versions__actions">
                  <button className="bd-btn bd-btn--sm" onClick={() => setRestore({ v, mode: 'draft' })}><RotateCcw aria-hidden="true" /> Đưa vào bản nháp</button>
                  {!v.live && <button className="bd-btn bd-btn--sm" onClick={() => setRestore({ v, mode: 'publish' })}><Upload aria-hidden="true" /> Xuất bản lại</button>}
                </div>}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="bd-card" aria-labelledby="ss-leads">
        <h2 id="ss-leads"><Inbox aria-hidden="true" /> Khách liên hệ</h2>
        <p className="bd-muted">Thông tin khách gửi qua form của website này.</p>
        <Link className="bd-btn" href={`/builder/khach/?site=${siteId}`}>Xem khách liên hệ</Link>
      </section>

      {editable && (
        <section className="bd-card bd-card--danger" aria-labelledby="ss-danger">
          <h2 id="ss-danger">Vùng nguy hiểm</h2>
          {!trashed ? <><p>Chuyển vào thùng rác: trang công khai tạm ngừng ngay, dữ liệu vẫn còn và khôi phục được.</p><button className="bd-btn bd-btn--danger" onClick={() => trash(true)}><Trash2 aria-hidden="true" /> Chuyển vào thùng rác</button></>
            : manager ? <><p>Xóa vĩnh viễn website và mọi phiên bản. Khách liên hệ đã nhận vẫn được giữ trong mục Khách liên hệ. Không hoàn tác được.</p><button className="bd-btn bd-btn--danger" onClick={() => setDestroy(true)}>Xóa vĩnh viễn</button></>
              : <p className="bd-muted">Chỉ Quản lý mới xóa vĩnh viễn được.</p>}
        </section>
      )}

      {restore && <Confirm title={restore.mode === 'publish' ? `Xuất bản lại phiên bản #${restore.v.version}?` : `Đưa phiên bản #${restore.v.version} vào bản nháp?`} confirm={restore.mode === 'publish' ? 'Xuất bản lại' : 'Đưa vào bản nháp'} busy={busy}
        text={restore.mode === 'publish' ? <p>Trang công khai sẽ hiển thị phiên bản #{restore.v.version} ngay. Bản nháp hiện tại cũng được thay bằng phiên bản này.</p> : <p>Bản nháp hiện tại sẽ được thay bằng phiên bản #{restore.v.version}. Trang công khai <b>không đổi</b> cho đến khi bạn xuất bản.</p>}
        onConfirm={doRestore} onClose={() => setRestore(null)} />}
      {destroy && <Confirm title="Xóa vĩnh viễn website?" danger confirm="Xóa vĩnh viễn" busy={busy} text={<p>Website <b>{meta.name}</b> cùng toàn bộ phiên bản sẽ bị xóa (khách liên hệ đã nhận vẫn được giữ). Không hoàn tác được.</p>} onConfirm={doDestroy} onClose={() => setDestroy(false)} />}
    </div>
  );
}
