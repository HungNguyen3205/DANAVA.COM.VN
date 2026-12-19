'use client';
/**
 * Bộ lọc dạng menu xổ cho trang quản trị (thay <select> của trình duyệt).
 *  - FilterSelect: chọn một mục; có số lượng, chấm màu, dấu chọn; dùng bàn phím và gõ chữ để nhảy tới mục.
 *  - FilterDate: khoảng ngày có sẵn (hôm nay, tuần này…) hoặc tự chọn từ ngày – đến ngày.
 * Menu hiện trong portal (ngoài .ax-scope) nên kiểu dáng gắn với .ax-menu / .fm-* trong app/admin/admin-ui.css.
 */
import { CalendarDays, Check, ChevronDown } from 'lucide-react';
import { DropdownMenu, Popover } from 'radix-ui';
import { useState, type ReactNode } from 'react';

export type FilterOption<T extends string> = { value: T; label: string; count?: number; tone?: 'green' | 'amber' | 'red' | 'gray' | 'blue' };

function Face({ icon, label, text }: { icon?: ReactNode; label: string; text: string }) {
  return <>{icon}<span className="fm-btn__text"><small>{label}</small><b>{text}</b></span><ChevronDown size={16} className="fm-btn__caret" aria-hidden="true" /></>;
}

export function FilterSelect<T extends string>({ label, icon, value, options, onChange, defaultValue = '' as T, align = 'start' }: {
  label: string; icon?: ReactNode; value: T; options: FilterOption<T>[]; onChange: (v: T) => void;
  /** Giá trị "không lọc": chọn giá trị khác thì nút sáng màu */
  defaultValue?: T; align?: 'start' | 'end';
}) {
  const current = options.find(o => o.value === value);
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger className={`fm-btn${value !== defaultValue ? ' is-on' : ''}`}><Face icon={icon} label={label} text={current?.label || value} /></DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="ax-menu fm-menu" align={align} sideOffset={6} collisionPadding={12}>
          <DropdownMenu.RadioGroup value={value} onValueChange={v => onChange(v as T)} aria-label={label}>
            {options.map(o => (
              <DropdownMenu.RadioItem key={o.value} value={o.value} textValue={o.label} className="fm-item">
                {o.tone && <i className={`is-${o.tone}`} aria-hidden="true" />}
                <span>{o.label}</span>
                {o.count !== undefined && <em>{o.count.toLocaleString('vi-VN')}</em>}
                <DropdownMenu.ItemIndicator className="fm-item__check"><Check size={16} aria-hidden="true" /></DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

const vnDate = (d: string) => d.split('-').reverse().join('/');

export function FilterDate<T extends string>({ label, presets, value, from, to, onPreset, onRange }: {
  label: string; presets: [T, string][]; value: T | '' | 'custom'; from: string; to: string;
  onPreset: (v: T | '') => void; onRange: (from: string, to: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const text = value === 'custom'
    ? (from && to ? `${vnDate(from)} – ${vnDate(to)}` : from ? `Từ ${vnDate(from)}` : to ? `Đến ${vnDate(to)}` : 'Mọi lúc')
    : presets.find(([k]) => k === value)?.[1] || 'Mọi lúc';
  const pick = (v: T | '') => { onPreset(v); setOpen(false); };
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger className={`fm-btn${value ? ' is-on' : ''}`}><Face icon={<CalendarDays size={17} aria-hidden="true" />} label={label} text={text} /></Popover.Trigger>
      <Popover.Portal>
        <Popover.Content className="ax-menu fm-menu fm-date" align="end" sideOffset={6} collisionPadding={12} aria-label={label}>
          <div className="fm-date__grid">
            <button type="button" className={value === '' ? 'is-on' : ''} aria-pressed={value === ''} onClick={() => pick('')}>Mọi lúc</button>
            {presets.map(([k, name]) => <button key={k} type="button" className={value === k ? 'is-on' : ''} aria-pressed={value === k} onClick={() => pick(k)}>{name}</button>)}
          </div>
          <div className="fm-date__range">
            <label>Từ ngày<input type="date" value={from} max={to || undefined} onChange={e => onRange(e.target.value, to)} /></label>
            <label>Đến ngày<input type="date" value={to} min={from || undefined} onChange={e => onRange(from, e.target.value)} /></label>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
