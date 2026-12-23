'use client';
/**
 * Trình chỉnh sửa trực quan landing page nội bộ.
 * Trái: cây khối (kéo thả, ẩn/hiện, nhân bản, xóa, thêm từ thư viện) · Giữa: xem trước thật (iframe, desktop/tablet/mobile)
 * · Phải: thuộc tính khối đang chọn (Nội dung: chữ, ảnh, liên kết, nút · Hiển thị: cỡ chữ, căn lề, màu, độ rộng, chiều cao, khoảng cách).
 * Dữ liệu khối được kiểm tra hợp lệ khi lưu (lib/page-blocks.ts); giới hạn hiển thị giữ bố cục responsive.
 * Dùng chung cho /lp/ (scope 'landing') và trang chiến dịch (scope 'campaign': thêm khối chỉ dành cho chiến dịch, theme gửi kèm xem trước).
 * Hoàn tác / làm lại: Ctrl+Z · Ctrl+Shift+Z (hoặc Ctrl+Y), lưu tối đa 50 bước.
 * Kéo thả / thanh công cụ ngay trên khung xem trước: iframe gửi 'danava-lp:reorder' · 'danava-lp:action' (lib/preview-dnd.ts),
 * được áp dụng qua CÙNG các hàm move / duplicate / update / remove với cây khối → hoàn tác được như thường.
 */
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, Monitor, Palette, Plus, Redo2, RotateCcw, Smartphone, Tablet, Trash2, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import MediaPicker from '../MediaPicker';
import { SortableList, ask } from './kit';
import { parseAction, parseReorder } from '@/lib/preview-dnd';
import type { Service } from '@/lib/content';
import type { PreviewRender } from '@/components/site/campaign/contract';
import '@/app/admin/campaign-editor.css';
import {
  BLOCKS, STYLE_LIMITS, STYLE_OPTIONS, STYLE_STEP, blockDef, cloneBlock, newBlock, okLink, okVideo,
  type BlockDef, type BlockStyle, type BlockType, type Field, type PageBlock
} from '@/lib/page-blocks';

type Device = 'desktop' | 'tablet' | 'mobile';
/** Bề rộng thật của từng thiết bị; khung xem trước dựng đúng bề rộng này rồi thu nhỏ cho vừa cột giữa (xem đúng bố cục máy tính). */
const DEVICES: { id: Device; label: string; width: number; Icon: typeof Monitor }[] = [
  { id: 'desktop', label: 'Máy tính', width: 1280, Icon: Monitor },
  { id: 'tablet', label: 'Máy tính bảng', width: 820, Icon: Tablet },
  { id: 'mobile', label: 'Điện thoại', width: 390, Icon: Smartphone }
];

const summary = (b: PageBlock) => {
  for (const k of ['title', 'kicker', 'caption', 'alt']) { const v = b.data[k]; if (typeof v === 'string' && v.trim()) return v.length > 42 ? v.slice(0, 42) + '…' : v; }
  return '';
};

type Group = NonNullable<BlockDef['group']>;
const GROUPS: { id: Group; label: string }[] = [
  { id: 'co-ban', label: 'Cơ bản' }, { id: 'chien-dich', label: 'Chiến dịch' }, { id: 'webinar', label: 'Webinar' }, { id: 'bo-cuc', label: 'Bố cục' }
];
const HISTORY_MAX = 50;
/** Gõ liên tục vào cùng một ô / kéo cùng một thanh trượt trong khoảng này → gộp thành một bước hoàn tác */
const MERGE_MS = 800;

export type LandingEditorProps = {
  blocks: PageBlock[];
  services: Service[];
  slug: string;
  onChange: (blocks: PageBlock[]) => void;
  /** 'landing' (mặc định): ẩn khối chỉ dành cho chiến dịch · 'campaign': hiện tất cả */
  scope?: 'landing' | 'campaign';
  /** Gửi kèm tin nhắn xem trước (chỉ trang chiến dịch) */
  extra?: Pick<PreviewRender, 'theme' | 'ctx' | 'sticky'>;
  /** Hiện ở cột phải khi chưa chọn khối (ví dụ bảng theme) */
  sidePanel?: ReactNode;
  sidePanelLabel?: string;
};

