'use client';
/**
 * Form đăng ký webinar + danh sách buổi (chọn buổi ở phần Lịch sẽ điền sẵn vào form).
 * Gửi tới /api/webinar/register; chỉ chuyển sang trang cảm ơn khi máy chủ báo đã lưu.
 * Thông tin hiển thị ở trang cảm ơn đi qua sessionStorage, KHÔNG nằm trên URL.
 */
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CalendarDays, Check, ChevronDown, Clock, Loader2, ShieldCheck, Users } from 'lucide-react';
import { BRANCH_COUNTS, BUSINESS_MODELS, MEMBER_SIZES, normalizePhone, vnDate, vnDateParts, vnRange } from '@/lib/webinar';
import type { PublicSession } from '@/lib/webinar-view';
import { WEBINAR_TEXT, fill, type WebinarFormText } from '@/lib/webinar-text';
import { trackEvent } from '../track';
import { useLocale } from '../LangSwitch';
import { localePath } from '@/lib/i18n';

export const REG_STORE = 'danava-webinar-reg';
const PICK = 'danava-webinar-pick';

/** Nút "Chọn buổi này" ở phần Lịch: chọn buổi trong form và cuộn tới form (track=false: bản xem trước, không gửi analytics) */
export function pickSession(id: string, track = true) {
  if (track) trackEvent('webinar_session_select', { location: 'lich' });
  window.dispatchEvent(new CustomEvent(PICK, { detail: id }));
  document.getElementById('dang-ky')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function SessionList({ sessions, cta }: { sessions: PublicSession[]; cta: string }) {
  if (!sessions.length) return <p className="wbn-empty">Chưa có lịch mới. Để lại thông tin ở form bên dưới, DANAVA sẽ báo bạn khi mở buổi tiếp theo.</p>;
  return (
    <ul className="wbn-slots">
      {sessions.map(s => {
        const full = s.left <= 0;
        return (
          <li key={s.id} className={`wbn-slot${!s.open ? ' is-off' : full ? ' is-full' : ''}`}>
            <span className="wbn-slot__date"><CalendarDays aria-hidden="true" />{vnDate(s.startsAt)}</span>
            <span className="wbn-slot__time"><Clock aria-hidden="true" />{vnRange(s.startsAt, s.endsAt)}</span>
            <span className="wbn-slot__seats">
              <Users aria-hidden="true" />
              {!s.open ? 'Đóng đăng ký' : full ? 'Đã đủ suất' : <span>Còn <b>{s.left}</b>/{s.capacity} suất</span>}
              {s.open && <i className="wbn-meter" aria-hidden="true"><i style={{ width: `${Math.round(((s.capacity - s.left) / s.capacity) * 100)}%` }} /></i>}
            </span>
            {s.open && <button type="button" className="s-btn s-btn--secondary wbn-slot__btn" onClick={() => pickSession(s.id)}>{full ? 'Vào danh sách chờ' : cta}</button>}
          </li>
        );
      })}
    </ul>
  );
}

type Status = { kind: 'idle' } | { kind: 'sending' } | { kind: 'error'; text: string; full?: boolean };

function utmNow(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    const q = new URLSearchParams(location.search);
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'ref']) { const v = q.get(k); if (v) out[k] = v.slice(0, 120); }
    if (q.has('gclid')) out.gclid = '1';
    if (q.has('fbclid')) out.fbclid = '1';
    // Nguồn vào trang đầu tiên của phiên (components/Analytics.tsx lưu)
    const first = JSON.parse(sessionStorage.getItem('danava-src') || 'null') as { c?: string; r?: string } | null;
    if (first?.c && !out.utm_source) out.utm_source = first.c.slice(0, 120);
    const ref = first?.r || document.referrer;
    if (ref) { try { const u = new URL(ref); if (u.host !== location.host) out.referrer = u.origin + u.pathname; } catch { /* bỏ qua */ } }
    out.landing = location.pathname;
  } catch { /* trình duyệt chặn storage */ }
  return out;
}

/**
 * campaign: slug chiến dịch (trang /campaign/{slug}/) — ghi vào utm.campaign để đếm người đăng ký theo chiến dịch (lib/campaign-db.ts).
 * preview: khung xem trước của trình chỉnh sửa — form hiện đầy đủ nhưng KHÔNG gửi, không gửi analytics.
 */
/**
 * variant 'event' (trang /webinar/): email bắt buộc (máy chủ kiểm tra lại qua requireEmail), thêm Doanh nghiệp / Nội dung quan tâm / Câu hỏi gửi trước,
 * đồng ý tham gia (bắt buộc) tách khỏi đồng ý nhận thông tin (không bắt buộc). Bản mặc định giữ nguyên như cũ.
 */
