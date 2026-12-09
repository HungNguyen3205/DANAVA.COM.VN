'use client';
/** Thư viện ảnh của không gian làm việc: tải lên (kéo thả hoặc chọn), mô tả ảnh (alt), dung lượng đã dùng, xóa. */
import { useCallback, useEffect, useState, type DragEvent } from 'react';
import { AlertTriangle, Trash2, Copy, ImageOff } from 'lucide-react';
import { api, ApiError, fmtBytes, fmtTime } from './client';
import { canEdit, useBuilder } from './BuilderGate';
import { uploadAsset, UploadButton, type Asset } from './AssetPicker';
import { Confirm, EmptyArt, toast } from './ui';

export function MediaScreen() {
  const { ws } = useBuilder();
  const [items, setItems] = useState<Asset[] | null>(null);
  const [used, setUsed] = useState(0), [quota, setQuota] = useState(1);
  const [error, setError] = useState<ApiError | null>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [del, setDel] = useState<Asset | null>(null);
  const editable = canEdit(ws);

  const load = useCallback(async () => {
    if (!ws) return;
    try { const v = await api<{ items: Asset[]; used: number; quota: number }>(`/api/builder/assets/?ws=${ws.id}`); setItems(v.items); setUsed(v.used); setQuota(v.quota); setError(null); }
    catch (e) { setError(e as ApiError); }
  }, [ws]);
  useEffect(() => { setItems(null); load(); }, [load]);

  async function drop(e: DragEvent) {
    e.preventDefault(); setDrag(false);
    if (!ws || !editable) return;
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/'));
    if (!files.length) return;
    setBusy(true);
    let n = 0;
    for (const f of files.slice(0, 20)) { try { await uploadAsset(ws.id, f); n++; } catch (err) { toast(`${f.name}: ${(err as Error).message}`, 'error'); } }
    setBusy(false);
    if (n) toast(`Đã tải lên ${n} ảnh.`);
    load();
  }
  async function saveAlt(a: Asset, alt: string) {
    if (alt === a.alt) return;
    try { const v = await api<{ asset: Asset }>('/api/builder/assets/', { method: 'PATCH', body: { id: a.id, alt } }); setItems(x => x?.map(y => (y.id === a.id ? v.asset : y)) || null); toast('Đã lưu mô tả ảnh.'); }
    catch (e) { toast((e as Error).message, 'error'); }
  }
  async function remove(a: Asset) {
    try { await api('/api/builder/assets/', { method: 'DELETE', body: { id: a.id } }); toast('Đã xóa ảnh.'); setDel(null); load(); }
    catch (e) { toast((e as Error).message, 'error'); }
  }
  const pct = Math.min(100, Math.round((used / quota) * 100));

  return (
    <div className="bd-page" onDragOver={e => { if (editable) { e.preventDefault(); setDrag(true); } }} onDragLeave={e => { if (e.currentTarget === e.target) setDrag(false); }} onDrop={drop}>
      <div className="bd-page__head">
        <div>
          <h1>Thư viện ảnh</h1>
          <p>Ảnh dùng chung cho các website trong không gian này. Nhận PNG, JPG, WebP tối đa 6 MB; ảnh được nén sang WebP, cạnh dài tối đa 2400px.</p>
        </div>
        {editable && ws && <UploadButton ws={ws.id} className="bd-btn bd-btn--primary" onDone={() => load()} />}
      </div>
      <div className="bd-quota" aria-label="Dung lượng đã dùng">
        <div className="bd-quota__bar"><span style={{ width: `${pct}%` }} /></div>
        <small>Đã dùng {fmtBytes(used)} / {fmtBytes(quota)} ({pct}%)</small>
      </div>
      {editable && <div className={`bd-drop ${drag ? 'is-on' : ''}`} aria-hidden={!drag}>{busy ? 'Đang tải lên…' : 'Thả ảnh vào đây để tải lên'}</div>}
      {error ? (
        <div className="bd-state" role="alert"><AlertTriangle aria-hidden="true" className="bd-state__icon" /><h2>Chưa tải được thư viện</h2><p>{error.message}</p><button className="bd-btn" onClick={load}>Thử lại</button></div>
      ) : !items ? <p className="bd-muted" role="status">Đang tải…</p>
        : !items.length ? <div className="bd-empty"><EmptyArt kind="media" /><h2>Chưa có ảnh nào</h2><p>Kéo thả ảnh vào trang này hoặc bấm “Tải ảnh lên”. Ảnh tải lên dùng được ngay trong trình chỉnh sửa.</p></div>
        : (
          <ul className="bd-assets">
            {items.map(a => (
              <li key={a.id} className="bd-asset">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={a.url} alt={a.alt || a.name} loading="lazy" />
                <div className="bd-asset__body">
                  <strong title={a.name}>{a.name}</strong>
                  <small>{a.width}×{a.height} · {fmtBytes(a.bytes)} · {fmtTime(a.createdAt)}</small>
                  <label className="bd-field bd-field--compact"><span>Mô tả ảnh (alt) {!a.alt && <em className="bd-warn-inline"><ImageOff aria-hidden="true" /> chưa có</em>}</span>
                    <input defaultValue={a.alt} maxLength={300} readOnly={!editable} placeholder="Mô tả ngắn nội dung ảnh" onBlur={e => saveAlt(a, e.target.value.trim())} onKeyDown={e => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }} />
                  </label>
                  <div className="bd-asset__actions">
                    <button className="bd-btn bd-btn--sm" onClick={() => { navigator.clipboard?.writeText(location.origin + a.url).then(() => toast('Đã chép đường dẫn ảnh.'), () => toast('Chưa chép được.', 'error')); }}><Copy aria-hidden="true" /> Chép link</button>
                    {editable && <button className="bd-icon-btn bd-icon-btn--danger" onClick={() => setDel(a)} aria-label={`Xóa ảnh ${a.name}`}><Trash2 aria-hidden="true" /></button>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      {del && <Confirm title="Xóa ảnh?" danger confirm="Xóa ảnh" text={<p>Ảnh <b>{del.name}</b> sẽ bị xóa khỏi thư viện. Website đang dùng ảnh này sẽ hiện khung ảnh trống ở lần lưu/xuất bản sau.</p>} onConfirm={() => remove(del)} onClose={() => setDel(null)} />}
    </div>
  );
}
