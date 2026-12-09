'use client';
/**
 * Bảng thuộc tính bên phải của trình chỉnh sửa. Ô nhập sinh tự động từ mô tả khối (lib/builder/schema.ts),
 * nên mọi khối có cùng cách sửa: chữ, ảnh, liên kết, danh sách mục, bật/tắt. Giới hạn độ dài lấy từ mô tả.
 */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2, Image as ImageIcon, X, AlertTriangle, Copy, EyeOff, Eye, ArrowUp, ArrowDown } from 'lucide-react';
import { BLOCKS, THEME_FONTS, THEME_RADII, SWATCHES, contrast, isHex, safeHref, slugify, youtubeId, type Block, type Field, type Page, type Props, type SiteDoc, type BlockStyle } from '@/lib/builder/schema';

export type Patch = (fn: (d: SiteDoc) => void, key?: string) => void;
type PickImage = (current: string, done: (url: string, alt: string) => void) => void;

const BG = [{ v: 'light', l: 'Nền trắng' }, { v: 'soft', l: 'Nền nhạt' }, { v: 'brand', l: 'Màu thương hiệu' }, { v: 'dark', l: 'Nền tối' }] as const;
const SPACE = [{ v: 's', l: 'Gọn' }, { v: 'm', l: 'Vừa' }, { v: 'l', l: 'Thoáng' }] as const;

function setIn(obj: Props, path: (string | number)[], value: unknown) {
  let cur: Record<string | number, unknown> = obj;
  for (let i = 0; i < path.length - 1; i++) cur = cur[path[i]] as Record<string | number, unknown>;
  cur[path[path.length - 1]] = value;
}

/** Gợi ý đích liên kết: các trang và mã neo hiện có */
export function linkTargets(doc: SiteDoc) {
  const out: { value: string; label: string }[] = [];
  for (const p of doc.pages) out.push({ value: p.path ? `/${p.path}/` : '/', label: `Trang: ${p.title}` });
  for (const p of doc.pages) for (const b of p.blocks) if (b.style.anchor) out.push({ value: `#${b.style.anchor}`, label: `Mục: ${BLOCKS[b.type].label}${doc.pages.length > 1 ? ` (${p.title})` : ''}` });
  if (doc.contact.phone) out.push({ value: `tel:${doc.contact.phone.replace(/[^0-9+]/g, '')}`, label: 'Gọi điện' });
  if (doc.contact.zalo) out.push({ value: `https://zalo.me/${doc.contact.zalo}`, label: 'Nhắn Zalo' });
  return out;
}

function Counter({ value, max }: { value: string; max?: number }) {
  if (!max || value.length < max * 0.8) return null;
  return <small className={`bd-count ${value.length >= max ? 'is-max' : ''}`}>{value.length}/{max}</small>;
}

