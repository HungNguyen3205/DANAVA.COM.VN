'use client';
/** Chọn ảnh từ thư viện của không gian làm việc (hoặc tải ảnh mới lên). Dùng trong trình sửa, luồng tạo website. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Upload, Loader2, Check, ImageOff } from 'lucide-react';
import { WORKSPACE_QUOTA } from '@/lib/builder/schema';
import { api, fmtBytes } from './client';
import { Dialog, EmptyArt, toast } from './ui';

export type Asset = { id: string; url: string; name: string; alt: string; bytes: number; width: number; height: number; createdAt: number };

export async function uploadAsset(ws: string, file: File): Promise<Asset> {
  if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) throw Error('Chỉ nhận ảnh PNG, JPG hoặc WebP.');
  if (file.size > WORKSPACE_QUOTA.imageBytes) throw Error('Ảnh tối đa 6 MB.');
  const v = await api<{ asset: Asset }>(`/api/builder/assets/?ws=${ws}`, { method: 'POST', raw: file, headers: { 'Content-Type': 'application/octet-stream', 'x-file-name': encodeURIComponent(file.name) } });
  return v.asset;
}

export function UploadButton({ ws, onDone, label = 'Tải ảnh lên', multiple = true, className = 'bd-btn' }: { ws: string; onDone: (a: Asset[]) => void; label?: string; multiple?: boolean; className?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    const done: Asset[] = [];
    for (const f of Array.from(files).slice(0, 20)) {
      try { done.push(await uploadAsset(ws, f)); }
      catch (e) { toast(`${f.name}: ${(e as Error).message}`, 'error'); }
    }
    setBusy(false);
    if (input.current) input.current.value = '';
    if (done.length) { toast(done.length > 1 ? `Đã tải lên ${done.length} ảnh.` : 'Đã tải ảnh lên.'); onDone(done); }
  }
  return (
    <>
      <button type="button" className={className} onClick={() => input.current?.click()} disabled={busy}>
        {busy ? <Loader2 className="bd-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />} {busy ? 'Đang tải lên…' : label}
      </button>
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" multiple={multiple} hidden onChange={e => pick(e.target.files)} />
    </>
  );
}

export function AssetPicker({ ws, current, onPick, onClose }: { ws: string; current?: string; onPick: (a: Asset) => void; onClose: () => void }) {
  const [items, setItems] = useState<Asset[] | null>(null);
  const [error, setError] = useState('');
  const [sel, setSel] = useState(current || '');
  const load = useCallback(async () => {
    try { setItems((await api<{ items: Asset[] }>(`/api/builder/assets/?ws=${ws}`)).items); setError(''); }
    catch (e) { setError((e as Error).message); }
  }, [ws]);
  useEffect(() => { load(); }, [load]);
  const chosen = items?.find(a => a.url === sel);
  return (
    <Dialog title="Chọn ảnh" onClose={onClose} wide footer={<>
      <UploadButton ws={ws} onDone={a => { setItems(x => [...a, ...(x || [])]); setSel(a[0].url); }} />
      <span className="bd-grow" />
      <button className="bd-btn" onClick={onClose}>Hủy</button>
      <button className="bd-btn bd-btn--primary" disabled={!chosen} onClick={() => chosen && onPick(chosen)}>Dùng ảnh này</button>
    </>}>
      {error ? <p className="bd-alert bd-alert--error" role="alert">{error} <button className="bd-link" onClick={load}>Thử lại</button></p>
        : !items ? <p className="bd-muted" role="status"><Loader2 className="bd-spin" aria-hidden="true" /> Đang tải thư viện ảnh…</p>
        : !items.length ? <div className="bd-empty bd-empty--small"><EmptyArt kind="media" /><h3>Thư viện chưa có ảnh</h3><p>Tải ảnh PNG, JPG hoặc WebP (tối đa 6 MB). Ảnh được nén tự động.</p></div>
        : (
          <ul className="bd-assets bd-assets--pick" role="listbox" aria-label="Ảnh trong thư viện">
            {items.map(a => (
              <li key={a.id} role="option" aria-selected={sel === a.url}>
                <button className={sel === a.url ? 'is-on' : ''} onClick={() => setSel(a.url)} onDoubleClick={() => onPick(a)} title={a.name}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.alt || a.name} loading="lazy" />
                  {sel === a.url && <span className="bd-assets__tick"><Check aria-hidden="true" /></span>}
                  <span className="bd-assets__name">{a.name}<small>{a.width}×{a.height} · {fmtBytes(a.bytes)}</small></span>
                  {!a.alt && <span className="bd-assets__warn" title="Ảnh chưa có mô tả (alt)"><ImageOff aria-hidden="true" /></span>}
                </button>
              </li>
            ))}
          </ul>
        )}
    </Dialog>
  );
}
