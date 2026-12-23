'use client';
/**
 * Trình thiết kế trang chiến dịch: trình chỉnh sửa khối (LandingEditor, scope 'campaign') + bảng theme + xem trước thật.
 * Theme chỉ đổi biến CSS trong phạm vi trang chiến dịch (.cp); giá trị bám THEME_LIMITS / THEME_STEP, màu dạng #RRGGBB.
 */
import { RotateCcw } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { LandingEditor } from '../LandingEditor';
import type { Service } from '@/lib/content';
import { CAMPAIGN_FONTS, DEFAULT_THEME, THEME_COLORS, THEME_LIMITS, THEME_STEP, type CampaignDoc, type CampaignFont, type CampaignTheme } from '@/lib/campaign';
import type { PageBlock } from '@/lib/page-blocks';
import type { CampaignCtx } from '@/components/site/campaign/contract';
import '@/app/admin/campaign-editor.css';

export type CampaignDesignerProps = { doc: CampaignDoc; onChange: (doc: CampaignDoc) => void; campaign: string; ctx: CampaignCtx; services: Service[] };

const HEX = /^#[0-9a-f]{6}$/i;

export default function CampaignDesigner({ doc, onChange, campaign, ctx, services }: CampaignDesignerProps) {
  const extra = useMemo(() => ({ theme: doc.theme, ctx: { ...ctx, preview: true }, sticky: doc.sticky.label ? doc.sticky : undefined }), [doc.theme, doc.sticky, ctx]);
  const setBlocks = (blocks: PageBlock[]) => onChange({ ...doc, blocks });
  const setTheme = (patch: Partial<CampaignTheme>) => onChange({ ...doc, theme: { ...doc.theme, ...patch } });
  return (
    <LandingEditor blocks={doc.blocks} services={services} slug={campaign} onChange={setBlocks} scope="campaign" extra={extra}
      sidePanelLabel="Theme chiến dịch" sidePanel={<ThemePanel theme={doc.theme} onChange={setTheme} onReset={() => onChange({ ...doc, theme: { ...DEFAULT_THEME } })} />} />
  );
}

/* ---------------------------------------------------------------- Bảng theme */
function ColorInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);
  useEffect(() => setText(value), [value]);
  const ok = HEX.test(text);
  return (
    <div className="cpd-color">
      <input type="color" value={HEX.test(value) ? value : '#000000'} aria-label={label} onChange={e => onChange(e.target.value.toLowerCase())} />
      <span>{label}</span>
      <input type="text" value={text} maxLength={7} aria-label={`${label} (mã màu)`} aria-invalid={!ok || undefined}
        onChange={e => {
          let v = e.target.value.trim().toLowerCase();
          if (v && !v.startsWith('#')) v = '#' + v;
          setText(v);
          if (HEX.test(v)) onChange(v);
        }}
        onBlur={() => setText(value)} />
    </div>
  );
}

function Slider({ k, label, unit, value, onChange }: { k: keyof typeof THEME_LIMITS; label: string; unit: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="lpe-range">
      <span>{label}<b>{value}{unit}</b></span>
      <input type="range" min={THEME_LIMITS[k][0]} max={THEME_LIMITS[k][1]} step={THEME_STEP[k]} value={value} onChange={e => onChange(Number(e.target.value))} />
    </label>
  );
}

function ThemePanel({ theme: t, onChange, onReset }: { theme: CampaignTheme; onChange: (p: Partial<CampaignTheme>) => void; onReset: () => void }) {
  const fonts = Object.entries(CAMPAIGN_FONTS) as [CampaignFont, (typeof CAMPAIGN_FONTS)[CampaignFont]][];
  const BUTTONS: { value: CampaignTheme['button']; label: string; radius: string }[] = [
    { value: 'pill', label: 'Bo tròn hẳn', radius: '999px' }, { value: 'rounded', label: 'Bo nhẹ', radius: '10px' }, { value: 'square', label: 'Vuông', radius: '2px' }
  ];
  const WEIGHTS: { value: CampaignTheme['headingWeight']; label: string }[] = [{ value: 600, label: 'Vừa' }, { value: 700, label: 'Đậm' }, { value: 800, label: 'Rất đậm' }];
  return (
    <div className="cpd-theme lpe-fields">
      <div className="cpd-theme__head"><b>Theme chiến dịch</b></div>
      <div className="cpd-swatch" aria-hidden>{THEME_COLORS.map(c => <span key={c.key} style={{ background: String(t[c.key]) }} />)}</div>
      <p className="field-note">Chỉ áp dụng cho trang chiến dịch này, không đổi giao diện website chính. Chọn một khối ở bên trái để sửa nội dung.</p>

      <div className="lpe-group lpe-section">
        <span className="lpe-group__title">Màu sắc</span>
        {THEME_COLORS.map(c => <ColorInput key={c.key} label={c.label} value={String(t[c.key])} onChange={v => onChange({ [c.key]: v } as Partial<CampaignTheme>)} />)}
      </div>

      <div className="lpe-group lpe-section">
        <span className="lpe-group__title">Chữ</span>
        <label>Font tiêu đề
          <select value={t.headingFont} onChange={e => onChange({ headingFont: e.target.value as CampaignFont })}>
            {fonts.map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
          </select>
        </label>
        <label>Font nội dung
          <select value={t.bodyFont} onChange={e => onChange({ bodyFont: e.target.value as CampaignFont })}>
            {fonts.map(([k, f]) => <option key={k} value={k}>{f.label}</option>)}
          </select>
        </label>
        <label>Độ đậm tiêu đề
          <select value={t.headingWeight} onChange={e => onChange({ headingWeight: Number(e.target.value) as CampaignTheme['headingWeight'] })}>
            {WEIGHTS.map(w => <option key={w.value} value={w.value}>{w.label} ({w.value})</option>)}
          </select>
        </label>
        <Slider k="headingScale" label="Cỡ tiêu đề" unit="%" value={t.headingScale} onChange={headingScale => onChange({ headingScale })} />
      </div>

      <div className="lpe-group lpe-section">
        <span className="lpe-group__title">Bố cục</span>
        <Slider k="radius" label="Bo góc thẻ" unit="px" value={t.radius} onChange={radius => onChange({ radius })} />
        <Slider k="container" label="Độ rộng khung nội dung" unit="px" value={t.container} onChange={container => onChange({ container })} />
        <Slider k="spacing" label="Khoảng cách giữa các khối" unit="px" value={t.spacing} onChange={spacing => onChange({ spacing })} />
        <span>Kiểu nút</span>
        <div className="cpd-choice" role="radiogroup" aria-label="Kiểu nút">
          {BUTTONS.map(b => (
            <button key={b.value} type="button" role="radio" aria-checked={t.button === b.value} className={t.button === b.value ? 'is-on' : ''} style={{ borderRadius: b.radius }} onClick={() => onChange({ button: b.value })}>{b.label}</button>
          ))}
        </div>
      </div>

      <button type="button" className="admin-secondary" onClick={onReset}><RotateCcw size={14} /> Khôi phục mặc định</button>
    </div>
  );
}
