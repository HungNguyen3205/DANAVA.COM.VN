'use client';
/**
 * Gửi nhu cầu cho nhân viên ngay trong chat ANNA.
 * AI tóm tắt nhu cầu (bản nháp) → khách đọc, sửa, nhập liên hệ → bấm xác nhận → lưu bằng /api/lead/ (saveLead + chặn gửi lặp).
 * Chỉ báo "đã gửi" khi máy chủ đã lưu xong. Giá: cùng bảng giá và cách tính với Báo giá nhanh; không có giá → "Yêu cầu báo giá".
 */
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Send, X } from 'lucide-react';
import { useSite } from '../../SiteStore';
import { block } from '@/lib/blocks';
import { sortServices } from '@/lib/site-queries';
import { isValidPhoneNumber } from '@/lib/contact-services';
import { HANDOFF_LIMITS, OTHER_SERVICE, PRICED_SERVICE, leadMessage, quoteFor, quoteTotal, type HandoffDraft } from '@/lib/anna-handoff';
import { ct } from '../cms';
import { txt } from '@/lib/site-text';

type Signed = { q: string; a: string; sig: string };
type Step = 'loading' | 'form' | 'sending' | 'done';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NEEDS = [['members', 'Hội viên'], ['staff', 'Nhân sự'], ['branches', 'Chi nhánh']] as const;