export function LandingEditor({ blocks, services, slug, onChange, scope = 'landing', extra, sidePanel, sidePanelLabel = 'Giao diện chung' }: LandingEditorProps) {
  const [selected, setSelected] = useState(sidePanel ? '' : blocks[0]?.id || '');
  const [focusField, setFocusField] = useState('');
  const [device, setDevice] = useState<Device>('desktop');
  const canvas = useRef<HTMLDivElement>(null);
  const [avail, setAvail] = useState(0);
  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setAvail(Math.floor(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const deviceWidth = DEVICES.find(d => d.id === device)!.width;
  const scale = avail > 0 ? Math.min(1, avail / deviceWidth) : 1;
  const [panel, setPanel] = useState<'noi-dung' | 'hien-thi'>('noi-dung');
  const [library, setLibrary] = useState(false);
  const library_ = BLOCKS.filter(b => scope === 'campaign' || b.scope !== 'campaign');
  const groups = GROUPS.filter(g => library_.some(b => (b.group || 'co-ban') === g.id));
  const [group, setGroup] = useState<Group>('co-ban');
  const frame = useRef<HTMLIFrameElement>(null);
  const propsRef = useRef<HTMLDivElement>(null);
  const current = blocks.find(b => b.id === selected);

  const render = useCallback(() => {
    const msg: PreviewRender = { type: 'danava-lp:render', blocks, services, slug, selected, ...extra };
    frame.current?.contentWindow?.postMessage(msg, location.origin);
  }, [blocks, services, slug, selected, extra]);
  useEffect(render, [render]);

  /* ---------- Hoàn tác / làm lại: lịch sử các mảng khối ---------- */
  const hist = useRef<{ past: PageBlock[][]; future: PageBlock[][]; key: string; at: number }>({ past: [], future: [], key: '', at: 0 });
  const [, setTick] = useState(0);
  const blocksRef = useRef(blocks);
  blocksRef.current = blocks;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  useEffect(() => { hist.current = { past: [], future: [], key: '', at: 0 }; setTick(t => t + 1); }, [slug]);
  /** Mọi thay đổi khối đi qua đây. mergeKey: cùng khoá trong MERGE_MS → gộp vào bước trước. */
  const commit = (next: PageBlock[], mergeKey = '') => {
    const h = hist.current;
    const now = Date.now();
    if (!(mergeKey && mergeKey === h.key && now - h.at < MERGE_MS)) {
      h.past.push(blocks);
      if (h.past.length > HISTORY_MAX) h.past.shift();
    }
    h.future = [];
    h.key = mergeKey;
    h.at = now;
    onChange(next);
    setTick(t => t + 1);
  };
  const undo = useCallback(() => {
    const h = hist.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(blocksRef.current);
    h.key = '';
    onChangeRef.current(prev);
    setTick(t => t + 1);
  }, []);
  const redo = useCallback(() => {
    const h = hist.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(blocksRef.current);
    h.key = '';
    onChangeRef.current(next);
    setTick(t => t + 1);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k !== 'z' && k !== 'y') return;
      // Đang gõ trong ô chữ: để trình duyệt tự hoàn tác chữ trong ô
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || (t.tagName === 'INPUT' && !['checkbox', 'radio', 'range', 'color'].includes((t as HTMLInputElement).type)) || t.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      if (k === 'y' || e.shiftKey) redo(); else undo();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [undo, redo]);

  /** Tin nhắn kéo thả / thanh công cụ từ khung xem trước → dùng bản mới nhất của các hàm thao tác khối (tránh closure cũ). */
  const previewOps = useRef<(data: unknown) => void>(() => {});
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.source !== frame.current?.contentWindow) return;
      if (e.data?.type === 'danava-lp:ready') render();
      if (e.data?.type === 'danava-lp:select') { setSelected(String(e.data.id)); setFocusField(String(e.data.field || '')); setPanel('noi-dung'); }
      if (e.data?.type === 'danava-lp:undo') undo();
      if (e.data?.type === 'danava-lp:redo') redo();
      if (e.data?.type === 'danava-lp:reorder' || e.data?.type === 'danava-lp:action') previewOps.current(e.data);
    };
    addEventListener('message', onMessage);
    return () => removeEventListener('message', onMessage);
  }, [render, undo, redo]);

  // Bấm vào chữ/ảnh trong bản xem trước → đưa con trỏ tới đúng ô
  useEffect(() => {
    if (!focusField) return;
    const el = propsRef.current?.querySelector<HTMLElement>(`[data-key="${focusField}"]`);
    if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); (el.querySelector('input,textarea,select,button') as HTMLElement | null)?.focus({ preventScroll: true }); }
  }, [focusField, selected]);

  const update = (id: string, patch: Partial<PageBlock>, mergeKey = '') => commit(blocks.map(b => (b.id === id ? { ...b, ...patch } : b)), mergeKey);
  const setData = (key: string, value: unknown) => current && update(current.id, { data: { ...current.data, [key]: value } }, `d:${current.id}:${key}`);
  const setStyle = (patch: Partial<BlockStyle>) => {
    if (!current) return;
    const style = { ...(current.style || {}), ...patch } as Record<string, unknown>;
    for (const k of Object.keys(style)) if (style[k] === undefined || style[k] === '') delete style[k];
    update(current.id, { style: Object.keys(style).length ? (style as BlockStyle) : undefined }, `s:${current.id}:${Object.keys(patch).join(',')}`);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length || from === to) return;
    const next = [...blocks];
    const [b] = next.splice(from, 1);
    next.splice(to, 0, b);
    commit(next);
  };
  const add = (type: BlockType) => {
    const b = newBlock(type);
    const at = blocks.findIndex(x => x.id === selected);
    const next = [...blocks];
    next.splice(at < 0 ? next.length : at + 1, 0, b);
    commit(next);
    setSelected(b.id);
    setLibrary(false);
    setTimeout(() => frame.current?.contentWindow?.postMessage({ type: 'danava-lp:scroll', id: b.id }, location.origin), 150);
  };
  const duplicate = (b: PageBlock) => {
    const copy = cloneBlock(b);
    const at = blocks.findIndex(x => x.id === b.id);
    const next = [...blocks];
    next.splice(at + 1, 0, copy);
    commit(next);
    setSelected(copy.id);
  };
  const remove = async (b: PageBlock) => {
    if (!(await ask(`Xóa khối “${blockDef(b.type)?.label}”?`, { confirmLabel: 'Xóa khối' }))) return;
    const at = blocks.findIndex(x => x.id === b.id);
    const next = blocks.filter(x => x.id !== b.id);
    commit(next);
    setSelected(next[Math.min(at, next.length - 1)]?.id || '');
  };
  const pick = (id: string) => {
    setSelected(id);
    setFocusField('');
    frame.current?.contentWindow?.postMessage({ type: 'danava-lp:scroll', id }, location.origin);
  };
  previewOps.current = data => {
    const ids = blocks.map(b => b.id);
    const r = parseReorder(data, ids);
    if (r) {
      const id = ids[r.from];
      move(r.from, r.to);
      setSelected(id);
      setFocusField('');
      // chờ khung xem trước vẽ lại thứ tự mới rồi mới cuộn tới khối vừa kéo
      setTimeout(() => frame.current?.contentWindow?.postMessage({ type: 'danava-lp:scroll', id }, location.origin), 120);
      return;
    }
    const a = parseAction(data, ids);
    if (!a) return;
    const i = ids.indexOf(a.id);
    const b = blocks[i];
    switch (a.action) {
      case 'up': move(i, i - 1); setSelected(b.id); break;
      case 'down': move(i, i + 1); setSelected(b.id); break;
      case 'duplicate': duplicate(b); break;
      case 'toggle-hidden': update(b.id, { hidden: b.hidden ? undefined : true }); break;
      case 'remove': void remove(b); break;
      case 'select': setSelected(b.id); setFocusField(''); setPanel('noi-dung'); break;
    }
  };

  return (
    <div className="lpe">
      {/* ---------- Cây khối ---------- */}
      <aside className="lpe-tree" aria-label="Các khối của trang">
        <div className="lpe-tree__head">
          <b>Khối ({blocks.length})</b>
          <button type="button" className="admin-secondary" onClick={() => setLibrary(v => !v)} aria-expanded={library}><Plus size={14} /> Thêm khối</button>
        </div>
        <div className="lpe-history">
          <button type="button" onClick={undo} disabled={!hist.current.past.length} title="Hoàn tác (Ctrl+Z)"><Undo2 size={14} /> Hoàn tác</button>
          <button type="button" onClick={redo} disabled={!hist.current.future.length} title="Làm lại (Ctrl+Shift+Z)"><Redo2 size={14} /> Làm lại</button>
          {sidePanel && <button type="button" className={!current ? 'is-on' : ''} onClick={() => setSelected('')} title={sidePanelLabel}><Palette size={14} /> {sidePanelLabel}</button>}
        </div>
        {library && (
          <div className="lpe-library" aria-label="Thư viện khối">
            {groups.length > 1 && (
              <div className="lpe-library__tabs" role="tablist" aria-label="Nhóm khối">
                {groups.map(g => (
                  <button key={g.id} type="button" role="tab" aria-selected={group === g.id} className={group === g.id ? 'is-on' : ''} onClick={() => setGroup(g.id)}>{g.label}</button>
                ))}
              </div>
            )}
            <div role="menu" className="lpe-library__list">
              {library_.filter(b => groups.length <= 1 || (b.group || 'co-ban') === (groups.some(g => g.id === group) ? group : groups[0].id)).map(b => (
                <button key={b.type} type="button" role="menuitem" onClick={() => add(b.type)}><b>{b.label}{b.scope === 'campaign' && <em className="lpe-badge">Chiến dịch</em>}</b><small>{b.desc}</small></button>
              ))}
            </div>
          </div>
        )}
        <SortableList className="lpe-list" items={blocks} getId={b => b.id} getLabel={b => blockDef(b.type)?.label || b.type} onReorder={next => commit(next)}
          render={(b, handle) => {
            const i = blocks.findIndex(x => x.id === b.id);
            return (
              <div className={`lpe-node${b.id === selected ? ' is-on' : ''}${b.hidden ? ' is-hidden' : ''}`}>
                {handle}
                <button type="button" className="lpe-pick" onClick={() => pick(b.id)} aria-current={b.id === selected}>
                  <b>{blockDef(b.type)?.label || b.type}</b>
                  <small>{b.hidden ? 'Đang ẩn · ' : ''}{summary(b) || ' '}</small>
                </button>
                <span className="lpe-tools">
                  <button type="button" aria-label="Đưa lên" disabled={i === 0} onClick={() => move(i, i - 1)}><ArrowUp size={13} /></button>
                  <button type="button" aria-label="Đưa xuống" disabled={i === blocks.length - 1} onClick={() => move(i, i + 1)}><ArrowDown size={13} /></button>
                  <button type="button" aria-label={b.hidden ? 'Hiện khối' : 'Ẩn khối'} onClick={() => update(b.id, { hidden: b.hidden ? undefined : true })}>{b.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
                  <button type="button" aria-label="Nhân bản" onClick={() => duplicate(b)}><Copy size={13} /></button>
                  <button type="button" aria-label="Xóa khối" onClick={() => remove(b)}><Trash2 size={13} /></button>
                </span>
              </div>
            );
          }} />
        {!blocks.length && <p className="field-note">Chưa có khối nào. Bấm “Thêm khối”.</p>}
      </aside>

      {/* ---------- Xem trước ---------- */}
      <div className="lpe-stage">
        <div className="lpe-devices" role="radiogroup" aria-label="Xem trước theo thiết bị">
          {DEVICES.map(d => (
            <button key={d.id} type="button" role="radio" aria-checked={device === d.id} className={device === d.id ? 'is-on' : ''} onClick={() => setDevice(d.id)} title={d.label}>
              <d.Icon size={15} /> <span>{d.label}</span>
            </button>
          ))}
          <small className="field-note">Bấm vào khối hoặc chữ trong bản xem trước để chỉnh · kéo ⋮⋮ trên khối để đổi chỗ.</small>
        </div>
        <div className="lpe-canvas" ref={canvas}>
          <div className="lpe-frame" style={{ width: Math.round(deviceWidth * scale) }}>
            <iframe ref={frame} title="Xem trước landing page" src="/xem-truoc-landing/" onLoad={render}
              style={{ width: deviceWidth, height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }} />
          </div>
          {scale < 1 && <small className="lpe-scale">{deviceWidth}px · thu nhỏ {Math.round(scale * 100)}%</small>}
        </div>
      </div>

      {/* ---------- Thuộc tính ---------- */}
      <aside className="lpe-props" aria-label="Thuộc tính khối" ref={propsRef}>
        {!current ? (sidePanel || <p className="field-note">Chọn một khối để chỉnh.</p>) : (
          <>
            <div className="lpe-props__head">
              <b>{blockDef(current.type)?.label}</b>
              <button type="button" className="adm-icon-btn" aria-label={sidePanel ? `Bỏ chọn, mở ${sidePanelLabel}` : 'Bỏ chọn'} onClick={() => setSelected('')}><X size={15} /></button>
            </div>
            <div className="adm-tabs" role="tablist" aria-label="Thuộc tính">
              <button type="button" role="tab" aria-selected={panel === 'noi-dung'} className={panel === 'noi-dung' ? 'is-on' : ''} onClick={() => setPanel('noi-dung')}>Nội dung</button>
              <button type="button" role="tab" aria-selected={panel === 'hien-thi'} className={panel === 'hien-thi' ? 'is-on' : ''} onClick={() => setPanel('hien-thi')}>Hiển thị</button>
            </div>
            {panel === 'noi-dung'
              ? <div className="lpe-fields">{blockDef(current.type)!.fields.map(f => <FieldInput key={f.key} field={f} value={current.data[f.key]} services={services} onChange={v => setData(f.key, v)} />)}</div>
              : <StylePanel style={current.style || {}} onChange={setStyle} onReset={() => update(current.id, { style: undefined })} />}
          </>
        )}
      </aside>
    </div>
  );
}