/** Chữ mặc định (tiếng Việt) của form; trang /webinar/ truyền bản đã sửa trong admin / đã dịch qua prop text. */
const VI_TEXT = Object.fromEntries(Object.entries(WEBINAR_TEXT).filter(([k]) => k.startsWith('form.') || k.startsWith('weekday.')).map(([k, v]) => [k, v[0]])) as WebinarFormText;

export function WebinarForm({ slug, title, initial, cta, campaign, preview = false, variant = 'default', interests = [], text }: { slug: string; title: string; initial: PublicSession[]; cta: string; campaign?: string; preview?: boolean; variant?: 'default' | 'event'; interests?: string[]; text?: WebinarFormText }) {
  const ev = variant === 'event';
  const t = text || VI_TEXT;
  const router = useRouter();
  const loc = useLocale();
  const [sessions, setSessions] = useState(initial);
  const firstOpen = useMemo(() => initial.find(s => s.open && s.left > 0)?.id || '', [initial]);
  const [sessionId, setSessionId] = useState(firstOpen);
  const [allSlots, setAllSlots] = useState(false);
  const [f, setF] = useState({ name: '', phone: '', email: '', model: '', company: '', province: '', branches: '', members: '', software: '', need: '', interest: '', question: '' });
  const [marketing, setMarketing] = useState(false);
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState('');
  const [status, setStatus] = useState<Status>({ kind: 'idle' });
  const [touched, setTouched] = useState(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const on = (e: Event) => { const id = (e as CustomEvent<string>).detail; setSessionId(id); setTimeout(() => nameRef.current?.focus({ preventScroll: true }), 450); };
    window.addEventListener(PICK, on);
    return () => window.removeEventListener(PICK, on);
  }, []);

  const picked = sessions.find(s => s.id === sessionId);
  const waitlist = !!picked && picked.left <= 0;
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF(v => ({ ...v, [k]: e.target.value }));
  const errs = {
    name: f.name.trim().length < 2 ? t['form.err-name'] : '',
    phone: !normalizePhone(f.phone) ? t['form.err-phone'] : '',
    email: ev && !f.email.trim() ? t['form.err-email-need'] : f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()) ? t['form.err-email'] : '',
    session: !picked || !picked.open ? t['form.err-session'] : '',
    consent: !consent ? (ev ? t['form.err-consent'] : 'Cần đồng ý để DANAVA liên hệ xác nhận') : ''
  };
  const invalid = Object.values(errs).some(Boolean);

  const reload = async () => {
    try {
      const r = await fetch(`/api/webinar/sessions/?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' });
      if (r.ok) setSessions(((await r.json()) as { sessions: PublicSession[] }).sessions);
    } catch { /* giữ danh sách cũ */ }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (preview || invalid || status.kind === 'sending') return;
    setStatus({ kind: 'sending' });
    try {
      const r = await fetch('/api/webinar/register/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: f.name, phone: f.phone, email: f.email, sessionId, consent, waitlist, requireEmail: ev, website_trap: trap, utm: campaign ? { ...utmNow(), campaign } : utmNow(),
          extra: { company: f.company, model: f.model, province: f.province, branches: f.branches, members: f.members, software: f.software, need: f.need, interest: f.interest, question: f.question, marketing: ev && marketing }
        })
      });
      const j = await r.json().catch(() => ({})) as { ok?: boolean; error?: string; reason?: string; code?: string; waitlist?: boolean; webinar?: { title: string; slug: string; format: string }; session?: { startsAt: number; endsAt: number } };
      if (!r.ok || !j.ok) {
        trackEvent('webinar_register_error', { webinar: slug, reason: j.reason || String(r.status) });
        if (j.reason === 'full' || j.reason === 'closed') await reload();
        setStatus({ kind: 'error', text: j.error || t['form.err-send'], full: j.reason === 'full' });
        return;
      }
      if (j.code) {
        try { sessionStorage.setItem(REG_STORE, JSON.stringify({ name: f.name.trim(), code: j.code, waitlist: !!j.waitlist, webinar: j.webinar, session: j.session, at: Date.now() })); } catch { /* vẫn chuyển trang */ }
      }
      // Chỉ gửi mã webinar + loại đăng ký, không gửi tên / số điện thoại / email
      trackEvent('webinar_register', { webinar: slug, waitlist: j.waitlist ? 1 : 0 });
      trackEvent('generate_lead', { source: 'webinar', webinar: slug });
      router.push(localePath('/webinar/cam-on/', loc));
    } catch {
      setStatus({ kind: 'error', text: t['form.err-net'] });
    }
  };

  const show = (k: keyof typeof errs) => touched && errs[k] ? <span className="wbn-err" role="alert">{errs[k]}</span> : null;
  const sending = status.kind === 'sending';

  return (
    <form className="wbn-form" onSubmit={submit} noValidate aria-label={`Đăng ký ${title}`}
      onFocusCapture={() => { if (!preview && !started.current) { started.current = true; trackEvent('webinar_form_start', { webinar: slug }); } }}>
      <fieldset className="wbn-form__slots">
        <legend>{ev && <i className="wbn-step" aria-hidden="true">1</i>}{t['form.pick']} <b>*</b></legend>
        {sessions.length === 0 && <p className="wbn-empty">{t['form.no-session']}</p>}
        <div className={`wbn-pick${ev ? ' wbn-pick--compact' : ''}`}>
          {(ev && !allSlots ? sessions.filter((s, i) => i < 4 || s.id === sessionId) : sessions).map(s => {
            const full = s.left <= 0;
            return (
              <label key={s.id} className={`wbn-pick__opt${sessionId === s.id ? ' is-on' : ''}${!s.open ? ' is-off' : ''}`}>
                <input type="radio" name="session" value={s.id} checked={sessionId === s.id} disabled={!s.open} onChange={() => setSessionId(s.id)} />
                {ev ? (() => {
                  const d = vnDateParts(s.startsAt);
                  return (<>
                    <span className="wbn-pick__cal" aria-hidden="true"><b>{d.day}</b><small>{fill(t['form.month-short'], { month: d.month })}</small></span>
                    <span className="wbn-pick__body">
                      <span className="wbn-pick__date">{t[`weekday.${d.dow}` as keyof WebinarFormText] || d.weekday}<span className="wbn-sr">, {d.day}/{String(d.month).padStart(2, '0')}/{d.year}</span></span>
                      <span className="wbn-pick__meta">{vnRange(s.startsAt, s.endsAt)}</span>
                      <span className={`wbn-pick__seat${full || !s.open ? ' is-full' : ''}`}>{!s.open ? t['form.closed'] : full ? t['form.waitlist'] : fill(t['form.left'], { n: s.left })}</span>
                    </span>
                  </>);
                })() : (<>
                  <span className="wbn-pick__date">{vnDate(s.startsAt)}</span>
                  <span className="wbn-pick__meta">{vnRange(s.startsAt, s.endsAt)} · {!s.open ? 'đóng đăng ký' : full ? 'đủ suất · danh sách chờ' : `còn ${s.left}/${s.capacity} suất`}</span>
                </>)}
                {sessionId === s.id && <Check className="wbn-pick__tick" aria-hidden="true" />}
              </label>
            );
          })}
        </div>
        {ev && !allSlots && sessions.length > 4 && (
          <button type="button" className="wbn-slots-more" onClick={() => setAllSlots(true)}>{fill(t['form.more-sessions'], { n: sessions.length - 4 })}</button>
        )}
        {show('session')}
      </fieldset>

      {ev ? (<>
        <p className="wbn-step-t"><i className="wbn-step" aria-hidden="true">2</i>{t['form.you']}</p>
        <div className="wbn-form__grid wbn-form__grid--3">
          <label className="wbn-field">
            <span>{t['form.name']} <b>*</b></span>
            <input ref={nameRef} value={f.name} onChange={set('name')} autoComplete="name" maxLength={150} placeholder="Nguyễn Văn A" aria-invalid={touched && !!errs.name} />
            {show('name')}
          </label>
          <label className="wbn-field">
            <span>{t['form.phone']} <b>*</b></span>
            <input value={f.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0935 917 677" aria-invalid={touched && !!errs.phone} />
            {show('phone')}
          </label>
          <label className="wbn-field">
            <span>{t['form.email']} <b>*</b></span>
            <input value={f.email} onChange={set('email')} type="email" autoComplete="email" maxLength={200} placeholder="ban@doanhnghiep.vn" aria-invalid={touched && !!errs.email} />
            {show('email')}
          </label>
        </div>
        <details className="wbn-more wbn-more--ev">
          <summary>{t['form.extra']} <small>{t['form.optional']}</small><ChevronDown aria-hidden="true" /></summary>
          <div className="wbn-form__grid">
          <label className="wbn-field">
            <span>{t['form.company']}</span>
            <input value={f.company} onChange={set('company')} maxLength={150} autoComplete="organization" />
          </label>
          {interests.length > 0 && (
            <label className="wbn-field">
              <span>{t['form.interest']}</span>
              <select value={f.interest} onChange={set('interest')}>
                <option value="">{t['form.interest-pick']}</option>
                {interests.map(x => <option key={x}>{x}</option>)}
              </select>
            </label>
          )}
          <label className="wbn-field wbn-field--wide">
            <span>{t['form.question']}</span>
            <textarea value={f.question} onChange={set('question')} maxLength={1000} rows={2} placeholder={t['form.question-hint']} />
          </label>
          </div>
        </details>
      </>) : (<>
      <div className="wbn-form__grid">
          <label className="wbn-field">
            <span>Họ và tên <b>*</b></span>
            <input ref={nameRef} value={f.name} onChange={set('name')} autoComplete="name" maxLength={150} placeholder="Nguyễn Văn A" aria-invalid={touched && !!errs.name} />
            {show('name')}
          </label>
          <label className="wbn-field">
            <span>Số điện thoại / Zalo <b>*</b></span>
            <input value={f.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="0935 917 677" aria-invalid={touched && !!errs.phone} />
            {show('phone')}
          </label>
          <label className="wbn-field">
            <span>Email</span>
            <input value={f.email} onChange={set('email')} type="email" autoComplete="email" maxLength={200} placeholder="ban@phongtap.vn" aria-invalid={touched && !!errs.email} />
            {show('email')}
          </label>
          <label className="wbn-field">
            <span>Mô hình kinh doanh</span>
            <select value={f.model} onChange={set('model')}>
              <option value="">— Chọn mô hình —</option>
              {BUSINESS_MODELS.map(x => <option key={x}>{x}</option>)}
            </select>
          </label>
        </div>
  
        <details className="wbn-more">
          <summary><ChevronDown aria-hidden="true" /> Thêm thông tin để được tư vấn sát hơn <small>(không bắt buộc)</small></summary>
          <div className="wbn-form__grid">
            <label className="wbn-field"><span>Tên phòng tập / doanh nghiệp</span><input value={f.company} onChange={set('company')} maxLength={150} autoComplete="organization" /></label>
            <label className="wbn-field"><span>Tỉnh / thành phố</span><input value={f.province} onChange={set('province')} maxLength={80} autoComplete="address-level1" /></label>
            <label className="wbn-field"><span>Số lượng cơ sở</span>
              <select value={f.branches} onChange={set('branches')}><option value="">— Chọn —</option>{BRANCH_COUNTS.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="wbn-field"><span>Quy mô hội viên</span>
              <select value={f.members} onChange={set('members')}><option value="">— Chọn —</option>{MEMBER_SIZES.map(x => <option key={x}>{x}</option>)}</select>
            </label>
            <label className="wbn-field wbn-field--wide"><span>Phần mềm đang sử dụng</span><input value={f.software} onChange={set('software')} maxLength={150} placeholder="Excel, sổ sách, phần mềm khác…" /></label>
            <label className="wbn-field wbn-field--wide"><span>Vấn đề cần tư vấn</span><textarea value={f.need} onChange={set('need')} maxLength={1000} rows={3} placeholder="Ví dụ: quản lý gói tập hết hạn, check-in, mở thêm chi nhánh…" /></label>
          </div>
        </details>
  
      </>)}

      <label className="wbn-trap" aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={trap} onChange={e => setTrap(e.target.value)} /></label>

      <label className="wbn-consent">
        <input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />
        {ev
          ? <span>{t['form.consent-a']} <a href="/chinh-sach-rieng-tu/" target="_blank" rel="noopener">{t['form.consent-link']}</a> {t['form.consent-b']} <b>*</b></span>
          : <span>Tôi đồng ý với <a href="/chinh-sach-rieng-tu/" target="_blank" rel="noopener">chính sách bảo mật</a> và cho phép DANAVA dùng thông tin này để xác nhận, gửi link tham gia và tư vấn. <b>*</b></span>}
      </label>
      {show('consent')}
      {ev && (
        <label className="wbn-consent wbn-consent--opt">
          <input type="checkbox" checked={marketing} onChange={e => setMarketing(e.target.checked)} />
          <span>{t['form.marketing']}</span>
        </label>
      )}

      {status.kind === 'error' && <p className="wbn-alert" role="alert">{status.text}{status.full && ` ${t['form.updated']}`}</p>}

      {preview && <p className="wbn-alert wbn-alert--preview" role="note">Xem trước — không gửi</p>}
      <button type="submit" className="s-btn s-btn--primary wbn-submit" disabled={sending || preview} aria-busy={sending}>
        {sending ? <><Loader2 className="wbn-spin" aria-hidden="true" /> {t['form.sending']}</> : waitlist ? t['form.join-waitlist'] : cta}
      </button>
      <p className="wbn-safe"><ShieldCheck aria-hidden="true" /> {ev ? t['form.safe'] : 'Miễn phí · không cần tạo tài khoản · thông tin chỉ dùng để liên hệ về webinar'}</p>
    </form>
  );
}
