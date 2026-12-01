'use client';
/**
 * Khung "Sửa" một người trong Đội ngũ & nhân sự (components/Admin.tsx → staffEditor).
 *  - Trái: thẻ xem trước giống thẻ ở trang Đội ngũ (ảnh tách nền nhô lên theo "Độ nhô") + các nút ảnh.
 *  - Phải: Thông tin (họ tên, chức danh, hàng) và Hiển thị (ảnh tách nền, độ nhô).
 */
import { useRef, useState } from 'react';
import { ExternalLink, ImagePlus, Images, Trash2, Upload } from 'lucide-react';
import { LibraryButton } from '../MediaPicker';
import { uploadMedia } from '../upload-media';
import { CropButton, FRAMES } from './ImageCrop';
import { cropStyle } from '@/lib/image-crop';
import { TEAM_GROUPS, type TeamGroup } from '@/lib/team-seed';
import type { SiteData } from '@/lib/content';

type Person = SiteData['staff'][number];

const LIFTS = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30];

export function StaffDetail({ person: p, photo, cut, cutLocked, autoGroup, onChange, onImage, onRemove }: {
  person: Person; photo: string; cut: boolean; cutLocked: boolean; autoGroup: TeamGroup;
  onChange: (patch: Partial<Person>) => void; onImage: (url: string) => void; onRemove: () => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false), [notice, setNotice] = useState('');
  const auto = TEAM_GROUPS.find(g => g.id === autoGroup);
  const lift = p.lift ?? 0;

  async function upload(f?: File) {
    if (!f) return;
    setBusy(true); setNotice('');
    try { onImage(await uploadMedia(f)); setNotice('Đã tải ảnh — bấm Lưu thay đổi để áp dụng.'); }
    catch (e) { setNotice(e instanceof Error ? e.message : 'Lỗi tải ảnh'); }
    setBusy(false);
    if (file.current) file.current.value = '';
  }

  return (
    <div className="sd">
      {/* Ảnh */}
      <aside className="sd-photo">
        <div className={`sd-card${cut ? ' is-cut' : ''}`} style={{ '--sd-lift': cut ? lift : 0 } as React.CSSProperties}>
          {photo
            ? <span className="sd-card__img"><img src={photo} alt={`Ảnh ${p.name}`} style={cropStyle(p.crop)} /></span>
            : <button type="button" className="sd-card__empty" onClick={() => file.current?.click()}><ImagePlus size={26} /><span>Thêm ảnh chân dung</span></button>}
          <span className="sd-card__name"><b>{p.name || 'Họ tên'}</b><small>{p.role}</small></span>
        </div>
        <p className="sd-cap">Xem trước thẻ ở trang Đội ngũ</p>
        <div className="sd-photo__btns">
          <button type="button" className="stf-btn" disabled={busy} onClick={() => file.current?.click()}><Upload size={14} />{busy ? 'Đang tải…' : photo ? 'Đổi ảnh' : 'Tải ảnh lên'}</button>
          <LibraryButton className="stf-btn" value={photo} onPick={onImage}><Images size={14} />Thư viện</LibraryButton>
          {photo && <CropButton src={photo} value={p.crop} frames={[FRAMES.card, FRAMES.circle]} label="Căn khung" onChange={(crop) => onChange({ crop: crop || undefined })} />}
          {photo && <button type="button" className="stf-btn sd-ghost" onClick={() => onImage('')}><Trash2 size={14} />Gỡ ảnh</button>}
        </div>
        <input ref={file} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => upload(e.target.files?.[0])} />
        {notice && <p className="sd-notice" role="status">{notice}</p>}
      </aside>

      <div className="sd-main">
        {/* Thông tin */}
        <section className="sd-sec">
          <h4>Thông tin</h4>
          <div className="sd-grid">
            <label>Họ tên
              <input maxLength={150} value={p.name} onChange={(e) => onChange({ name: e.target.value })} />
            </label>
            <label>Chức danh
              <input maxLength={200} value={p.role} onChange={(e) => onChange({ role: e.target.value })} />
            </label>
            <label className="sd-wide">Nằm ở hàng nào trên trang Đội ngũ
              <select value={p.group || ''} onChange={(e) => onChange({ group: (e.target.value || undefined) as Person['group'] })}>
                <option value="">Tự động theo chức danh → {auto?.no}. {auto?.label}</option>
                {TEAM_GROUPS.map(g => <option key={g.id} value={g.id}>{g.no}. {g.label}</option>)}
              </select>
            </label>
          </div>
        </section>

        {/* Hiển thị */}
        <section className="sd-sec">
          <h4>Hiệu ứng ảnh</h4>
          <label className="sd-switch">
            <input type="checkbox" checked={cut} disabled={cutLocked || !photo} onChange={(e) => onChange({ cutout: e.target.checked || undefined })} />
            <span>
              <b>Ảnh đã tách nền</b>
              <small>{cutLocked ? 'Tự nhận ra: ảnh có nền trong suốt.' : 'Bật khi ảnh chỉ có người, không có phông nền — người sẽ nhô lên khỏi khung thẻ.'}</small>
            </span>
          </label>
          <div className={`sd-lift${cut ? '' : ' is-off'}`}>
            <div className="sd-lift__head">
              <span>Độ nhô lên khỏi thẻ</span>
              <b>{p.lift === undefined ? 'Mặc định' : lift === 0 ? 'Không nhô' : `+${lift}`}</b>
            </div>
            <input type="range" min={0} max={30} step={3} value={lift} disabled={!cut} aria-label="Độ nhô"
              onChange={(e) => onChange({ lift: Number(e.target.value) })} />
            <div className="sd-lift__scale"><span>Thấp</span><span>Cao</span></div>
            <div className="sd-lift__quick">
              {LIFTS.filter(n => n % 6 === 0).map(n => (
                <button key={n} type="button" disabled={!cut} className={p.lift === n ? 'is-on' : ''} onClick={() => onChange({ lift: n })}>{n === 0 ? '0' : `+${n}`}</button>
              ))}
              <button type="button" disabled={!cut || p.lift === undefined} onClick={() => onChange({ lift: undefined })}>Về mặc định</button>
            </div>
            {!cut && <small className="sd-hint">Chỉ dùng được khi bật “Ảnh đã tách nền”.</small>}
          </div>
        </section>

        <footer className="sd-foot">
          <a href={`/doi-ngu/${p.id}/`} target="_blank" rel="noreferrer"><ExternalLink size={14} />Xem trang cá nhân</a>
          <button type="button" className="stf-btn stf-btn--danger" onClick={onRemove}><Trash2 size={14} />Xóa người này</button>
        </footer>
      </div>
    </div>
  );
}