/* ---------------------------------------------------------------- Trường nội dung */
/** Giá trị rỗng hợp lệ cho một trường (mục mới trong danh sách) */
function blankValue(f: Field): unknown {
  switch (f.kind) {
    case 'boolean': return false;
    case 'list': return [];
    case 'select': return f.options?.[0]?.value ?? '';
    default: return '';
  }
}

function FieldInput({ field: f, value, services, onChange }: { field: Field; value: unknown; services: Service[]; onChange: (v: unknown) => void }) {
  const str = typeof value === 'string' ? value : '';
  switch (f.kind) {
    case 'text':
      return <label data-key={f.key}>{f.label}<input value={str} maxLength={f.max} onChange={e => onChange(e.target.value)} />{f.hint && <small className="field-note">{f.hint}</small>}</label>;
    case 'textarea':
      return <label data-key={f.key}>{f.label}<textarea rows={4} value={str} maxLength={f.max} onChange={e => onChange(e.target.value)} />{f.hint && <small className="field-note">{f.hint}</small>}</label>;
    case 'image':
      return <div data-key={f.key}><MediaPicker label={f.label} value={str} onChange={onChange} /></div>;
    case 'link':
      return (
        <label data-key={f.key}>{f.label}
          <input value={str} maxLength={300} placeholder="/lien-he/ · #dang-ky · https://…" onChange={e => onChange(e.target.value.trim())} aria-invalid={!okLink(str) || undefined} />
          <small className={`field-note${okLink(str) ? '' : ' is-error'}`}>{okLink(str) ? f.hint : 'Đường dẫn không hợp lệ: dùng /trang-trong-website/, #dang-ky hoặc https://…'}</small>
        </label>
      );
    case 'select':
      return (
        <label data-key={f.key}>{f.label}
          <select value={str} onChange={e => onChange(e.target.value)}>
            {!f.options?.some(o => o.value === str) && <option value={str} disabled>(chọn)</option>}
            {(f.options || []).map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {f.hint && <small className="field-note">{f.hint}</small>}
        </label>
      );
    case 'video': {
      const ok = okVideo(str);
      return (
        <label data-key={f.key}>{f.label}
          <input value={str} maxLength={300} placeholder="https://youtu.be/… · https://vimeo.com/… · /assets/…/video.mp4" onChange={e => onChange(e.target.value.trim())} aria-invalid={!ok || undefined} />
          <small className={`field-note${ok ? '' : ' is-error'}`}>{ok ? (f.hint || 'Dán liên kết YouTube, Vimeo hoặc file MP4 trong thư viện. Không dán mã nhúng.') : 'Liên kết video không hợp lệ: dùng YouTube, Vimeo (https) hoặc file .mp4 trong thư viện (/assets/…).'}</small>
        </label>
      );
    }
    case 'product':
      return (
        <label data-key={f.key}>{f.label}
          <select value={str} onChange={e => onChange(e.target.value)}>
            <option value="">(chọn sản phẩm)</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.title}{s.published === false ? ' (đang ẩn)' : ''}</option>)}
          </select>
          <small className="field-note">Dữ liệu lấy từ hồ sơ sản phẩm đã xuất bản; sửa ở hồ sơ là cập nhật mọi nơi.</small>
        </label>
      );
    case 'boolean':
      return <label data-key={f.key} className="toggle-label"><input type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} />{f.label}</label>;
    case 'list': {
      const items = Array.isArray(value) ? (value as Record<string, unknown>[]) : [];
      const set = (i: number, k: string, v: unknown) => onChange(items.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
      const blank = Object.fromEntries((f.fields || []).map(sf => [sf.key, blankValue(sf)]));
      return (
        <fieldset className="adm-fieldset" data-key={f.key}>
          <legend>{f.label} ({items.length}/{f.maxItems})</legend>
          {items.map((it, i) => (
            <div key={i} className="lpe-item">
              {(f.fields || []).map(sf => <FieldInput key={sf.key} field={sf} value={it[sf.key]} services={services} onChange={v => set(i, sf.key, v)} />)}
              <div className="row-actions">
                <button type="button" disabled={i === 0} aria-label="Đưa lên" onClick={() => { const n = [...items]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; onChange(n); }}>↑</button>
                <button type="button" className="danger" onClick={() => onChange(items.filter((_, j) => j !== i))}>Xóa</button>
              </div>
            </div>
          ))}
          <button type="button" className="admin-secondary" disabled={items.length >= (f.maxItems || 20)} onClick={() => onChange([...items, blank])}>+ Thêm</button>
        </fieldset>
      );
    }
  }
}