function FieldInput({ f, value, onChange, idBase, targets, pickImage, readOnly }: { f: Field; value: unknown; onChange: (v: unknown) => void; idBase: string; targets: { value: string; label: string }[]; pickImage: PickImage; readOnly: boolean }) {
  const id = `${idBase}${f.key}`;
  const listId = useId();
  const str = typeof value === 'string' ? value : '';
  switch (f.type) {
    case 'text':
      return <label className="bd-field" htmlFor={id}><span>{f.label}</span><input id={id} value={str} maxLength={f.max} onChange={e => onChange(e.target.value)} readOnly={readOnly} /><Counter value={str} max={f.max} />{f.help && <small>{f.help}</small>}</label>;
    case 'textarea':
      return <label className="bd-field" htmlFor={id}><span>{f.label}</span><textarea id={id} value={str} maxLength={f.max} rows={Math.min(10, Math.max(3, Math.ceil(str.length / 42)))} onChange={e => onChange(e.target.value)} readOnly={readOnly} /><Counter value={str} max={f.max} />{f.help && <small>{f.help}</small>}</label>;
    case 'link': {
      const bad = str && !safeHref(str);
      return (
        <label className="bd-field" htmlFor={id}><span>{f.label}</span>
          <input id={id} value={str} maxLength={300} list={listId} onChange={e => onChange(e.target.value)} placeholder="/lien-he/ hoặc #dang-ky hoặc https://…" aria-invalid={!!bad} readOnly={readOnly} />
          <datalist id={listId}>{targets.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</datalist>
          {bad ? <small className="bd-err">Liên kết chưa hợp lệ, sẽ bị bỏ khi lưu.</small> : <small>Gõ hoặc chọn trang / mục có sẵn.</small>}
        </label>
      );
    }
    case 'video': {
      const ok = !str || !!youtubeId(str);
      return <label className="bd-field" htmlFor={id}><span>{f.label}</span><input id={id} value={str} onChange={e => onChange(e.target.value)} placeholder="https://www.youtube.com/watch?v=…" aria-invalid={!ok} readOnly={readOnly} />{ok ? <small>{f.help}</small> : <small className="bd-err">Chỉ hỗ trợ link YouTube.</small>}</label>;
    }
    case 'toggle':
      return <label className="bd-switch" htmlFor={id}><input id={id} type="checkbox" checked={value === true} onChange={e => onChange(e.target.checked)} disabled={readOnly} /><span aria-hidden="true" />{f.label}</label>;
    case 'select':
      return <label className="bd-field" htmlFor={id}><span>{f.label}</span><select id={id} value={str} onChange={e => onChange(e.target.value)} disabled={readOnly}>{f.options?.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
    case 'image':
      return (
        <div className="bd-field">
          <span>{f.label}</span>
          <div className="bd-imgfield">
            {str
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={str} alt="" />
              : <span className="bd-imgfield__empty"><ImageIcon aria-hidden="true" /></span>}
            <button id={id} type="button" data-kind="image" className="bd-btn bd-btn--sm" disabled={readOnly} onClick={() => pickImage(str, url => onChange(url))}>{str ? 'Đổi ảnh' : 'Chọn ảnh'}</button>
            {str && !readOnly && <button type="button" className="bd-icon-btn" onClick={() => onChange('')} aria-label={`Bỏ ${f.label.toLowerCase()}`}><X aria-hidden="true" /></button>}
          </div>
        </div>
      );
    case 'list':
      return null;
  }
}

function ListField({ f, value, onChange, idBase, targets, pickImage, open, setOpen, readOnly, onAltFromAsset }: {
  f: Field; value: unknown; onChange: (v: Props[]) => void; idBase: string; targets: { value: string; label: string }[]; pickImage: PickImage;
  open: number | null; setOpen: (i: number | null) => void; readOnly: boolean; onAltFromAsset: (i: number, alt: string) => void;
}) {
  const items = Array.isArray(value) ? (value as Props[]) : [];
  const fields = f.fields || [];
  const max = f.maxItems || 10;
  const blank = () => Object.fromEntries(fields.map(x => [x.key, x.type === 'toggle' ? false : '']));
  const move = (i: number, d: number) => { const a = [...items]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); onChange(a); setOpen(i + d); };
  return (
    <fieldset className="bd-list">
      <legend>{f.label} <small>{items.length}/{max}</small></legend>
      {items.map((item, i) => {
        const label = String(item[f.itemLabel || ''] || '').trim() || `Mục ${i + 1}`;
        const isOpen = open === i;
        return (
          <div key={i} className={`bd-list__item ${isOpen ? 'is-open' : ''}`}>
            <div className="bd-list__head">
              <button type="button" className="bd-list__toggle" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)}>
                <ChevronDown aria-hidden="true" /> <span>{label}</span>
              </button>
              {!readOnly && <>
                <button type="button" className="bd-icon-btn" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Chuyển ${label} lên`}><ArrowUp aria-hidden="true" /></button>
                <button type="button" className="bd-icon-btn" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Chuyển ${label} xuống`}><ArrowDown aria-hidden="true" /></button>
                <button type="button" className="bd-icon-btn" onClick={() => { onChange(items.filter((_, j) => j !== i)); setOpen(null); }} aria-label={`Xóa ${label}`}><Trash2 aria-hidden="true" /></button>
              </>}
            </div>
            {isOpen && (
              <div className="bd-list__body">
                {fields.map(sf => (
                  <FieldInput key={sf.key} f={sf} value={item[sf.key]} idBase={`${idBase}${f.key}.${i}.`} targets={targets} readOnly={readOnly}
                    pickImage={(cur, done) => pickImage(cur, (url, alt) => { done(url, alt); if (alt) onAltFromAsset(i, alt); })}
                    onChange={v => { const a = items.map((x, j) => (j === i ? { ...x, [sf.key]: v } : x)); onChange(a); }} />
                ))}
              </div>
            )}
          </div>
        );
      })}
      {!readOnly && items.length < max && <button type="button" className="bd-btn bd-btn--sm bd-btn--ghost" onClick={() => { onChange([...items, blank()]); setOpen(items.length); }}><Plus aria-hidden="true" /> Thêm {f.label.toLowerCase()}</button>}
    </fieldset>
  );
}

