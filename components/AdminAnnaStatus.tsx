'use client';
/**
 * Cài đặt website → Theo dõi & tích hợp: khóa API AI (Gemini / Anthropic) và trạng thái ANNA.
 * Khóa lưu mã hoá trên máy chủ (lib/ai-keys.ts); trang này không bao giờ nhận lại giá trị khóa, chỉ 4 ký tự cuối.
 */
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Bot, Eye, EyeOff, KeyRound } from 'lucide-react';
import { can } from '@/lib/permissions';
import { csrfToken } from './adminData';
import { StCard } from './admin/SiteSettings';
import { ask } from './admin/kit';
import { useAdminUser } from './admin/ui';

type KeyStatus = { name: 'GEMINI_API_KEY' | 'ANTHROPIC_API_KEY'; source: 'admin' | 'server' | ''; hint: string; broken: boolean; updatedAt: number; updatedBy: string };
type Msg = { ok: boolean; text: string } | null;

const INFO: Record<KeyStatus['name'], { title: string; use: string; get: string; href: string; placeholder: string }> = {
  GEMINI_API_KEY: { title: 'Google Gemini', use: 'Ưu tiên dùng cho ANNA, dịch tự động EN/JA, tìm kiếm theo nghĩa, soạn bài kho tri thức, trợ lý báo giá phòng gym.', get: 'Google AI Studio → Get API key', href: 'https://aistudio.google.com/apikey', placeholder: 'AQ.… hoặc AIza…' },
  ANTHROPIC_API_KEY: { title: 'Anthropic Claude', use: 'Dự phòng cho ANNA khi không có khóa Gemini.', get: 'Anthropic Console → API keys', href: 'https://console.anthropic.com/settings/keys', placeholder: 'sk-ant-…' }
};

async function api(method: 'GET' | 'PUT' | 'POST', body?: object) {
  const headers: Record<string, string> = {};
  if (method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); headers['Content-Type'] = 'application/json'; }
  const res = await fetch('/api/admin/ai-keys/', { method, headers, cache: 'no-store', body: body ? JSON.stringify(body) : undefined });
  const v = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(v.error || (res.status === 403 ? 'Tài khoản không có quyền.' : 'Không kết nối được máy chủ.'));
  return v;
}

export function AnnaStatus() {
  const role = useAdminUser().role;
  const manage = can(role, 'system.manage');
  const [ready, setReady] = useState<boolean | null>(null);
  const [keys, setKeys] = useState<KeyStatus[] | null>(null);
  const [canStore, setCanStore] = useState(true);
  const [loadErr, setLoadErr] = useState('');

  const checkAnna = useCallback(() => {
    fetch('/api/anna/', { cache: 'no-store' }).then(r => r.json()).then(v => setReady(!!v.ready)).catch(() => setReady(false));
  }, []);
  const apply = (v: { keys?: KeyStatus[]; canStore?: boolean }) => { if (v.keys) setKeys(v.keys); if (typeof v.canStore === 'boolean') setCanStore(v.canStore); };
  useEffect(() => {
    checkAnna();
    api('GET').then(apply).catch(e => setLoadErr(e.message));
  }, [checkAnna]);

  const pill = ready === null ? <span className="st-pill">Đang kiểm tra…</span>
    : ready ? <span className="st-pill is-on">ANNA đang hoạt động</span> : <span className="st-pill is-bad">ANNA chưa hoạt động</span>;

  return (
    <StCard icon={<Bot size={18} />} title="Trợ lý ANNA · khóa API AI" aside={<div role="status" className="st-card__status">{pill}</div>}
      desc="Dán khóa vào đây là dùng được ngay, không cần vào cPanel. Khóa được mã hoá trên máy chủ và không bao giờ hiện lại đầy đủ.">
      {loadErr && <p className="st-msg is-bad">{loadErr}</p>}
      {!canStore && <p className="st-msg is-bad">Máy chủ chưa có khoá mã hoá nên chưa lưu được khóa: thêm biến <code>DANAVA_MAIL_KEY</code> (≥ 16 ký tự) trong cPanel rồi Restart.</p>}
      <div className="st-keys">
        {keys ? keys.map(k => <KeyRow key={k.name} k={k} manage={manage} onSaved={v => { apply(v); checkAnna(); }} />)
          : !loadErr && <p className="st-field__hint">Đang tải…</p>}
      </div>
      <p className="st-note">
        Tùy chọn trên cPanel: <code>DANAVA_AI_MODEL</code> (đổi model), <code>DANAVA_AI_DAILY_LIMIT</code> (mặc định 500 câu/ngày cho cả website).
        Lời chào, câu hỏi gợi ý: <Link className="text-link" href="/admin/chinh-sua/?panel=site">Chỉnh sửa website → Widget ANNA</Link>. Dạy ANNA kiến thức mới: <Link className="text-link" href="/admin/kho-tri-thuc/">Kho tri thức</Link>.
      </p>
    </StCard>
  );
}

