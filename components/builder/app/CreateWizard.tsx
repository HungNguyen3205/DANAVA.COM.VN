'use client';
/**
 * Luồng tạo website mới (4 bước): tên & loại → mẫu → thương hiệu & liên hệ → xác nhận.
 * Quay lại bước trước không mất dữ liệu (giữ trong bộ nhớ phiên của tab). Tạo xong mở thẳng trình chỉnh sửa.
 */
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, Eye, X, AlertTriangle, FileText, Files } from 'lucide-react';
import { SWATCHES, contrast, isHex } from '@/lib/builder/schema';
import { TEMPLATES, docFromTemplate, templateById } from '@/lib/builder/templates';
import { api } from './client';
import { canEdit, useBuilder } from './BuilderGate';
import { AssetPicker } from './AssetPicker';
import { TemplatePreview } from './TemplatesScreen';
import { Thumb, toast } from './ui';

type Draft = { name: string; kind: 'landing' | 'multi'; template: string; brand: string; logo: string; logoAlt: string; primary: string; phone: string; email: string; zalo: string; address: string };
const EMPTY: Draft = { name: '', kind: 'landing', template: '', brand: '', logo: '', logoAlt: '', primary: '', phone: '', email: '', zalo: '', address: '' };
const KEY = 'bw-wizard';
const STEPS = ['Tên & loại website', 'Chọn mẫu', 'Thương hiệu & liên hệ', 'Xác nhận'];

