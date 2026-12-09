'use client';
/** Kho mẫu: 5 hướng ngành + trang trắng. Xem thử từng mẫu ở khổ máy tính / máy tính bảng / điện thoại trước khi dùng. */
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Eye, Monitor, Smartphone, Tablet, ArrowRight, Check } from 'lucide-react';
import { TEMPLATES, docFromTemplate, type Template } from '@/lib/builder/templates';
import { PageView } from '../site/BwSite';
import { canEdit, useBuilder } from './BuilderGate';
import { Dialog, Thumb } from './ui';

export const DEVICES = [
  { id: 'desktop', label: 'Máy tính', width: 1280, icon: Monitor },
  { id: 'tablet', label: 'Máy tính bảng', width: 820, icon: Tablet },
  { id: 'mobile', label: 'Điện thoại', width: 390, icon: Smartphone }
] as const;
export type Device = (typeof DEVICES)[number]['id'];

export function DeviceSwitch({ value, onChange }: { value: Device; onChange: (d: Device) => void }) {
  return (
    <div className="bd-seg" role="group" aria-label="Khổ màn hình">
      {DEVICES.map(d => (
        <button key={d.id} aria-pressed={value === d.id} className={value === d.id ? 'is-on' : ''} onClick={() => onChange(d.id)} title={d.label}>
          <d.icon aria-hidden="true" /><span className="bd-sr">{d.label}</span>
        </button>
      ))}
    </div>
  );
}

export function TemplatePreview({ tpl, onClose, onUse }: { tpl: Template; onClose: () => void; onUse?: () => void }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [kind, setKind] = useState<'landing' | 'multi'>('landing');
  const doc = useMemo(() => docFromTemplate(tpl, kind), [tpl, kind]);
  const [pageId, setPageId] = useState('');
  const page = doc.pages.find(p => p.id === pageId) || doc.pages[0];
  const width = DEVICES.find(d => d.id === device)!.width;
  return (
    <Dialog title={`Xem thử: ${tpl.name}`} onClose={onClose} wide="full" footer={<>
      <span className="bd-muted bd-grow">Chữ và ảnh trong mẫu là nội dung minh họa, bạn thay bằng thông tin thật sau khi tạo.</span>
      <button className="bd-btn" onClick={onClose}>Đóng</button>
      {onUse && <button className="bd-btn bd-btn--cta" onClick={onUse}>Dùng mẫu này <ArrowRight aria-hidden="true" /></button>}
    </>}>
      <div className="bd-preview-bar">
        <div className="bd-seg" role="group" aria-label="Loại website">
          <button aria-pressed={kind === 'landing'} className={kind === 'landing' ? 'is-on' : ''} onClick={() => { setKind('landing'); setPageId(''); }}>Landing page</button>
          <button aria-pressed={kind === 'multi'} className={kind === 'multi' ? 'is-on' : ''} onClick={() => { setKind('multi'); setPageId(''); }} disabled={!tpl.pages().length}>Nhiều trang</button>
        </div>
        {doc.pages.length > 1 && (
          <label className="bd-inline-select"><span>Trang</span>
            <select value={page.id} onChange={e => setPageId(e.target.value)}>{doc.pages.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
          </label>
        )}
        <DeviceSwitch value={device} onChange={setDevice} />
      </div>
      <div className="bd-stage bd-stage--preview">
        <div className={`bd-frame bd-frame--${device}`} style={{ maxWidth: width }}>
          <PageView ctx={{ doc, page, base: '', mode: 'thumb', slug: '' }} />
        </div>
      </div>
    </Dialog>
  );
}

export function TemplateCard({ tpl, onPreview, action }: { tpl: Template; onPreview: () => void; action: React.ReactNode }) {
  const doc = useMemo(() => docFromTemplate(tpl, 'landing'), [tpl]);
  return (
    <article className="bd-tpl">
      <div className="bd-tpl__thumb"><Thumb doc={doc} /><button className="bd-tpl__peek" onClick={onPreview} tabIndex={-1} aria-hidden="true"><Eye aria-hidden="true" /> Xem thử</button></div>
      <div className="bd-tpl__body">
        <p className="bd-tpl__ind">{tpl.industry}</p>
        <h2>{tpl.name}</h2>
        <p>{tpl.desc}</p>
        <ul>{tpl.features.map(f => <li key={f}><Check aria-hidden="true" />{f}</li>)}</ul>
        <div className="bd-tpl__actions">
          <button className="bd-btn" onClick={onPreview}><Eye aria-hidden="true" /> Xem thử</button>
          {action}
        </div>
      </div>
    </article>
  );
}

export function TemplatesScreen() {
  const { ws } = useBuilder();
  const [open, setOpen] = useState<Template | null>(null);
  const editable = canEdit(ws);
  return (
    <div className="bd-page">
      <div className="bd-page__head">
        <div>
          <h1>Kho mẫu website</h1>
          <p>Mẫu theo ngành dựng từ cùng một bộ khối, chạy tốt trên điện thoại. Chọn mẫu gần nhất với khách hàng rồi tùy chỉnh theo thương hiệu.</p>
        </div>
      </div>
      <div className="bd-tpls">
        {TEMPLATES.map(t => (
          <TemplateCard key={t.id} tpl={t} onPreview={() => setOpen(t)}
            action={editable ? <Link className="bd-btn bd-btn--primary" href={`/builder/tao-moi/?mau=${t.id}`}>Dùng mẫu này</Link> : null} />
        ))}
      </div>
      <section className="bd-later" aria-labelledby="bd-later-tpl">
        <h2 id="bd-later-tpl">Giai đoạn sau</h2>
        <p>Lưu website đã làm thành mẫu riêng của nhóm, mẫu được duyệt cho chiến dịch, thêm biến thể cho từng ngành.</p>
      </section>
      {open && <TemplatePreview tpl={open} onClose={() => setOpen(null)} onUse={editable ? () => { location.href = `/builder/tao-moi/?mau=${open.id}`; } : undefined} />}
    </div>
  );
}