function KeyRow({ k, manage, onSaved }: { k: KeyStatus; manage: boolean; onSaved: (v: { keys?: KeyStatus[]; canStore?: boolean }) => void }) {
  const info = INFO[k.name];
  const [value, setValue] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<'' | 'save' | 'test' | 'del'>('');
  const [msg, setMsg] = useState<Msg>(null);

  const run = async (kind: 'save' | 'test' | 'del') => {
    setBusy(kind); setMsg(null);
    try {
      if (kind === 'test') {
        const r = await api('POST', { name: k.name });
        setMsg({ ok: !!r.ok, text: r.message });
      } else {
        const r = await api('PUT', { name: k.name, value: kind === 'del' ? '' : value });
        onSaved(r); setValue(''); setShow(false);
        setMsg(kind === 'del' ? { ok: true, text: 'Đã xoá khóa nhập ở đây.' } : r.test ? { ok: !!r.test.ok, text: 'Đã lưu. ' + r.test.message } : { ok: true, text: 'Đã lưu.' });
      }
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); }
    setBusy('');
  };

  const status = k.source === 'admin' ? <span className="st-pill is-on">Đang dùng · nhập ở đây {k.hint}</span>
    : k.source === 'server' ? <span className="st-pill is-on">Đang dùng · biến cPanel {k.hint}</span>
    : <span className="st-pill">Chưa có khóa</span>;

  return (
    <div className="st-key">
      <div className="st-key__head">
        <span className="st-key__ic" aria-hidden="true"><KeyRound size={16} /></span>
        <div>
          <b>{info.title}</b> <code>{k.name}</code>
          <small>{info.use}</small>
        </div>
        {status}
      </div>
      {k.broken && <p className="st-msg is-bad">Khóa đã lưu không giải mã được (máy chủ đổi khoá mã hoá). Hãy nhập lại.</p>}
      {manage ? (
        <form className="st-key__form" onSubmit={e => { e.preventDefault(); if (value.trim()) run('save'); }}>
          <div className="st-key__input">
            <input type={show ? 'text' : 'password'} value={value} maxLength={300} autoComplete="off" spellCheck={false}
              placeholder={k.source ? `Dán khóa mới để thay (${info.placeholder})` : `Dán khóa ${info.placeholder}`} aria-label={`Khóa ${info.title}`}
              onChange={e => setValue(e.target.value)} />
            <button type="button" className="st-key__eye" onClick={() => setShow(!show)} aria-label={show ? 'Ẩn khóa' : 'Hiện khóa'}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
          </div>
          <button type="submit" className="ax-btn ax-btn--primary ax-btn--sm" disabled={!value.trim() || !!busy}>{busy === 'save' ? 'Đang lưu…' : 'Lưu khóa'}</button>
          {k.source && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm" disabled={!!busy} onClick={() => run('test')}>{busy === 'test' ? 'Đang thử…' : 'Kiểm tra'}</button>}
          {k.source === 'admin' && <button type="button" className="ax-btn ax-btn--secondary ax-btn--sm st-key__del" disabled={!!busy}
            onClick={async () => { if (await ask(`Xoá khóa ${info.title} đã nhập ở đây?`, { body: 'Website sẽ quay lại dùng biến môi trường trên cPanel (nếu có); không có thì tính năng AI tạm dừng.', confirmLabel: 'Xoá khóa' })) run('del'); }}>Xoá</button>}
        </form>
      ) : <p className="st-field__hint">Chỉ Chủ website / Quản trị được nhập khóa.</p>}
      {msg && <p className={`st-msg ${msg.ok ? 'is-on' : 'is-bad'}`} role="status">{msg.text}</p>}
      <small className="st-field__hint">Lấy khóa: <a className="text-link" href={info.href} target="_blank" rel="noopener noreferrer">{info.get} ↗</a></small>
    </div>
  );
}