export function Handoff({ signed, onClose, onSent }: { signed: () => Signed[]; onClose: () => void; onSent: () => void }) {
  const { data } = useSite();
  const pricing = block(data, 'pricing');
  const services = useMemo(() => sortServices(data.services), [data.services]);
  const [step, setStep] = useState<Step>('loading');
  const [ai, setAi] = useState(false);
  const [draft, setDraft] = useState<HandoffDraft>({ serviceId: OTHER_SERVICE, summary: '', members: 0, staff: 0, branches: 0 });
  const [contact, setContact] = useState({ name: '', phone: '', email: '', trap: '' });
  const [error, setError] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const alert = useRef<HTMLParagraphElement>(null);

  // Chữ cố định: khóa anna.ui.handoff.* (sửa / dịch được trong CMS)
  const S = (k: string, def: string, label: string) => { const x = ct(data, `anna.ui.handoff.${k}`, def, label, { scope: 'global' }); return <span style={{ display: 'inline' }} {...x.a}>{x.v}</span>; };
  const t = (k: string, def: string) => txt(data, `anna.ui.handoff.${k}`, def);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/anna/handoff/', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ history: signed() }), signal: controller.signal
    })
      .then(async r => {
        const v = await r.json().catch(() => ({}));
        if (r.ok && v.draft) { setDraft(v.draft); setAi(!!v.ai); }
        // Không tóm tắt được (hết lượt, lỗi): khách vẫn tự viết nhu cầu và gửi được
        else if (v.error) setError(v.error);
      })
      .catch(() => {})
      .finally(() => { if (!controller.signal.aborted) setStep('form'); });
    return () => controller.abort();
  }, [signed]);

  // Câu báo lỗi luôn hiện vào tầm nhìn (khách có thể đang ở nút Gửi hoặc ở đầu khung)
  useEffect(() => { if (error) alert.current?.scrollIntoView({ block: 'nearest' }); }, [error]);

  // Khung hiện ra: đưa phần đầu (tiêu đề, bản tóm tắt) vào tầm nhìn; các bước sau chỉ cần thấy khung
  // (gửi lỗi quay lại 'form' thì không cuộn — để khách thấy câu báo lỗi ở cuối khung)
  const prev = useRef<Step>('loading');
  useEffect(() => {
    const from = prev.current;
    prev.current = step;
    if (step === 'sending' || (step === 'form' && from === 'sending')) return;
    box.current?.scrollIntoView({ block: step === 'form' ? 'start' : 'nearest' });
  }, [step]);

  const serviceTitle = draft.serviceId === OTHER_SERVICE
    ? t('service-other', 'Khác / chưa rõ')
    : services.find(s => s.id === draft.serviceId)?.title || t('service-other', 'Khác / chưa rõ');
  const quote = quoteFor(pricing, draft.serviceId, draft);
  const set = (change: Partial<HandoffDraft>) => setDraft(d => ({ ...d, ...change }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (step !== 'form') return;
    const name = contact.name.trim(), phone = contact.phone.trim(), email = contact.email.trim();
    if (draft.summary.trim().length < 3) return setError(t('err.summary', 'Bạn mô tả ngắn nhu cầu để nhân viên chuẩn bị tư vấn nhé.'));
    if (name.length < 2) return setError(t('err.name', 'Bạn cho DANAVA biết tên để tiện xưng hô nhé.'));
    if (!isValidPhoneNumber(phone)) return setError(t('err.phone', 'Số điện thoại chưa đúng (9–12 chữ số, bắt đầu bằng 0 hoặc +84).'));
    if (email && !EMAIL.test(email)) return setError(t('err.email', 'Email chưa đúng định dạng.'));
    setError('');
    setStep('sending');
    try {
      const res = await fetch('/api/lead/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, phone, email, service: serviceTitle, source: 'ANNA (trò chuyện)',
          message: leadMessage({ ...draft, summary: draft.summary.trim() }, serviceTitle, quote),
          website_trap: contact.trap
        })
      });
      const v = await res.json().catch(() => ({}));
      // Chỉ báo thành công khi máy chủ đã lưu (201 + ok)
      if (res.status === 201 && v.ok) { setStep('done'); onSent(); return; }
      setError(v.error || t('err.failed', 'Chưa gửi được. Bạn thử lại hoặc liên hệ DANAVA qua Zalo / hotline.'));
    } catch {
      setError(t('err.failed', 'Chưa gửi được. Bạn thử lại hoặc liên hệ DANAVA qua Zalo / hotline.'));
    }
    setStep('form');
  };

  if (step === 'done') {
    return (
      <div ref={box} className="an-handoff is-done" role="status">
        <CheckCircle2 aria-hidden="true" />
        <p><b>{S('done.title', 'Đã gửi nhu cầu cho DANAVA.', 'Tiêu đề khi đã gửi nhu cầu (ANNA)')}</b> {S('done.text', 'Nhân viên tư vấn sẽ liên hệ với bạn qua số điện thoại đã để lại.', 'Câu khi đã gửi nhu cầu (ANNA)')}</p>
      </div>
    );
  }

  return (
    <div ref={box} className="an-handoff">
      <div className="an-handoff__head">
        <h3>{S('title', 'Gửi nhu cầu cho nhân viên DANAVA', 'Tiêu đề khung gửi nhu cầu (ANNA)')}</h3>
        <button type="button" className="an-icon" onClick={onClose} aria-label={t('close', 'Đóng')} disabled={step === 'sending'}><X aria-hidden="true" /></button>
      </div>

      {step === 'loading' ? (
        <p className="an-typing" role="status"><Loader2 aria-hidden="true" className="an-spin" />{S('loading', 'ANNA đang tóm tắt nhu cầu của bạn…', 'Trạng thái đang tóm tắt (ANNA)')}</p>
      ) : (
        <form className="qq an-handoff__form" onSubmit={submit} noValidate>
          <p className="an-handoff__lead">{ai
            ? S('intro-ai', 'ANNA đã tóm tắt nhu cầu từ cuộc trò chuyện. Bạn kiểm tra, sửa nếu cần rồi xác nhận gửi.', 'Câu mở đầu khi AI đã tóm tắt (ANNA)')
            : S('intro', 'Bạn kiểm tra nhu cầu bên dưới, sửa nếu cần rồi xác nhận gửi.', 'Câu mở đầu khung gửi nhu cầu (ANNA)')}</p>

          <label className="qq-field">
            {S('service', 'Dịch vụ quan tâm', 'Nhãn ô dịch vụ (gửi nhu cầu)')}
            <select value={draft.serviceId} onChange={e => set({ serviceId: e.target.value })}>
              {services.map(s => <option key={s.id} value={s.id}>{s.title}</option>)}
              <option value={OTHER_SERVICE}>{t('service-other', 'Khác / chưa rõ')}</option>
            </select>
          </label>

          <label className="qq-field">
            {S('summary', 'Nhu cầu của bạn', 'Nhãn ô nhu cầu (gửi nhu cầu)')}
            <textarea rows={5} value={draft.summary} maxLength={HANDOFF_LIMITS.summary} onChange={e => set({ summary: e.target.value })} />
          </label>

          {draft.serviceId === PRICED_SERVICE && (
            <div className="qq-needs">
              {NEEDS.map(([key, label]) => (
                <label key={key} className="qq-field">
                  {S(`needs.${key}`, label, 'Nhãn ô quy mô (gửi nhu cầu)')}
                  <input inputMode="numeric" autoComplete="off" value={draft[key] || ''} placeholder={t('qty', 'Số lượng')}
                    onChange={e => set({ [key]: Number(e.target.value.replace(/\D/g, '').slice(0, 6)) || 0 })} />
                </label>
              ))}
            </div>
          )}

          <div className={`qq-result${quote.kind === 'ask' ? ' qq-result--staff' : ''}`} role="status">
            {quote.kind === 'reference' ? (
              <>
                <p className="qq-kind">{S('reference', 'Báo giá tham khảo', 'Nhãn báo giá tham khảo (gửi nhu cầu)')}</p>
                <dl>
                  {quote.lines.map(l => <div key={l.label}><dt>{l.label}</dt><dd>{quoteTotal(l.amount)}</dd></div>)}
                  <div className="qq-total"><dt>{S('total', 'Tạm tính', 'Nhãn tổng (gửi nhu cầu)')}</dt><dd>{quoteTotal(quote.total)}</dd></div>
                </dl>
                <p className="qq-note">{S('reference-note', 'Gói thấp nhất đủ quy mô bạn nhập, theo bảng giá DANAVA Studio. Chưa phải báo giá chính thức: nhân viên DANAVA sẽ xác nhận.', 'Lưu ý báo giá tham khảo (gửi nhu cầu)')}</p>
              </>
            ) : (
              <>
                <p className="qq-kind qq-kind--staff">{S('ask', 'Yêu cầu báo giá', 'Nhãn yêu cầu báo giá (gửi nhu cầu)')}</p>
                <p>{quote.reason === 'need-scale'
                  ? S('ask.need-scale', 'Nhập số hội viên, nhân sự hoặc chi nhánh để xem báo giá tham khảo, hoặc để nhân viên DANAVA báo giá.', 'Câu khi chưa nhập quy mô (gửi nhu cầu)')
                  : quote.reason === 'over'
                    ? S('ask.over', 'Quy mô này vượt hạn mức các gói đang công bố. Nhân viên DANAVA sẽ tư vấn cấu hình và báo giá.', 'Câu khi vượt hạn mức (gửi nhu cầu)')
                    : S('ask.no-table', 'Dịch vụ này chưa có bảng giá công khai. Nhân viên DANAVA sẽ báo giá theo phạm vi công việc.', 'Câu khi chưa có bảng giá (gửi nhu cầu)')}</p>
              </>
            )}
          </div>

          <div className="an-handoff__contact">
            <label className="qq-field">{S('name', 'Họ tên', 'Nhãn ô họ tên (gửi nhu cầu)')}
              <input autoComplete="name" value={contact.name} maxLength={HANDOFF_LIMITS.name} onChange={e => setContact({ ...contact, name: e.target.value })} required />
            </label>
            <label className="qq-field">{S('phone', 'Số điện thoại', 'Nhãn ô số điện thoại (gửi nhu cầu)')}
              <input type="tel" inputMode="tel" autoComplete="tel" value={contact.phone} maxLength={HANDOFF_LIMITS.phone} onChange={e => setContact({ ...contact, phone: e.target.value })} required />
            </label>
            <label className="qq-field">{S('email', 'Email (không bắt buộc)', 'Nhãn ô email (gửi nhu cầu)')}
              <input type="email" autoComplete="email" value={contact.email} maxLength={HANDOFF_LIMITS.email} onChange={e => setContact({ ...contact, email: e.target.value })} />
            </label>
            {/* Bẫy chống bot (người thật không thấy) */}
            <input className="s-sr" tabIndex={-1} aria-hidden="true" autoComplete="off" name="website_trap" value={contact.trap} onChange={e => setContact({ ...contact, trap: e.target.value })} />
          </div>

          {error && <p ref={alert} className="an-handoff__error" role="alert">{error}</p>}

          <p className="an-handoff__privacy">{S('privacy', 'Thông tin bạn xác nhận được lưu để nhân viên DANAVA liên hệ tư vấn.', 'Lưu ý lưu thông tin (gửi nhu cầu)')} <Link href="/chinh-sach-rieng-tu/">{S('privacy-link', 'Quyền riêng tư', 'Liên kết quyền riêng tư (gửi nhu cầu)')}</Link></p>

          <div className="an-handoff__actions">
            <button type="submit" className="qq-send" disabled={step === 'sending'}>
              {step === 'sending' ? <Loader2 aria-hidden="true" className="an-spin" /> : <Send aria-hidden="true" />}
              {step === 'sending' ? t('sending', 'Đang gửi…') : t('submit', 'Xác nhận và gửi')}
            </button>
            <button type="button" className="an-link" onClick={onClose} disabled={step === 'sending'}>{t('cancel', 'Để sau')}</button>
          </div>
        </form>
      )}
    </div>
  );
}
