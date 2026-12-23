'use client';
/** Tạo chiến dịch mới: tên, đường dẫn (tự sinh, sửa được), danh mục, chọn mẫu. Chiến dịch mới luôn là bản nháp. */
import { useEffect, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { CAMPAIGN_CATEGORIES, slugifyCampaign, validCampaignSlug } from '@/lib/campaign';
import { Button, Modal } from '../kit';
import { campaignApi, errText, type CampaignTemplate } from './api';

export default function CreateCampaignModal({ open, onOpenChange, templates, onCreated }: {
  open: boolean; onOpenChange: (o: boolean) => void; templates: CampaignTemplate[]; onCreated: (id: string) => void;
}) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [category, setCategory] = useState<string>(CAMPAIGN_CATEGORIES[0]);
  const [template, setTemplate] = useState('');
  const [busy, setBusy] = useState(false), [err, setErr] = useState('');

  useEffect(() => {
    if (!open) return;
    setName(''); setSlug(''); setSlugTouched(false); setErr(''); setCategory(CAMPAIGN_CATEGORIES[0]);
    setTemplate(templates[0]?.id || '');
    if (templates[0]?.category && (CAMPAIGN_CATEGORIES as readonly string[]).includes(templates[0].category)) setCategory(templates[0].category);
  }, [open, templates]);

  const finalSlug = slugTouched ? slug : slugifyCampaign(name);
  const slugOk = validCampaignSlug(finalSlug);
  const ready = name.trim().length >= 3 && slugOk && !!template;

  const submit = async () => {
    if (!ready) return;
    setBusy(true); setErr('');
    try {
      const r = await campaignApi.create({ name: name.trim(), slug: finalSlug, category, template });
      onOpenChange(false);
      onCreated(r.campaign.id);
    } catch (e) { setErr(errText(e)); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onOpenChange={onOpenChange} size="lg" title="Tạo chiến dịch mới" description="Chiến dịch mới ở trạng thái Bản nháp. Chỉ khi bấm Xuất bản, khách mới thấy trang."
      footer={<>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>Huỷ</Button>
        <Button variant="primary" loading={busy} disabled={!ready} onClick={submit}><Plus size={15} /> Tạo chiến dịch</Button>
      </>}>
      <form className="cpx-create" onSubmit={e => { e.preventDefault(); submit(); }}>
        <div className="ldp-form">
          <label className="ldp-field ldp-field--wide"><span>Tên chiến dịch</span>
            <input value={name} autoFocus maxLength={200} placeholder="vd. From Operation to Growth — tháng 1" onChange={e => setName(e.target.value)} />
          </label>
          <label className="ldp-field"><span>Đường dẫn</span>
            <input value={finalSlug} maxLength={80} placeholder="tu-dong-tu-ten" onChange={e => { setSlugTouched(true); setSlug(e.target.value.toLowerCase()); }}
              onBlur={() => slugTouched && setSlug(slugifyCampaign(slug))} />
            <small className={finalSlug && !slugOk ? 'wa-err' : ''}>
              {finalSlug && !slugOk ? 'Chỉ chữ thường không dấu, số, gạch nối; 3–80 ký tự.' : `danava.com.vn/campaign/${finalSlug || '…'}/`}
              {slugTouched && <> · <button type="button" className="wa-linkbtn" onClick={() => setSlugTouched(false)}>Tạo lại từ tên</button></>}
            </small>
          </label>
          <label className="ldp-field"><span>Danh mục</span>
            <select value={category} onChange={e => setCategory(e.target.value)}>{CAMPAIGN_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
          </label>
        </div>
        <fieldset className="cpx-tpls">
          <legend>Chọn mẫu</legend>
          {templates.length ? templates.map(t => (
            <label key={t.id} className={`cpx-tpl${template === t.id ? ' is-on' : ''}`}>
              <input type="radio" name="cpx-template" value={t.id} checked={template === t.id} onChange={() => { setTemplate(t.id); if (t.category && (CAMPAIGN_CATEGORIES as readonly string[]).includes(t.category)) setCategory(t.category); }} />
              <b>{t.name}</b>
              <span>{t.desc}</span>
              {template === t.id && <i className="cpx-tpl__check" aria-hidden="true"><Check size={14} /></i>}
            </label>
          )) : <p className="wa-hint">Chưa có mẫu nào.</p>}
        </fieldset>
        {err && <p className="ldp-err" role="alert">{err}</p>}
        <button type="submit" hidden aria-hidden="true" tabIndex={-1} />
      </form>
    </Modal>
  );
}