/* ---------------------------------------------------------------- Hiển thị */
function Range({ label, value, min, max, step, unit, onChange }: { label: string; value: number | undefined; min: number; max: number; step: number; unit: string; onChange: (v: number | undefined) => void }) {
  return (
    <label className="lpe-range">
      <span>{label}<b>{value === undefined ? 'Mặc định' : `${value}${unit}`}</b></span>
      <input type="range" min={min} max={max} step={step} value={value ?? min} onChange={e => onChange(Number(e.target.value))} />
      {value !== undefined && <button type="button" className="text-link" onClick={() => onChange(undefined)}>Về mặc định</button>}
    </label>
  );
}

const ANCHOR = /^[a-z0-9][a-z0-9-]{0,39}$/;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <div className="lpe-group lpe-section"><span className="lpe-group__title">{title}</span>{children}</div>;
}

/** Mã neo: chỉ lưu khi đúng mẫu, ô vẫn cho gõ tự do */
function AnchorInput({ value, onChange }: { value: string | undefined; onChange: (v: string | undefined) => void }) {
  const [text, setText] = useState(value || '');
  useEffect(() => setText(value || ''), [value]);
  const ok = text === '' || ANCHOR.test(text);
  return (
    <label>Mã neo
      <input value={text} maxLength={41} placeholder="dang-ky" aria-invalid={!ok || undefined}
        onChange={e => {
          const v = e.target.value.replace(/^#/, '').toLowerCase().replace(/\s+/g, '-');
          setText(v);
          if (v === '') onChange(undefined);
          else if (ANCHOR.test(v)) onChange(v);
        }} />
      <small className={`field-note${ok ? '' : ' is-error'}`}>
        {!ok ? 'Chỉ dùng chữ thường không dấu, số và gạch nối (tối đa 40 ký tự).' : text ? `Nút / menu trỏ tới “#${text}” sẽ cuộn tới khối này.` : 'Ví dụ: #ten-neo — đặt cho nút “Đăng ký” trỏ tới #dang-ky.'}
      </small>
    </label>
  );
}

function StylePanel({ style, onChange, onReset }: { style: BlockStyle; onChange: (p: Partial<BlockStyle>) => void; onReset: () => void }) {
  const choose = <K extends 'align' | 'color' | 'bg' | 'width' | 'anim'>(key: K, label: string) => (
    <label>{label}
      <select value={(style[key] as string) || ''} onChange={e => onChange({ [key]: e.target.value || undefined } as Partial<BlockStyle>)}>
        <option value="">Mặc định</option>
        {STYLE_OPTIONS[key].map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
  type RangeKey = keyof typeof STYLE_LIMITS;
  const range = (key: RangeKey, label: string, unit: string) => (
    <Range label={label} value={style[key]} min={STYLE_LIMITS[key][0]} max={STYLE_LIMITS[key][1]} step={STYLE_STEP[key]} unit={unit} onChange={v => onChange({ [key]: v } as Partial<BlockStyle>)} />
  );
  const toggle = (key: 'hideDesktop' | 'hideTablet' | 'hideMobile', label: string) => (
    <label className="toggle-label"><input type="checkbox" checked={style[key] === true} onChange={e => onChange({ [key]: e.target.checked || undefined })} />{label}</label>
  );
  const hasAnim = !!style.anim && style.anim !== 'none';
  const allHidden = style.hideDesktop && style.hideTablet && style.hideMobile;
  return (
    <div className="lpe-fields">
      <Section title="Chữ & bố cục">
        {choose('align', 'Căn lề')}
        {range('size', 'Cỡ chữ', '%')}
        {choose('color', 'Màu chữ')}
        {choose('width', 'Chiều rộng nội dung')}
        {range('minHeight', 'Chiều cao tối thiểu', 'px')}
        {range('padTop', 'Khoảng cách phía trên', 'px')}
        {range('padBottom', 'Khoảng cách phía dưới', 'px')}
      </Section>
      <Section title="Nền">
        {choose('bg', 'Nền khối')}
        {style.bg === 'image' && (
          <>
            <MediaPicker label="Ảnh nền" value={style.bgImage || ''} onChange={url => onChange({ bgImage: url || undefined })} />
            {range('overlay', 'Lớp phủ tối', '%')}
            {!style.bgImage && <small className="field-note is-error">Chưa chọn ảnh nền: khối sẽ hiện nền trơn.</small>}
          </>
        )}
        <small className="field-note">Các nền “Theme” đổi màu theo theme của chiến dịch (ở trang /lp/ dùng màu DANAVA).</small>
      </Section>
      <Section title="Hiệu ứng">
        {choose('anim', 'Hiệu ứng khi cuộn tới')}
        {hasAnim && range('animDur', 'Thời gian', 'ms')}
        {hasAnim && range('animDelay', 'Độ trễ', 'ms')}
        <small className="field-note">Tự tắt khi người xem bật chế độ giảm chuyển động.</small>
      </Section>
      <Section title="Thiết bị">
        {toggle('hideDesktop', 'Ẩn trên máy tính')}
        {toggle('hideTablet', 'Ẩn trên máy tính bảng')}
        {toggle('hideMobile', 'Ẩn trên điện thoại')}
        {allHidden && <small className="field-note is-error">Khối đang ẩn trên mọi thiết bị.</small>}
      </Section>
      <Section title="Điện thoại">
        {range('mSize', 'Cỡ chữ trên điện thoại', '%')}
        {range('mPadTop', 'Khoảng cách trên (điện thoại)', 'px')}
        {range('mPadBottom', 'Khoảng cách dưới (điện thoại)', 'px')}
      </Section>
      <Section title="Neo liên kết">
        <AnchorInput value={style.anchor} onChange={anchor => onChange({ anchor })} />
      </Section>
      <p className="field-note">Giá trị bám lưới và có giới hạn để trang luôn hiển thị tốt trên điện thoại. Xem lại ở chế độ Điện thoại sau khi chỉnh.</p>
      <button type="button" className="admin-secondary" onClick={onReset}><RotateCcw size={14} /> Đặt lại hiển thị của khối</button>
    </div>
  );
}
