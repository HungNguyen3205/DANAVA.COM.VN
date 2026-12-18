'use client';

/**
 * Hồ sơ nhân sự (Quản trị → Thương hiệu → Đội ngũ & nhân sự → tab "Hồ sơ nhân sự"): danh bạ nội bộ toàn bộ thành viên.
 * Số liệu nhanh, sinh nhật sắp tới, bộ lọc, xem dạng bảng hoặc thẻ, ngăn chi tiết có form sửa thông tin nội bộ.
 * Cấp bậc, phòng ban, SĐT, email, trạng thái, ngày sinh: /api/admin/staff-hr/ (bảng staff_hr — không thuộc nội dung website).
 * Ảnh, chức danh, giới thiệu, kỹ năng: nội dung Đội ngũ (draft.staff + khối staff). Danh thiếp: /api/admin/staff-pages/.
 */
import { useEffect, useMemo, useState } from 'react';
import type { SiteData } from '@/lib/content';
import { staffBlockFor } from '@/lib/blocks';
import { personPhoto } from '@/lib/media';
import { cropStyle } from '@/lib/image-crop';
import { groupOf } from '@/lib/team-seed';
import { HR_BIRTHDAY, HR_LEVELS, HR_STATUS, emptyHr, staffHrError, type HrLevel, type HrStatus, type StaffHr, type StaffHrRecord } from '@/lib/staff-hr';
import { csrfToken } from '../adminData';

type Person = SiteData['staff'][number];
type Card = { id: string; hasPage: boolean; published: boolean };
type Check = { key: string; label: string; ok: boolean };
type Row = {
  p: Person; i: number; internal: boolean; photo: string; level: HrLevel; dept: string; phone: string; email: string;
  birthday: string; status: HrStatus; code: string; hr: StaffHrRecord | undefined;
  checks: Check[]; score: number; missing: Check[]; skills: string[]; projects: number; years: string; intro: string;
};

const LEVEL_CLS: Record<HrLevel, string> = { 'lanh-dao': 'is-lead', 'co-van': 'is-advisor', 'quan-ly': 'is-manager', 'nhan-vien': 'is-staff', ctv: 'is-ctv' };
const LEVELS = Object.keys(HR_LEVELS) as HrLevel[];
/** Chưa có cấp bậc nội bộ → đoán theo hàng trên trang Đội ngũ */
const levelFromGroup = (p: Person): HrLevel => ({ 'lanh-dao': 'lanh-dao', 'co-van': 'co-van', 'quan-ly': 'quan-ly', 'chuyen-vien': 'nhan-vien' } as const)[p.group || groupOf({ id: p.id, role: p.role })];
const initials = (name: string) => name.trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() || '?';
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const tel = (s: string) => `tel:${s.replace(/[^0-9+]/g, '')}`;

/** Số ngày tới sinh nhật kế tiếp (0 = hôm nay); ngày sinh dạng dd/mm */
function daysToBirthday(b: string, now = new Date()) {
  const m = /^(\d{2})\/(\d{2})$/.exec(b);
  if (!m) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), +m[2] - 1, +m[1]);
  if (next < today) next = new Date(now.getFullYear() + 1, +m[2] - 1, +m[1]);
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
}

async function getJson<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: 'no-store' });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || 'Không tải được dữ liệu nhân sự.');
  return v as T;
}

function Ring({ value, size = 52, children }: { value: number; size?: number; children: React.ReactNode }) {
  const r = size / 2 - 3, c = 2 * Math.PI * r;
  const tone = value >= 1 ? 'is-full' : value >= .6 ? 'is-mid' : 'is-low';
  return (
    <span className={`nsd-ring ${tone}`} style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} className="nsd-ring__bg" />
        <circle cx={size / 2} cy={size / 2} r={r} className="nsd-ring__fg" strokeDasharray={c} strokeDashoffset={c * (1 - value)} />
      </svg>
      <span className="nsd-ring__in">{children}</span>
    </span>
  );
}

function Avatar({ row, size = 44 }: { row: Row; size?: number }) {
  return (
    <Ring value={row.score} size={size + 8}>
      <span className={`nsd-ava ${LEVEL_CLS[row.level]}`} style={{ width: size, height: size }}>
        {row.photo ? <img src={row.photo} alt="" style={cropStyle(row.p.crop)} /> : initials(row.p.name)}
      </span>
    </Ring>
  );
}