function Section({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  return <details className="bd-sec" open={defaultOpen}><summary>{title}</summary><div className="bd-sec__body">{children}</div></details>;
}

/** Thuộc tính khối đang chọn */
export function BlockInspector({ doc, page, block, patch, pickImage, focus, readOnly, onDuplicate, onToggleHidden, onDelete, onMove, index, count }: {
  doc: SiteDoc; page: Page; block: Block; patch: Patch; pickImage: PickImage; focus: { path: string; n: number } | null; readOnly: boolean;
  onDuplicate: () => void; onToggleHidden: () => void; onDelete: () => void; onMove: (d: number) => void; index: number; count: number;
}) {
  const def = BLOCKS[block.type];
  const [openItem, setOpenItem] = useState<Record<string, number | null>>({});
  const targets = linkTargets(doc);
  const idBase = `fld-${block.id}-`;
  const pi = doc.pages.indexOf(page), bi = page.blocks.indexOf(block);
  const set = (path: (string | number)[], v: unknown) => patch(d => { setIn(d.pages[pi].blocks[bi].props, path, v); }, `${block.id}:${path.join('.')}`);
  const setStyle = (k: keyof BlockStyle, v: string) => patch(d => { (d.pages[pi].blocks[bi].style as Record<string, string>)[k] = v; }, `${block.id}:style.${k}`);

  // Bấm vào chữ / ảnh trên trang → mở đúng mục danh sách và đưa con trỏ vào ô tương ứng
  useEffect(() => {
    if (!focus) return;
    const parts = focus.path.split('.');
    if (parts.length >= 3 && /^\d+$/.test(parts[1])) setOpenItem(o => ({ ...o, [parts[0]]: Number(parts[1]) }));
    const t = setTimeout(() => {
      const el = document.getElementById(idBase + focus.path) as HTMLElement | null;
      if (!el) return;
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      el.focus({ preventScroll: true });
      if (el.dataset.kind === 'image' && !readOnly) el.click();
    }, 60);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.n]);

  return (
    <div className="bd-insp">
      <div className="bd-insp__head">
        <div><small>Khối {index + 1}/{count}</small><h2>{def.label}</h2></div>
        {!readOnly && <div className="bd-insp__tools">
          <button className="bd-icon-btn" onClick={() => onMove(-1)} disabled={index === 0} aria-label="Chuyển khối lên" title="Chuyển lên (Alt + ↑)"><ChevronUp aria-hidden="true" /></button>
          <button className="bd-icon-btn" onClick={() => onMove(1)} disabled={index === count - 1} aria-label="Chuyển khối xuống" title="Chuyển xuống (Alt + ↓)"><ChevronDown aria-hidden="true" /></button>
          <button className="bd-icon-btn" onClick={onDuplicate} aria-label="Nhân bản khối" title="Nhân bản"><Copy aria-hidden="true" /></button>
          <button className="bd-icon-btn" onClick={onToggleHidden} aria-label={block.hidden ? 'Hiện khối' : 'Ẩn khối'} title={block.hidden ? 'Hiện khối' : 'Ẩn khối'}>{block.hidden ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}</button>
          <button className="bd-icon-btn bd-icon-btn--danger" onClick={onDelete} aria-label="Xóa khối" title="Xóa khối (Delete)"><Trash2 aria-hidden="true" /></button>
        </div>}
      </div>
      {block.hidden && <p className="bd-alert">Khối đang ẩn: không hiển thị ở bản xem trước và bản công khai.</p>}
      <Section title="Nội dung">
        {def.fields.map(f => f.type === 'list'
          ? <ListField key={f.key} f={f} value={block.props[f.key]} idBase={idBase} targets={targets} pickImage={pickImage} readOnly={readOnly}
            open={openItem[f.key] ?? null} setOpen={i => setOpenItem(o => ({ ...o, [f.key]: i }))}
            onChange={v => set([f.key], v)}
            onAltFromAsset={(i, alt) => {
              const altKey = f.fields?.find(x => x.key === 'imageAlt' || x.key === 'alt')?.key;
              const cur = (block.props[f.key] as Props[] | undefined)?.[i]?.[altKey || ''];
              if (altKey && !cur) set([f.key, i, altKey], alt);
            }} />
          : <FieldInput key={f.key} f={f} value={block.props[f.key]} idBase={idBase} targets={targets} readOnly={readOnly}
            pickImage={(cur, done) => pickImage(cur, (url, alt) => {
              done(url, alt);
              const altKey = f.key === 'image' ? 'imageAlt' : '';
              if (altKey && alt && !block.props[altKey]) set([altKey], alt);
            })}
            onChange={v => set([f.key], v)} />)}
      </Section>
      <Section title="Kiểu hiển thị">
        {def.variants.length > 1 && (
          <label className="bd-field"><span>Bố cục</span>
            <select value={block.variant} disabled={readOnly} onChange={e => patch(d => { d.pages[pi].blocks[bi].variant = e.target.value; }, `${block.id}:variant`)}>
              {def.variants.map(v => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </label>
        )}
        {block.type !== 'header' && block.type !== 'footer' && (
          <div className="bd-field"><span>Nền</span>
            <div className="bd-seg bd-seg--full" role="group" aria-label="Nền">{BG.map(o => <button key={o.v} disabled={readOnly} aria-pressed={block.style.bg === o.v} className={block.style.bg === o.v ? 'is-on' : ''} onClick={() => setStyle('bg', o.v)}>{o.l}</button>)}</div>
          </div>
        )}
        <div className="bd-field"><span>Căn chữ</span>
          <div className="bd-seg bd-seg--full" role="group" aria-label="Căn chữ">{([['left', 'Trái'], ['center', 'Giữa']] as const).map(([v, l]) => <button key={v} disabled={readOnly} aria-pressed={block.style.align === v} className={block.style.align === v ? 'is-on' : ''} onClick={() => setStyle('align', v)}>{l}</button>)}</div>
        </div>
        <div className="bd-field"><span>Khoảng cách trên dưới</span>
          <div className="bd-seg bd-seg--full" role="group" aria-label="Khoảng cách">{SPACE.map(o => <button key={o.v} disabled={readOnly} aria-pressed={block.style.space === o.v} className={block.style.space === o.v ? 'is-on' : ''} onClick={() => setStyle('space', o.v)}>{o.l}</button>)}</div>
        </div>
        <label className="bd-field"><span>Mã neo (để menu, nút cuộn tới)</span>
          <input value={block.style.anchor} maxLength={40} readOnly={readOnly} onChange={e => setStyle('anchor', slugify(e.target.value.replace(/^#/, ''), 40) + (e.target.value.endsWith('-') ? '-' : ''))} placeholder="vd: dang-ky" />
          <small>{block.style.anchor ? <>Liên kết tới khối này: <code>#{block.style.anchor}</code></> : 'Để trống nếu không cần.'}</small>
        </label>
      </Section>
      <p className="bd-insp__later">Gợi ý viết lại tiêu đề, mô tả bằng AI: <b>chưa kích hoạt</b> (giai đoạn sau).</p>
    </div>
  );
}

/** Thuộc tính trang: tên, đường dẫn, SEO */
export function PageInspector({ doc, page, patch, pickImage, readOnly, onDelete }: { doc: SiteDoc; page: Page; patch: Patch; pickImage: PickImage; readOnly: boolean; onDelete?: () => void }) {
  const pi = doc.pages.indexOf(page);
  const taken = doc.pages.some((p, i) => i !== pi && p.path === page.path);
  return (
    <div className="bd-insp">
      <div className="bd-insp__head"><div><small>Trang</small><h2>{page.title}</h2></div></div>
      <Section title="Thông tin trang">
        <label className="bd-field"><span>Tên trang</span><input value={page.title} maxLength={80} readOnly={readOnly} onChange={e => patch(d => { d.pages[pi].title = e.target.value; }, `page:${page.id}:title`)} /></label>
        {pi > 0 && (
          <label className="bd-field"><span>Đường dẫn</span>
            <div className="bd-prefix"><span>/</span><input value={page.path} maxLength={60} readOnly={readOnly} onChange={e => patch(d => { d.pages[pi].path = slugify(e.target.value, 60) + (e.target.value.endsWith('-') ? '-' : ''); }, `page:${page.id}:path`)} aria-invalid={taken || !page.path} /><span>/</span></div>
            {taken ? <small className="bd-err">Đường dẫn trùng với trang khác.</small> : !page.path ? <small className="bd-err">Cần nhập đường dẫn.</small> : <small>Chữ thường không dấu, số và dấu gạch ngang.</small>}
          </label>
        )}
        {pi === 0 && <p className="bd-muted">Trang chủ luôn ở địa chỉ gốc của website.</p>}
      </Section>
      <Section title="Chia sẻ & tìm kiếm (SEO)">
        <label className="bd-field"><span>Tiêu đề hiển thị trên Google</span><input value={page.seo.title} maxLength={70} readOnly={readOnly} placeholder={pi === 0 ? doc.theme.brand : `${page.title} | ${doc.theme.brand}`} onChange={e => patch(d => { d.pages[pi].seo.title = e.target.value; }, `page:${page.id}:seo.title`)} /><Counter value={page.seo.title} max={70} /></label>
        <label className="bd-field"><span>Mô tả ngắn</span><textarea rows={3} value={page.seo.description} maxLength={170} readOnly={readOnly} onChange={e => patch(d => { d.pages[pi].seo.description = e.target.value; }, `page:${page.id}:seo.desc`)} /><small>{page.seo.description.length}/170 ký tự · hiện dưới tiêu đề khi chia sẻ link.</small></label>
        <div className="bd-field"><span>Ảnh khi chia sẻ link</span>
          <div className="bd-imgfield">
            {page.seo.image
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={page.seo.image} alt="" />
              : <span className="bd-imgfield__empty"><ImageIcon aria-hidden="true" /></span>}
            <button type="button" className="bd-btn bd-btn--sm" disabled={readOnly} onClick={() => pickImage(page.seo.image, url => patch(d => { d.pages[pi].seo.image = url; }))}>{page.seo.image ? 'Đổi ảnh' : 'Chọn ảnh'}</button>
            {page.seo.image && !readOnly && <button type="button" className="bd-icon-btn" aria-label="Bỏ ảnh chia sẻ" onClick={() => patch(d => { d.pages[pi].seo.image = ''; })}><X aria-hidden="true" /></button>}
          </div>
        </div>
        <p className="bd-muted">Bản thử nghiệm luôn chặn Google lập chỉ mục (noindex). Khi chạy tên miền chính thức, trang mới được mở cho tìm kiếm.</p>
      </Section>
      {pi > 0 && onDelete && !readOnly && <button className="bd-btn bd-btn--danger-ghost" onClick={onDelete}><Trash2 aria-hidden="true" /> Xóa trang này</button>}
    </div>
  );
}

/** Bộ nhận diện dùng chung + thông tin liên hệ */
export function ThemeInspector({ doc, patch, pickImage, readOnly }: { doc: SiteDoc; patch: Patch; pickImage: PickImage; readOnly: boolean }) {
  const th = doc.theme, c = doc.contact;
  const low = isHex(th.primary) && contrast('#ffffff', th.primary) < 4.5;
  const color = (k: 'primary' | 'accent', label: string) => (
    <fieldset className="bd-field bd-colors">
      <legend>{label}</legend>
      <div className="bd-swatches">
        {SWATCHES.map(s => <button type="button" key={s} disabled={readOnly} className={th[k] === s ? 'is-on' : ''} style={{ background: s }} onClick={() => patch(d => { d.theme[k] = s; }, `theme:${k}`)} aria-label={`Màu ${s}`} aria-pressed={th[k] === s} />)}
        <label className="bd-swatches__custom" title="Màu khác"><input type="color" disabled={readOnly} value={isHex(th[k]) ? th[k] : '#2b4294'} onChange={e => patch(d => { d.theme[k] = e.target.value; }, `theme:${k}`)} aria-label={`${label}: màu khác`} /></label>
        <code>{th[k]}</code>
      </div>
    </fieldset>
  );
  return (
    <div className="bd-insp">
      <div className="bd-insp__head"><div><small>Áp dụng cho mọi trang</small><h2>Bộ nhận diện</h2></div></div>
      <Section title="Thương hiệu">
        <label className="bd-field"><span>Tên thương hiệu</span><input value={th.brand} maxLength={80} readOnly={readOnly} onChange={e => patch(d => { d.theme.brand = e.target.value; }, 'theme:brand')} /></label>
        <div className="bd-field"><span>Logo</span>
          <div className="bd-imgfield bd-imgfield--logo">
            {th.logo
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={th.logo} alt="" />
              : <span className="bd-imgfield__empty">Chưa có logo — hiện tên thương hiệu</span>}
            <button type="button" className="bd-btn bd-btn--sm" disabled={readOnly} onClick={() => pickImage(th.logo, (url, alt) => patch(d => { d.theme.logo = url; if (!d.theme.logoAlt) d.theme.logoAlt = alt || d.theme.brand; }))}>{th.logo ? 'Đổi logo' : 'Chọn logo'}</button>
            {th.logo && !readOnly && <button type="button" className="bd-icon-btn" aria-label="Bỏ logo" onClick={() => patch(d => { d.theme.logo = ''; })}><X aria-hidden="true" /></button>}
          </div>
        </div>
        {th.logo && <label className="bd-field"><span>Mô tả logo (alt)</span><input value={th.logoAlt} maxLength={160} readOnly={readOnly} onChange={e => patch(d => { d.theme.logoAlt = e.target.value; }, 'theme:logoAlt')} /></label>}
      </Section>
      <Section title="Màu, chữ và nút">
        {color('primary', 'Màu chủ đạo')}
        {low && <p className="bd-warn"><AlertTriangle aria-hidden="true" /> Chữ trắng trên màu này có độ tương phản {contrast('#ffffff', th.primary).toFixed(1)}:1 (nên ≥ 4.5:1). Hãy chọn màu đậm hơn.</p>}
        {color('accent', 'Màu nhấn (dòng chữ nhỏ, đường viền)')}
        <label className="bd-field"><span>Kiểu chữ</span><select value={th.font} disabled={readOnly} onChange={e => patch(d => { d.theme.font = e.target.value as typeof th.font; })}>{THEME_FONTS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}</select></label>
        <div className="bd-field"><span>Kiểu nút và thẻ</span>
          <div className="bd-seg bd-seg--full" role="group" aria-label="Kiểu bo góc">{THEME_RADII.map(r => <button key={r.value} disabled={readOnly} aria-pressed={th.radius === r.value} className={th.radius === r.value ? 'is-on' : ''} onClick={() => patch(d => { d.theme.radius = r.value; })}>{r.label}</button>)}</div>
        </div>
      </Section>
      <Section title="Liên hệ (chân trang, nút gọi)">
        <label className="bd-field"><span>Số điện thoại</span><input value={c.phone} maxLength={30} inputMode="tel" readOnly={readOnly} onChange={e => patch(d => { d.contact.phone = e.target.value; }, 'contact:phone')} /></label>
        <label className="bd-field"><span>Zalo</span><input value={c.zalo} maxLength={20} inputMode="tel" readOnly={readOnly} onChange={e => patch(d => { d.contact.zalo = e.target.value.replace(/[^0-9+]/g, ''); }, 'contact:zalo')} /></label>
        <label className="bd-field"><span>Email</span><input value={c.email} maxLength={200} type="email" readOnly={readOnly} onChange={e => patch(d => { d.contact.email = e.target.value; }, 'contact:email')} /><small>Email không hợp lệ sẽ bị bỏ khi lưu.</small></label>
        <label className="bd-field"><span>Địa chỉ</span><textarea rows={2} value={c.address} maxLength={300} readOnly={readOnly} onChange={e => patch(d => { d.contact.address = e.target.value; }, 'contact:address')} /></label>
      </Section>
    </div>
  );
}