export function CreateWizard() {
  const { ws } = useBuilder();
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof Draft, string>>>({});
  const [picker, setPicker] = useState(false);
  const [peek, setPeek] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');

  // Khôi phục nháp của luồng tạo (tải lại trang không mất), mẫu chọn sẵn từ ?mau=
  useEffect(() => {
    let saved: Partial<Draft> = {};
    try { saved = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch {}
    const mau = params.get('mau') || '';
    setD({ ...EMPTY, ...saved, ...(templateById(mau) ? { template: mau } : {}) });
  }, [params]);
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(d)); } catch {} }, [d]);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => { setD(x => ({ ...x, [k]: v })); setErrors(e => ({ ...e, [k]: undefined })); };
  const tpl = templateById(d.template);
  const primary = isHex(d.primary) ? d.primary : tpl?.theme.primary || '#2b4294';
  const lowContrast = contrast('#ffffff', primary) < 4.5;
  const preview = useMemo(() => tpl ? docFromTemplate(tpl, d.kind, { brand: d.brand || d.name || 'Thương hiệu', logo: d.logo, logoAlt: d.logoAlt, primary }, { phone: d.phone, email: d.email, zalo: d.zalo, address: d.address }) : null, [tpl, d, primary]);

  function validate(s: number) {
    const e: typeof errors = {};
    if (s === 0 && d.name.trim().length < 2) e.name = 'Nhập tên website (ít nhất 2 ký tự).';
    if (s === 1 && !tpl) e.template = 'Chọn một mẫu để tiếp tục.';
    if (s === 2) {
      if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) e.email = 'Email chưa đúng định dạng.';
      if (d.phone && d.phone.replace(/\D/g, '').length < 9) e.phone = 'Số điện thoại cần ít nhất 9 chữ số.';
      if (d.zalo && d.zalo.replace(/\D/g, '').length < 9) e.zalo = 'Số Zalo cần ít nhất 9 chữ số.';
    }
    setErrors(e);
    return !Object.keys(e).length;
  }
  const next = () => { if (validate(step)) setStep(s => Math.min(3, s + 1)); };
  const back = () => setStep(s => Math.max(0, s - 1));

  async function create() {
    if (!ws || !tpl) return;
    setBusy(true); setFailed('');
    try {
      const v = await api<{ site: { id: string } }>('/api/builder/sites/', { method: 'POST', body: {
        ws: ws.id, name: d.name.trim(), kind: d.kind, template: tpl.id,
        brand: { brand: d.brand.trim() || d.name.trim(), logo: d.logo, logoAlt: d.logoAlt || d.brand || d.name, primary },
        contact: { phone: d.phone, email: d.email.trim(), zalo: d.zalo.replace(/\D/g, ''), address: d.address }
      } });
      try { sessionStorage.removeItem(KEY); } catch {}
      toast('Đã tạo bản nháp. Bắt đầu chỉnh sửa nhé!');
      router.push(`/builder/w/${v.site.id}/`);
    } catch (e) {
      setFailed((e as Error).message);
      setBusy(false);
    }
  }

  if (!canEdit(ws)) return <div className="bd-page"><div className="bd-state"><h1>Bạn chưa có quyền tạo website</h1><p>Vai trò Chỉ xem không tạo được website mới.</p><Link className="bd-btn" href="/builder/">Về Website của tôi</Link></div></div>;

  return (
    <div className="bd-page bd-wizard">
      <div className="bd-wizard__head">
        <Link href="/builder/" className="bd-link"><ArrowLeft aria-hidden="true" /> Website của tôi</Link>
        <h1>Tạo website mới</h1>
        <ol className="bd-progress" aria-label="Các bước">
          {STEPS.map((s, i) => (
            <li key={s} className={i === step ? 'is-on' : i < step ? 'is-done' : ''} aria-current={i === step ? 'step' : undefined}>
              <span>{i < step ? <Check aria-hidden="true" /> : i + 1}</span>{s}
            </li>
          ))}
        </ol>
      </div>

      <div className="bd-wizard__body">
        {step === 0 && (
          <section className="bd-panel" aria-labelledby="wz0">
            <h2 id="wz0">Website này dành cho ai?</h2>
            <label className="bd-field">
              <span>Tên website <i aria-hidden="true">*</i></span>
              <input value={d.name} onChange={e => set('name', e.target.value)} maxLength={150} placeholder="Ví dụ: Studio Yoga An Nhiên" autoFocus aria-invalid={!!errors.name} aria-describedby={errors.name ? 'wz-name-err' : undefined} />
              {errors.name ? <small className="bd-err" id="wz-name-err">{errors.name}</small> : <small>Tên nội bộ để nhận ra website; đổi được sau.</small>}
            </label>
            <fieldset className="bd-choice">
              <legend>Loại website</legend>
              {([['landing', 'Landing page', 'Một trang dài, cuộn xuống các mục. Phù hợp chiến dịch, giới thiệu nhanh.', FileText], ['multi', 'Website nhiều trang cơ bản', 'Trang chủ + Giới thiệu, Dịch vụ, Liên hệ. Thêm trang được trong trình sửa.', Files]] as const).map(([v, label, desc, Icon]) => (
                <label key={v} className={`bd-choice__card ${d.kind === v ? 'is-on' : ''}`}>
                  <input type="radio" name="kind" value={v} checked={d.kind === v} onChange={() => set('kind', v)} />
                  <Icon aria-hidden="true" /><strong>{label}</strong><span>{desc}</span>
                </label>
              ))}
            </fieldset>
          </section>
        )}

        {step === 1 && (
          <section className="bd-panel" aria-labelledby="wz1">
            <h2 id="wz1">Chọn ngành và mẫu</h2>
            {errors.template && <p className="bd-alert bd-alert--error" role="alert">{errors.template}</p>}
            <div className="bd-tpl-pick" role="radiogroup" aria-label="Mẫu website">
              {TEMPLATES.map(t => (
                <div key={t.id} className={`bd-tpl-pick__item ${d.template === t.id ? 'is-on' : ''}`}>
                  <div className="bd-tpl-pick__card">
                    <TplThumb id={t.id} />
                    {/* Ảnh thu nhỏ có ô nhập/nút của website mẫu nên nằm ngoài <label>; vùng bấm của label phủ cả thẻ */}
                    <label>
                      <input type="radio" name="tpl" value={t.id} checked={d.template === t.id} onChange={() => set('template', t.id)} />
                      <span className="bd-tpl-pick__txt"><small>{t.industry}</small><strong>{t.name}</strong></span>
                      {d.template === t.id && <span className="bd-tpl-pick__tick"><Check aria-hidden="true" /></span>}
                    </label>
                  </div>
                  <button className="bd-btn bd-btn--sm bd-btn--ghost" onClick={() => setPeek(t.id)}><Eye aria-hidden="true" /> Xem thử</button>
                </div>
              ))}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="bd-panel" aria-labelledby="wz2">
            <h2 id="wz2">Thương hiệu và liên hệ</h2>
            <p className="bd-muted">Thông tin tối thiểu để website mang đúng nhận diện. Để trống ô nào cũng được, bổ sung sau trong trình sửa.</p>
            <div className="bd-form-grid">
              <label className="bd-field"><span>Tên thương hiệu</span><input value={d.brand} onChange={e => set('brand', e.target.value)} maxLength={80} placeholder={d.name || 'Tên hiển thị trên website'} /></label>
              <div className="bd-field">
                <span>Logo</span>
                <div className="bd-logo-pick">
                  {d.logo
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={d.logo} alt={d.logoAlt || 'Logo'} />
                    : <span className="bd-logo-pick__empty">Chưa có logo</span>}
                  <button type="button" className="bd-btn bd-btn--sm" onClick={() => setPicker(true)}>{d.logo ? 'Đổi logo' : 'Chọn / tải logo'}</button>
                  {d.logo && <button type="button" className="bd-icon-btn" onClick={() => { set('logo', ''); set('logoAlt', ''); }} aria-label="Bỏ logo"><X aria-hidden="true" /></button>}
                </div>
              </div>
              <fieldset className="bd-field bd-colors">
                <legend>Màu chủ đạo</legend>
                <div className="bd-swatches">
                  {SWATCHES.map(c => <button type="button" key={c} className={primary === c ? 'is-on' : ''} style={{ background: c }} onClick={() => set('primary', c)} aria-label={`Chọn màu ${c}`} aria-pressed={primary === c} />)}
                  <label className="bd-swatches__custom" title="Màu khác"><input type="color" value={primary} onChange={e => set('primary', e.target.value)} aria-label="Chọn màu khác" /></label>
                  <code>{primary}</code>
                </div>
                {lowContrast && <small className="bd-warn"><AlertTriangle aria-hidden="true" /> Màu khá sáng: chữ trắng trên nút sẽ khó đọc. Nên chọn màu đậm hơn.</small>}
              </fieldset>
              <label className="bd-field"><span>Số điện thoại</span><input value={d.phone} onChange={e => set('phone', e.target.value)} inputMode="tel" maxLength={30} aria-invalid={!!errors.phone} />{errors.phone && <small className="bd-err">{errors.phone}</small>}</label>
              <label className="bd-field"><span>Zalo</span><input value={d.zalo} onChange={e => set('zalo', e.target.value)} inputMode="tel" maxLength={20} placeholder="Số điện thoại Zalo" aria-invalid={!!errors.zalo} />{errors.zalo && <small className="bd-err">{errors.zalo}</small>}</label>
              <label className="bd-field"><span>Email</span><input value={d.email} onChange={e => set('email', e.target.value)} type="email" maxLength={200} aria-invalid={!!errors.email} />{errors.email && <small className="bd-err">{errors.email}</small>}</label>
              <label className="bd-field bd-field--wide"><span>Địa chỉ</span><input value={d.address} onChange={e => set('address', e.target.value)} maxLength={300} /></label>
            </div>
          </section>
        )}

        {step === 3 && tpl && preview && (
          <section className="bd-panel bd-confirm-step" aria-labelledby="wz3">
            <div>
              <h2 id="wz3">Kiểm tra và tạo bản nháp</h2>
              <dl className="bd-summary">
                <div><dt>Tên website</dt><dd>{d.name}</dd></div>
                <div><dt>Loại</dt><dd>{d.kind === 'landing' ? 'Landing page' : `Nhiều trang (${preview.pages.length} trang)`}</dd></div>
                <div><dt>Mẫu</dt><dd>{tpl.name} · {tpl.industry}</dd></div>
                <div><dt>Thương hiệu</dt><dd><span className="bd-dot" style={{ background: primary }} /> {d.brand || d.name}</dd></div>
                <div><dt>Liên hệ</dt><dd>{[d.phone, d.email, d.zalo && `Zalo ${d.zalo}`].filter(Boolean).join(' · ') || 'Chưa nhập'}</dd></div>
              </dl>
              <p className="bd-muted">Website được tạo thành <b>bản nháp riêng</b>, sao chép từ mẫu: sửa website này không thay đổi mẫu gốc hay website khác. Chưa ai bên ngoài xem được cho tới khi bạn xuất bản.</p>
              {failed && <p className="bd-alert bd-alert--error" role="alert">{failed}</p>}
            </div>
            <div className="bd-confirm-step__thumb"><Thumb doc={preview} /></div>
          </section>
        )}
      </div>

      <div className="bd-wizard__nav">
        {step > 0 ? <button className="bd-btn" onClick={back} disabled={busy}><ArrowLeft aria-hidden="true" /> Quay lại</button> : <Link className="bd-btn" href="/builder/">Hủy</Link>}
        {step < 3
          ? <button className="bd-btn bd-btn--primary" onClick={next}>Tiếp tục <ArrowRight aria-hidden="true" /></button>
          : <button className="bd-btn bd-btn--cta" onClick={create} disabled={busy}>{busy ? <Loader2 className="bd-spin" aria-hidden="true" /> : <Check aria-hidden="true" />} {busy ? 'Đang tạo…' : 'Tạo bản nháp và chỉnh sửa'}</button>}
      </div>

      {picker && ws && <AssetPicker ws={ws.id} current={d.logo} onClose={() => setPicker(false)} onPick={a => { set('logo', a.url); set('logoAlt', a.alt || d.brand || d.name); setPicker(false); }} />}
      {peek && templateById(peek) && <TemplatePreview tpl={templateById(peek)!} onClose={() => setPeek('')} onUse={() => { set('template', peek); setPeek(''); }} />}
    </div>
  );
}

function TplThumb({ id }: { id: string }) {
  const doc = useMemo(() => docFromTemplate(templateById(id)!, 'landing'), [id]);
  return <Thumb doc={doc} />;
}