/** Form thông tin nội bộ trong ngăn chi tiết */
function HrForm({ row, onSaved }: { row: Row; onSaved: (rec: StaffHrRecord) => void }) {
  const [f, setF] = useState<StaffHr & { birthday: string }>(() => ({
    ...emptyHr(), ...(row.hr || {}), level: row.level, dept: row.dept, phone: row.phone, email: row.email, status: row.status, code: row.code, birthday: row.birthday,
  }));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (patch: Partial<typeof f>) => { setF({ ...f, ...patch }); setMsg(null); };
  async function save() {
    const { birthday, ...hr } = f;
    if (row.internal) { hr.name = row.p.name; hr.role = row.p.role; }
    const problem = staffHrError(hr) || (birthday && !HR_BIRTHDAY.test(birthday) ? 'Ngày sinh dạng ngày/tháng, ví dụ 08/06.' : '');
    if (problem) { setMsg({ ok: false, text: problem }); return; }
    setBusy(true);
    try {
      const r = await fetch('/api/admin/staff-hr/', { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ id: row.p.id, hr, birthday }) });
      const v = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(v.error || 'Không lưu được.');
      onSaved({ ...hr, id: row.p.id, birthday, updatedAt: v.updatedAt, updatedBy: v.updatedBy });
      setMsg({ ok: true, text: 'Đã lưu hồ sơ nội bộ.' });
    } catch (e) { setMsg({ ok: false, text: (e as Error).message }); } finally { setBusy(false); }
  }
  return (
    <form className="nsd-form" onSubmit={e => { e.preventDefault(); void save(); }}>
      <label>Cấp bậc<select value={f.level} onChange={e => set({ level: e.target.value as HrLevel })}>{LEVELS.map(l => <option key={l} value={l}>{HR_LEVELS[l]}</option>)}</select></label>
      <label>Trạng thái<select value={f.status} onChange={e => set({ status: e.target.value as HrStatus })}>{(Object.keys(HR_STATUS) as HrStatus[]).map(s => <option key={s} value={s}>{HR_STATUS[s]}</option>)}</select></label>
      <label>Phòng ban<input value={f.dept} maxLength={80} onChange={e => set({ dept: e.target.value })} placeholder="Kỹ thuật" /></label>
      <label>Mã nhân viên<input value={f.code} maxLength={30} onChange={e => set({ code: e.target.value })} placeholder="DNV-001" /></label>
      <label>Số điện thoại<input value={f.phone} maxLength={20} inputMode="tel" onChange={e => set({ phone: e.target.value })} placeholder="09xx xxx xxx" /></label>
      <label>Sinh nhật<input value={f.birthday} maxLength={5} onChange={e => set({ birthday: e.target.value })} placeholder="dd/mm" /></label>
      <label className="nsd-form__wide">Email<input type="email" value={f.email} maxLength={150} onChange={e => set({ email: e.target.value })} placeholder="ten@gmail.com" /></label>
      <div className="nsd-form__foot">
        <button type="submit" className="nsd-btn" disabled={busy}>{busy ? 'Đang lưu…' : 'Lưu hồ sơ nội bộ'}</button>
        {msg && <span className={msg.ok ? 'nsd-ok' : 'nsd-miss'}>{msg.text}</span>}
      </div>
      <p className="nsd-note">Chỉ hiện trong trang quản trị, không đưa lên website.{row.hr?.updatedBy ? ` Sửa lần cuối: ${row.hr.updatedBy}.` : ''}</p>
    </form>
  );
}

export function StaffDirectory({ draft, setDraft, onEdit }: { draft: SiteData; setDraft: (d: SiteData) => void; onEdit: (id: string) => void }) {
  const [hr, setHr] = useState<Record<string, StaffHrRecord> | null>(null);
  const [manage, setManage] = useState(false);
  const [cards, setCards] = useState<Record<string, Card> | null>(null);
  const [loadError, setLoadError] = useState('');
  const [q, setQ] = useState('');
  const [level, setLevel] = useState<'' | HrLevel>('');
  const [status, setStatus] = useState<'' | HrStatus>('');
  const [profile, setProfile] = useState<'' | 'full' | 'missing'>('');
  const [dept, setDept] = useState('');
  const [view, setView] = useState<'table' | 'cards'>('table');
  const [open, setOpen] = useState('');

  // Màn hình hẹp (điện thoại) → mặc định dạng thẻ; bảng vẫn chọn được và cuộn ngang
  useEffect(() => { if (window.matchMedia('(max-width: 720px)').matches) setView('cards'); }, []);

  useEffect(() => {
    let live = true;
    getJson<{ manage: boolean; records: StaffHrRecord[] }>('/api/admin/staff-hr/')
      .then(v => { if (live) { setManage(v.manage); setHr(Object.fromEntries(v.records.map(r => [r.id, r]))); } })
      .catch((e: Error) => { if (live) { setHr({}); setLoadError(e.message); } });
    getJson<{ members: Card[] }>('/api/admin/staff-pages/')
      .then(v => { if (live) setCards(Object.fromEntries(v.members.map(m => [m.id, m]))); })
      .catch(() => { if (live) setCards({}); });
    return () => { live = false; };
  }, []);

  const rows: Row[] = useMemo(() => {
    // Người trên trang Đội ngũ + người chỉ có trong hồ sơ nội bộ (có họ tên, chưa có trên website)
    const people: { p: Person; internal: boolean }[] = [
      ...draft.staff.map(p => ({ p, internal: false })),
      ...Object.values(hr || {}).filter(r => r.name && !draft.staff.some(p => p.id === r.id))
        .map(r => ({ p: { id: r.id, name: r.name as string, role: r.role || '', visible: false } as Person, internal: true })),
    ];
    return people.map(({ p, internal }, i) => {
      const b = internal ? null : staffBlockFor(draft, p);
      const h = hr?.[p.id];
      const photo = internal ? '' : personPhoto(p);
      const skills = b ? [...new Set([...b.skillGroups.flatMap(g => g.skills), ...b.expertise])].filter(Boolean) : [];
      const dept = (h?.dept || (b ? b.profileDepartmentName || b.departmentName : '')).trim();
      const phone = (h?.phone || p.phone || '').trim(), email = (h?.email || p.email || '').trim();
      const intro = b ? (b.intro || b.bio).trim() : '';
      const checks: Check[] = [
        { key: 'photo', label: 'Ảnh chân dung', ok: !!photo },
        { key: 'role', label: 'Chức danh', ok: !!p.role.trim() && p.role.trim() !== 'Chức danh' },
        { key: 'phone', label: 'Số điện thoại', ok: !!phone },
        { key: 'email', label: 'Email', ok: !!email },
        { key: 'dept', label: 'Phòng ban', ok: !!dept },
        { key: 'birthday', label: 'Sinh nhật', ok: !!h?.birthday },
        { key: 'intro', label: 'Giới thiệu', ok: !!intro },
        { key: 'skills', label: 'Chuyên môn / kỹ năng', ok: skills.length > 0 },
        { key: 'card', label: 'Danh thiếp đã xuất bản', ok: !!cards?.[p.id]?.published },
      ];
      const missing = checks.filter(c => !c.ok);
      return {
        p, i, internal, photo, level: h?.level || levelFromGroup(p), dept, phone, email, birthday: h?.birthday || '',
        status: h?.status || 'dang-lam', code: h?.code || '', hr: h, checks, score: (checks.length - missing.length) / checks.length, missing,
        skills, projects: b ? b.projectRoles.length : 0, years: b ? b.experienceYears : '', intro,
      };
    });
  }, [draft, hr, cards]);

  const depts = useMemo(() => [...new Set(rows.map(r => r.dept).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi')), [rows]);
  const list = rows.filter(r => {
    if (level && r.level !== level) return false;
    if (status && r.status !== status) return false;
    if (profile && (profile === 'full') !== (r.missing.length === 0)) return false;
    if (dept && r.dept !== dept) return false;
    if (q.trim()) {
      const hay = fold([r.p.name, r.p.role, r.p.id, r.code, r.phone, r.email, r.dept].join(' '));
      if (!hay.includes(fold(q.trim()))) return false;
    }
    return true;
  });

  const now = new Date();
  const upcoming = rows.filter(r => r.status !== 'nghi-viec').map(r => ({ r, d: daysToBirthday(r.birthday, now) }))
    .filter((x): x is { r: Row; d: number } => x.d !== null).sort((a, b) => a.d - b.d).slice(0, 5);
  const thisMonth = rows.filter(r => r.birthday && +r.birthday.slice(3) === now.getMonth() + 1).length;
  const full = rows.filter(r => r.missing.length === 0).length;
  const avg = rows.length ? Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length * 100) : 0;
  const working = rows.filter(r => r.status === 'dang-lam').length;
  const setVisible = (id: string, visible: boolean) => setDraft({ ...draft, staff: draft.staff.map(x => (x.id === id ? { ...x, visible } : x)) });
  const reset = () => { setQ(''); setLevel(''); setStatus(''); setProfile(''); setDept(''); };
  const filtered = !!(q || level || status || profile || dept);
  const current = rows.find(r => r.p.id === open);
  const loading = hr === null;

  return (
    <section className="nsd">
      {/* Đầu trang */}
      <header className="nsd-hero">
        <div className="nsd-hero__txt">
          <span className="nsd-kicker">Nhân sự nội bộ</span>
          <h2>Hồ sơ nhân sự</h2>
          <p>Danh bạ nội bộ DANAVA — ban lãnh đạo, cố vấn, quản lý, nhân viên và cộng tác viên: liên hệ, sinh nhật, trạng thái và mức hoàn thiện hồ sơ.</p>
        </div>
        <div className="nsd-hero__faces" aria-hidden="true">
          {rows.filter(r => r.photo).slice(0, 6).map((r, k) => <span key={r.p.id} style={{ zIndex: 10 - k }}><img src={r.photo} alt="" style={cropStyle(r.p.crop)} /></span>)}
          {rows.length > 6 && <em>+{rows.length - 6}</em>}
        </div>
      </header>

      {/* Số liệu nhanh */}
      <div className="nsd-stats">
        <div className="nsd-stat is-navy">
          <span className="nsd-stat__ic" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2" /><path d="M3.5 19c.8-3 3-4.6 5.5-4.6s4.7 1.6 5.5 4.6M16 5.2a3 3 0 0 1 0 5.6M17.5 14.6c1.6.5 2.7 2 3 4.4" /></svg></span>
          <div><b>{rows.length}</b><span>Nhân sự</span><small>{LEVELS.filter(l => rows.some(r => r.level === l)).map(l => `${rows.filter(r => r.level === l).length} ${HR_LEVELS[l].replace(/ \(CTV\)/, '').toLowerCase()}`).join(' · ')}</small></div>
        </div>
        <div className="nsd-stat is-green">
          <span className="nsd-stat__ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="17" height="12" rx="2.5" /><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3.5 12.5h17" /></svg></span>
          <div><b>{working}</b><span>Đang làm việc</span><small>{draft.staff.filter(p => p.visible).length} người công khai trên website</small></div>
        </div>
        <div className="nsd-stat is-ring">
          <Ring value={avg / 100} size={52}><svg viewBox="0 0 24 24" className="nsd-stat__tick" aria-hidden="true"><path d="m6 12.5 4 4 8-9" /></svg></Ring>
          <div><b>{avg}%</b><span>Hồ sơ hoàn thiện</span><small>{full}/{rows.length} người đủ hồ sơ</small></div>
        </div>
        <div className="nsd-stat is-warm">
          <span className="nsd-stat__ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 20h16M5 20v-6.5A1.5 1.5 0 0 1 6.5 12h11a1.5 1.5 0 0 1 1.5 1.5V20M5 16c1.2 1 2.4 1 3.5 0s2.4-1 3.5 0 2.4 1 3.5 0 2.3-1 3.5 0M12 12V9M12 6.5c-.9-.8-.9-1.9 0-3 .9 1.1.9 2.2 0 3Z" /></svg></span>
          <div><b>{loading ? '…' : thisMonth}</b><span>Sinh nhật tháng {now.getMonth() + 1}</span><small>{upcoming[0] ? (upcoming[0].d === 0 ? `Hôm nay: ${upcoming[0].r.p.name} 🎉` : `Gần nhất: ${upcoming[0].r.p.name} · còn ${upcoming[0].d} ngày`) : 'Chưa nhập ngày sinh'}</small></div>
        </div>
      </div>

      {/* Sinh nhật sắp tới */}
      {upcoming.length > 0 && (
        <div className="nsd-bday">
          <span className="nsd-bday__t">🎂 Sinh nhật sắp tới</span>
          <div className="nsd-bday__list">
          {upcoming.map(({ r, d }) => (
            <button type="button" key={r.p.id} className={`nsd-bday__it${d === 0 ? ' is-today' : ''}`} onClick={() => setOpen(r.p.id)}>
              <span className={`nsd-ava nsd-ava--sm ${LEVEL_CLS[r.level]}`}>{r.photo ? <img src={r.photo} alt="" style={cropStyle(r.p.crop)} /> : initials(r.p.name)}</span>
              <span><b>{r.p.name}</b><small>{r.birthday} · {d === 0 ? 'hôm nay' : d === 1 ? 'ngày mai' : `còn ${d} ngày`}</small></span>
            </button>
          ))}
          </div>
        </div>
      )}
      {loadError && <p className="nsd-note nsd-note--warn">Chưa tải được hồ sơ nội bộ ({loadError}). Liên hệ và sinh nhật đang lấy tạm từ trang Đội ngũ.</p>}

      {/* Bộ lọc */}
      <div className="nsd-filter">
        <label className="nsd-search">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm tên, SĐT, email, mã NV…" aria-label="Tìm nhân sự" />
        </label>
        <select value={level} onChange={e => setLevel(e.target.value as '' | HrLevel)} aria-label="Cấp bậc">
          <option value="">Mọi cấp bậc</option>
          {LEVELS.map(l => <option key={l} value={l}>{HR_LEVELS[l]}</option>)}
        </select>
        <select value={status} onChange={e => setStatus(e.target.value as '' | HrStatus)} aria-label="Trạng thái">
          <option value="">Mọi trạng thái</option>
          {(Object.keys(HR_STATUS) as HrStatus[]).map(s => <option key={s} value={s}>{HR_STATUS[s]}</option>)}
        </select>
        <select value={profile} onChange={e => setProfile(e.target.value as '' | 'full' | 'missing')} aria-label="Hồ sơ">
          <option value="">Mọi hồ sơ</option><option value="full">Đủ hồ sơ</option><option value="missing">Thiếu hồ sơ</option>
        </select>
        <select value={dept} onChange={e => setDept(e.target.value)} aria-label="Phòng ban">
          <option value="">Mọi phòng ban</option>
          {depts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <div className="nsd-view" role="group" aria-label="Kiểu xem">
          <button type="button" className={view === 'table' ? 'is-on' : ''} onClick={() => setView('table')} aria-pressed={view === 'table'}>☰ Bảng</button>
          <button type="button" className={view === 'cards' ? 'is-on' : ''} onClick={() => setView('cards')} aria-pressed={view === 'cards'}>▦ Thẻ</button>
        </div>
      </div>
      <p className="nsd-count">{list.length === rows.length ? `${rows.length} nhân sự` : `${list.length}/${rows.length} nhân sự khớp bộ lọc`}{filtered && <button type="button" onClick={reset}>Xoá lọc</button>}
        <span className="nsd-legend"><i className="nsd-flag is-pub" aria-hidden="true" /> Công khai trên website <i className="nsd-flag is-int" aria-hidden="true" /> Chỉ nội bộ</span></p>

      {list.length === 0 ? (
        <div className="nsd-empty"><b>Không có ai khớp bộ lọc.</b><button type="button" onClick={reset}>Xoá lọc</button></div>
      ) : view === 'table' ? (
        <div className="nsd-table-wrap">
          <table className="nsd-table">
            <thead><tr><th>#</th><th>Nhân sự</th><th>Cấp bậc · Phòng ban</th><th>Liên hệ</th><th>Sinh nhật</th><th>Trạng thái</th><th aria-label="Thao tác" /></tr></thead>
            <tbody>
              {list.map(r => (
                <tr key={r.p.id} className={r.status === 'nghi-viec' ? 'is-hidden' : ''}>
                  <td className="nsd-no">{r.i + 1}</td>
                  <td>
                    <button type="button" className="nsd-who" onClick={() => setOpen(r.p.id)}>
                      <span className="nsd-who__ava">
                        <Avatar row={r} />
                        {r.internal ? <i className="nsd-flag is-int" title="Nội bộ: không hiện trên website"><span className="ax-sr">Nội bộ</span></i>
                          : r.p.visible && <i className="nsd-flag is-pub" title="Công khai trên website"><span className="ax-sr">Công khai</span></i>}
                      </span>
                      <span className="nsd-who__txt">
                        <b>{r.p.name}</b>
                        <small>{[r.code, r.p.role].filter(Boolean).join(' · ') || '—'}</small>
                      </span>
                    </button>
                  </td>
                  <td><div className="nsd-pos"><span className={`nsd-pill ${LEVEL_CLS[r.level]}`}>{HR_LEVELS[r.level]}</span><span className="nsd-dept">{r.dept || <span className="nsd-dim">Chưa có phòng ban</span>}</span></div></td>
                  <td><div className="nsd-contact">
                    {r.phone ? <a href={tel(r.phone)}>{r.phone}</a> : <span className="nsd-dim">Chưa có SĐT</span>}
                    {r.email ? <a href={`mailto:${r.email}`} title={r.email}>{r.email}</a> : <span className="nsd-dim">Chưa có email</span>}
                  </div></td>
                  <td>{r.birthday ? <span className={`nsd-bd${+r.birthday.slice(3) === now.getMonth() + 1 ? ' is-month' : ''}`}>{r.birthday}</span> : <span className="nsd-dim">—</span>}</td>
                  <td><div className="nsd-st">
                    <span className={`nsd-state is-${r.status}`}>{HR_STATUS[r.status]}</span>
                    {r.missing.length ? <span className="nsd-miss" title={`Còn thiếu: ${r.missing.map(m => m.label).join(', ')}`}>Thiếu {r.missing.length} mục</span> : <span className="nsd-ok">Đủ hồ sơ</span>}
                  </div></td>
                  <td className="nsd-acts">
                    {!r.internal && (
                      <a href={`/admin/ho-so-nang-luc/?id=${encodeURIComponent(r.p.id)}`} title="Danh thiếp / hồ sơ năng lực" aria-label={`Danh thiếp của ${r.p.name}`}>
                        <svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6.5 16c.6-1.4 1.5-2 2.5-2s1.9.6 2.5 2M14 10h4M14 13h3" /></svg>
                      </a>
                    )}
                    <button type="button" title="Sửa hồ sơ" aria-label={`Sửa ${r.p.name}`} onClick={() => setOpen(r.p.id)}>
                      <svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" /></svg>
                    </button>
                    {!r.internal && r.p.visible && (
                      <a href={`/doi-ngu/${r.p.id}/`} target="_blank" rel="noreferrer" title="Xem trang công khai" aria-label={`Trang công khai của ${r.p.name}`}>
                        <svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></svg>
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="nsd-cards">
          {list.map(r => (
            <article key={r.p.id} className={`nsd-card ${LEVEL_CLS[r.level]}${r.status === 'nghi-viec' ? ' is-hidden' : ''}`}>
              <div className="nsd-card__band"><span>{HR_LEVELS[r.level]}</span><em>{r.code || `#${String(r.i + 1).padStart(2, '0')}`}</em></div>
              <button type="button" className="nsd-card__face" onClick={() => setOpen(r.p.id)} aria-label={`Mở hồ sơ ${r.p.name}`}><Avatar row={r} size={76} /></button>
              <h3>{r.p.name}</h3>
              <p className="nsd-card__role">{r.p.role || '—'}</p>
              <p className="nsd-card__dept">{r.dept || 'Chưa có phòng ban'}</p>
              <ul className="nsd-card__info">
                <li><span>SĐT</span>{r.phone ? <a href={tel(r.phone)}>{r.phone}</a> : <i>—</i>}</li>
                <li><span>Email</span><b title={r.email}>{r.email || <i>—</i>}</b></li>
                <li><span>Sinh nhật</span>{r.birthday || <i>—</i>}</li>
              </ul>
              <div className="nsd-card__foot">
                {r.missing.length ? <span className="nsd-miss">Thiếu {r.missing.length} mục</span> : <span className="nsd-ok">Đủ hồ sơ</span>}
                <span className={`nsd-state is-${r.status}`}>{HR_STATUS[r.status]}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Ngăn chi tiết */}
      {current && (
        <div className="nsd-drawer" role="dialog" aria-modal="true" aria-label={`Hồ sơ ${current.p.name}`} onKeyDown={e => { if (e.key === 'Escape') setOpen(''); }}>
          <button type="button" className="nsd-drawer__bg" aria-label="Đóng" onClick={() => setOpen('')} />
          <aside className={`nsd-drawer__panel ${LEVEL_CLS[current.level]}`}>
            <button type="button" className="nsd-drawer__x" onClick={() => setOpen('')} aria-label="Đóng" autoFocus>✕</button>
            <div className="nsd-drawer__head">
              <Avatar row={current} size={96} />
              <h3>{current.p.name}</h3>
              <p>{current.p.role}</p>
              <div className="nsd-drawer__tags">
                <span className={`nsd-pill ${LEVEL_CLS[current.level]}`}>{HR_LEVELS[current.level]}</span>
                {current.dept && <span className="nsd-pill">{current.dept}</span>}
                {current.internal && <span className="nsd-pill">Nội bộ</span>}
              </div>
            </div>
            <div className="nsd-drawer__body">
              <div className="nsd-drawer__nums">
                <div><b>{Math.round(current.score * 100)}%</b><span>hồ sơ</span></div>
                <div><b>{current.projects}</b><span>dự án</span></div>
                <div><b>{current.years.replace(/\s*(năm\s*)?kinh nghiệm\s*$/i, '').replace(/\s*năm$/i, '') || '—'}</b><span>năm kinh nghiệm</span></div>
              </div>
              <h4>Liên hệ</h4>
              <ul className="nsd-drawer__list">
                <li><span>Điện thoại</span>{current.phone ? <a href={tel(current.phone)}>{current.phone}</a> : '—'}</li>
                <li><span>Email</span>{current.email ? <a href={`mailto:${current.email}`}>{current.email}</a> : '—'}</li>
                <li><span>Sinh nhật</span>{current.birthday || '—'}</li>
                <li><span>Trạng thái</span><span className={`nsd-state is-${current.status}`}>{HR_STATUS[current.status]}</span></li>
              </ul>
              {current.intro && <><h4>Giới thiệu</h4><p className="nsd-drawer__intro">{current.intro}</p></>}
              {current.skills.length > 0 && <><h4>Chuyên môn</h4><div className="nsd-drawer__skills">{current.skills.slice(0, 14).map(s => <span key={s}>{s}</span>)}</div></>}
              <h4>Mức hoàn thiện hồ sơ</h4>
              <ul className="nsd-checks">{current.checks.map(c => <li key={c.key} className={c.ok ? 'is-ok' : ''}>{c.ok ? '✓' : '○'} {c.label}</li>)}</ul>
              {manage && !loadError && <><h4>Sửa thông tin nội bộ</h4><HrForm key={current.p.id} row={current} onSaved={rec => setHr(h => ({ ...(h || {}), [rec.id]: rec }))} /></>}
              {!current.internal && (
                <>
                  <label className="nsd-switch">
                    <input type="checkbox" checked={current.p.visible} onChange={e => setVisible(current.p.id, e.target.checked)} />
                    <span />{current.p.visible ? 'Đang hiện trên trang Đội ngũ' : 'Đang ẩn khỏi trang Đội ngũ'}
                  </label>
                  <p className="nsd-note">Bật/tắt hiển thị được lưu cùng nội dung website khi bấm Lưu nháp hoặc Xuất bản.</p>
                </>
              )}
            </div>
            {!current.internal && (
              <div className="nsd-drawer__acts">
                <button type="button" className="nsd-btn" onClick={() => onEdit(current.p.id)}>Sửa ảnh & chức danh</button>
                <a className="nsd-btn nsd-btn--ghost" href={`/admin/ho-so-nang-luc/?id=${encodeURIComponent(current.p.id)}`}>Danh thiếp</a>
                {current.p.visible && <a className="nsd-btn nsd-btn--ghost" href={`/doi-ngu/${current.p.id}/`} target="_blank" rel="noreferrer">Trang công khai ↗</a>}
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
