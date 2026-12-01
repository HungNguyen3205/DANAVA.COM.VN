'use client';
/**
 * Admin → Hồ sơ năng lực: mỗi thành viên tự soạn trang /doi-ngu/<mã>/ từ 6 khung mẫu (lib/staff-page.ts).
 * Trái: danh sách khung (thêm, sửa, ẩn, nhân bản, di chuyển, xóa) + bảng chỉnh khung đang chọn (nội dung / bố cục).
 * Phải: bản xem trước giống hệt website (components/site/ProfileCanvas.tsx); bấm vào khung để chọn.
 * Quản trị/biên tập soạn được mọi hồ sơ; tài khoản Nhân viên chỉ thấy hồ sơ gắn với mình (API kiểm tra lại).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter, AlignLeft, IdCard, AlignRight, ArrowDown, ArrowUp, BarChart3, Code2, Copy, FileUp, ExternalLink, Eye, EyeOff, LayoutGrid, Monitor,
  Phone, Plus, RotateCcw, Smartphone, Sparkles, Star, Trash2, Type, User, X
} from 'lucide-react';
import ProfileCanvas from '../site/ProfileCanvas';
import BusinessCard from '../site/BusinessCard';
import type { TeamCard } from '@/lib/team-card';
import { CONTACT } from '@/lib/company';
import MediaPicker, { LibraryButton, uploadMedia } from '../MediaPicker';
import { CropButton, FRAMES } from './ImageCrop';
import { cropStyle } from '@/lib/image-crop';
import { csrfToken, timeAgo } from '../adminData';
import { Empty, ErrorBox, Loading } from './ui';
import { ask } from './kit';
import {
  ALIGNS, HTML_MAX, SPANS, TEMPLATES, TONES, item, newBlock, templateOf,
  type BlockType, type ProfileBlock, type ProfileItem, type StaffPage, type Template
} from '@/lib/staff-page';

type Member = { id: string; name: string; role: string; visible: boolean; photo: string; crop?: string; birthday?: string; phone?: string; email?: string; hasPage?: boolean; published?: boolean; updatedAt?: number; updatedBy?: string };
type Loaded = { member: Member; page: StaffPage; published: boolean; updatedAt: number; updatedBy: string; isDefault: boolean; card: TeamCard };

const ICONS: Record<string, typeof User> = { user: User, text: Type, chart: BarChart3, star: Star, grid: LayoutGrid, phone: Phone, code: Code2 };
const ALIGN_ICON = { left: AlignLeft, center: AlignCenter, right: AlignRight } as const;
const TONE_SWATCH: Record<string, string> = {
  white: '#fff', soft: '#eef2fa', navy: 'linear-gradient(135deg,#3a58c4,#13244f)', orange: 'linear-gradient(135deg,#ffbf3f,#f2850e)',
  gradient: 'radial-gradient(circle at 100% 0,#53a5db55,transparent 60%),radial-gradient(circle at 0 100%,#f5ae1b55,transparent 60%),#fff'
};

async function call<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.method && init.method !== 'GET') { headers['x-csrf-token'] = await csrfToken(); if (init.body) headers['Content-Type'] = 'application/json'; }
  const r = await fetch(url, { cache: 'no-store', ...init, headers });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || (r.status === 401 ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại.' : r.status === 403 ? 'Bạn không có quyền thực hiện thao tác này.' : 'Không kết nối được máy chủ.'));
  return v as T;
}

const blockTitle = (b: ProfileBlock) => b.heading || b.kicker || (b.items[0]?.title ?? '') || 'Chưa có tiêu đề';

export default function ProfileBuilder() {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [manage, setManage] = useState(false);
  const [error, setError] = useState('');
  const [id, setId] = useState('');
  const loadMembers = useCallback(() => {
    setError('');
    call<{ manage: boolean; mine: string; members: Member[] }>('/api/admin/staff-pages/').then(v => {
      setMembers(v.members); setManage(v.manage);
      const fromUrl = new URLSearchParams(location.search).get('id') || '';
      setId(cur => cur || (v.members.some(m => m.id === fromUrl) ? fromUrl : v.mine && v.members.some(m => m.id === v.mine) ? v.mine : v.members.length === 1 ? v.members[0].id : ''));
    }).catch(e => setError(e.message));
  }, []);
  useEffect(loadMembers, [loadMembers]);

  function open(next: string) {
    setId(next);
    const u = new URL(location.href);
    if (next) u.searchParams.set('id', next); else u.searchParams.delete('id');
    history.replaceState(null, '', u);
  }

  if (error) return <ErrorBox retry={loadMembers}>{error}</ErrorBox>;
  if (!members) return <Loading />;
  if (!members.length) return (
    <Empty>
      Tài khoản của bạn chưa được gắn với thành viên nào trong Đội ngũ. Nhờ quản trị viên vào <b>Hệ thống → Tài khoản & quyền</b> và chọn hồ sơ cho tài khoản này.
    </Empty>
  );
  if (!id) return <MemberGrid members={members} manage={manage} onOpen={open} />;
  return <Editor key={id} id={id} canSwitch={members.length > 1} onBack={() => { open(''); loadMembers(); }} />;
}

/* ================================================================ Danh sách thành viên */
function MemberGrid({ members, manage, onOpen }: { members: Member[]; manage: boolean; onOpen: (id: string) => void }) {
  return (
    <div className="blk-stack">
      <section className="admin-panel nlb-intro">
        <div>
          <h2>Hồ sơ năng lực đội ngũ</h2>
          <p className="field-note">
            Mỗi thành viên có một trang hồ sơ riêng tại <code>/doi-ngu/&lt;mã&gt;/</code> để gửi khách hàng: sao chép link, quét mã QR hoặc lưu PDF.
            {manage && <> Thêm người, ẩn/hiện, thứ tự, chức danh và ảnh trên trang Đội ngũ: <a href="/admin/thuong-hieu/?tab=doi-ngu">Đội ngũ & nhân sự</a>. Tạo tài khoản <b>Nhân viên</b> ở <a href="/admin/tai-khoan/">Tài khoản & quyền</a> và gắn với từng người để họ tự đăng nhập điền hồ sơ.</>}
          </p>
        </div>
      </section>
      <div className="nlb-members">
        {members.map(m => (
          <button key={m.id} type="button" className="nlb-member" onClick={() => onOpen(m.id)}>
            {m.photo ? <img src={m.photo} alt="" style={cropStyle(m.crop)} /> : <span className="nlb-member__ph">{m.name.replace(/^(dr|mr|ms)\.?\s+/i, '').slice(0, 1)}</span>}
            <b>{m.name}</b>
            <small>{m.role}</small>
            {m.birthday && <small className="nlb-member__bday">🎂 Sinh nhật {m.birthday}</small>}
            <span className={`badge ${m.published ? 'green' : ''}`}>{m.published ? 'Bản tự soạn' : m.hasPage ? 'Nháp (đang hiện tự động)' : 'Hồ sơ tự động'}</span>
            {!m.photo && <span className="badge nlb-nophoto">Chưa có ảnh đại diện</span>}
            {!!m.updatedAt && <small className="nlb-member__time">Sửa {timeAgo(m.updatedAt)}{m.updatedBy ? ` · ${m.updatedBy}` : ''}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ================================================================ Trình soạn một hồ sơ */
function Editor({ id, canSwitch, onBack }: { id: string; canSwitch: boolean; onBack: () => void }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [page, setPage] = useState<StaffPage>({ blocks: [] });
  const [published, setPublished] = useState(false);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [sel, setSel] = useState('');
  const [tab, setTab] = useState<'noi-dung' | 'bo-cuc'>('noi-dung');
  const [adding, setAdding] = useState(false);
  const [device, setDevice] = useState<'desktop' | 'phone'>('desktop');
  // Danh thiếp: một khung thông tin dùng chung (liên hệ, giới thiệu, chuyên môn, sinh nhật) — lưu cùng một nút
  type CardForm = { phone: string; email: string; bio: string; skills: string; birthday: string };
  const [form, setForm] = useState<CardForm>({ phone: '', email: '', bio: '', skills: '', birthday: '' });
  const [form0, setForm0] = useState<CardForm>(form);

  const load = useCallback(() => {
    setError('');
    call<Loaded>(`/api/admin/staff-pages/?id=${encodeURIComponent(id)}`).then(v => {
      const page = { ...v.page, layout: v.page.layout || (v.isDefault ? 'card' as const : 'blocks' as const), website: v.page.website || '' };
      setLoaded({ ...v, page }); setPage(page); setPublished(v.published); setSel(v.page.blocks[0]?.id || '');
      const f = { phone: v.member.phone || '', email: v.member.email || '', bio: v.card.bio || '', skills: (v.card.skills || []).join('\n'), birthday: v.member.birthday || '' };
      setForm(f); setForm0(f);
    }).catch(e => setError(e.message));
  }, [id]);
  useEffect(load, [load]);

  const formDirty = JSON.stringify(form) !== JSON.stringify(form0);
  const pageDirty = !!loaded && (loaded.isDefault || JSON.stringify(page) !== JSON.stringify(loaded.page) || published !== loaded.published);
  const dirty = !!loaded && (page.layout === 'card' ? formDirty || pageDirty : pageDirty);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) e.preventDefault(); };
    addEventListener('beforeunload', warn);
    return () => removeEventListener('beforeunload', warn);
  }, [dirty]);

  const url = useMemo(() => (typeof location === 'undefined' ? '' : `${location.origin}/doi-ngu/${id}/`), [id]);
  if (error) return <ErrorBox retry={load}>{error}</ErrorBox>;
  if (!loaded) return <Loading />;

  const blocks = page.blocks;
  const index = blocks.findIndex(b => b.id === sel);
  const current = index >= 0 ? blocks[index] : null;
  const setBlocks = (next: ProfileBlock[]) => setPage({ ...page, blocks: next });
  const patch = (bid: string, v: Partial<ProfileBlock>) => setBlocks(blocks.map(b => (b.id === bid ? { ...b, ...v } : b)));
  function move(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= blocks.length) return;
    const next = [...blocks];
    [next[i], next[j]] = [next[j], next[i]];
    setBlocks(next);
  }
  function add(type: BlockType) {
    const b = newBlock(type);
    const at = index >= 0 ? index + 1 : blocks.length;
    setBlocks([...blocks.slice(0, at), b, ...blocks.slice(at)]);
    setSel(b.id); setTab('noi-dung'); setAdding(false);
    requestAnimationFrame(() => document.querySelector(`[data-block="${b.id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
  }
  function duplicate(i: number) {
    const copy = { ...structuredClone(blocks[i]), id: newBlock(blocks[i].type).id };
    setBlocks([...blocks.slice(0, i + 1), copy, ...blocks.slice(i + 1)]);
    setSel(copy.id);
  }
  async function remove(i: number) {
    if (!(await ask(`Xóa khung “${templateOf(blocks[i].type).label}”?`, { body: 'Khung và nội dung trong khung sẽ mất sau khi lưu.', confirmLabel: 'Xóa khung' }))) return;
    const next = blocks.filter((_, k) => k !== i);
    setBlocks(next);
    setSel(next[Math.min(i, next.length - 1)]?.id || '');
  }
  function select(bid: string) {
    setSel(bid);
    document.getElementById(`nlb-row-${bid}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function save() {
    if (page.layout === 'card') return saveCard();
    setBusy(true); setMsg('');
    try {
      const r = await call<{ updatedAt: number; updatedBy: string }>('/api/admin/staff-pages/', { method: 'PUT', body: JSON.stringify({ id, page, published }) });
      setLoaded({ ...loaded!, page, published, updatedAt: r.updatedAt, updatedBy: r.updatedBy, isDefault: false });
      setMsg(published ? 'Đã lưu. Website đang hiện bản bạn soạn.' : 'Đã lưu nháp. Website vẫn hiện hồ sơ tự động — bật “Hiển thị bản tôi soạn” khi đã hoàn thiện.');
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  /** Danh thiếp: lưu thông tin (liên hệ, giới thiệu, chuyên môn) + sinh nhật + website riêng → website đổi ngay */
  async function saveCard() {
    setBusy(true); setMsg('');
    try {
      const skills = form.skills.split(/\n|,/).map(x => x.trim()).filter(Boolean).slice(0, 6);
      if (form.phone !== form0.phone || form.email !== form0.email || form.bio !== form0.bio || form.skills !== form0.skills)
        await call('/api/admin/staff-pages/', { method: 'PATCH', body: JSON.stringify({ id, card: { phone: form.phone, email: form.email, bio: form.bio, skills } }) });
      if (form.birthday !== form0.birthday)
        await call('/api/admin/staff-pages/', { method: 'PATCH', body: JSON.stringify({ id, birthday: form.birthday.trim() }) });
      if (pageDirty) await call('/api/admin/staff-pages/', { method: 'PUT', body: JSON.stringify({ id, page: { ...page, layout: 'card' }, published: true }) });
      setLoaded(null); load();
      setMsg('Đã lưu. Danh thiếp trên website đã cập nhật.');
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  async function reset() {
    if (!(await ask('Làm lại từ hồ sơ gợi ý?', { body: 'Toàn bộ khung đã soạn bị xóa; trang quay về hồ sơ mặc định của website cho tới khi lưu lại.', confirmLabel: 'Làm lại' }))) return;
    setBusy(true); setMsg('');
    try { await call(`/api/admin/staff-pages/?id=${encodeURIComponent(id)}`, { method: 'DELETE' }); setLoaded(null); load(); setMsg('Đã xóa hồ sơ đã soạn. Đây là hồ sơ gợi ý, chỉnh sửa rồi bấm Lưu.'); }
    catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }

  const m = loaded.member;
  const isCard = page.layout === 'card';
  return (
    <div className="nlb">
      <header className="nlb-top admin-panel">
        <div className="nlb-top__who">
          {canSwitch && <button type="button" className="admin-secondary" onClick={async () => { if (!dirty || await ask('Rời trình soạn?', { body: 'Có thay đổi chưa lưu sẽ mất.', confirmLabel: 'Rời đi' })) onBack(); }}>← Đội ngũ</button>}
          {m.photo && <img src={m.photo} alt="" style={cropStyle(m.crop)} />}
          <div><b>{m.name}</b><small>{m.role}{m.birthday ? ` · sinh nhật ${m.birthday}` : ''}{loaded.updatedAt ? ` · lưu ${timeAgo(loaded.updatedAt)}${loaded.updatedBy ? ` bởi ${loaded.updatedBy}` : ''}` : ' · hồ sơ gợi ý, chưa lưu'}</small></div>
        </div>
        <div className="nlb-top__actions">
          {/* Công tắc: bật = website hiện bản đã soạn (danh thiếp kèm website riêng, hoặc trang nhiều khung); tắt = hồ sơ tự động */}
          {page.layout === 'blocks' && <label className={`nlb-switch${published ? ' is-on' : ''}`}
            title={page.layout === 'blocks'
              ? 'Bật: website hiện trang nhiều khung bạn soạn. Tắt: website hiện danh thiếp tự động.'
              : 'Bật: website hiện danh thiếp kèm website riêng bạn nhập. Tắt: danh thiếp tự động (không có website riêng).'}>
            <input type="checkbox" role="switch" checked={published} onChange={e => setPublished(e.target.checked)} />
            <i aria-hidden="true" />
            <span>{page.layout === 'blocks' ? 'Hiện bản nhiều khung' : 'Hiện trên website'}</span>
          </label>}
          {!m.visible && <span className="badge" title="Bật hiển thị người này ở Thương hiệu → Đội ngũ & nhân sự">Thành viên đang ẩn</span>}
          <a className="admin-secondary" href={`/doi-ngu/${id}/`} target="_blank" rel="noreferrer"><ExternalLink size={15} /> Xem trang</a>
          {!isCard && !loaded.isDefault && <button type="button" className="admin-secondary" disabled={busy} onClick={reset}><RotateCcw size={15} /> Làm lại</button>}
          {dirty && !loaded.isDefault && <button type="button" className="admin-secondary" disabled={busy} onClick={() => { setPage(loaded.page); setPublished(loaded.published); setForm(form0); }}>Hoàn tác</button>}
          <button type="button" className="admin-primary" disabled={busy || !dirty} onClick={save}>{busy ? 'Đang lưu…' : dirty ? (isCard ? 'Lưu danh thiếp' : 'Lưu hồ sơ') : 'Đã lưu'}</button>
        </div>
        {msg && <p className="adm-inline-msg nlb-top__msg" role="status">{msg}</p>}
      </header>

      {!isCard && <section className="admin-panel nlb-mode">
        <b>Mẫu hồ sơ</b>
        <span className="nlb-seg" role="radiogroup" aria-label="Mẫu hồ sơ">
          <button type="button" role="radio" aria-checked={isCard} aria-pressed={isCard} onClick={() => setPage({ ...page, layout: 'card' })}><IdCard size={15} /> Danh thiếp (đơn giản)</button>
          <button type="button" role="radio" aria-checked={!isCard} aria-pressed={!isCard} onClick={() => setPage({ ...page, layout: 'blocks' })}><LayoutGrid size={15} /> Trang nhiều khung</button>
        </span>
        <small className="field-note">{isCard
          ? 'Một tấm danh thiếp gọn: ảnh, chức danh, giới thiệu, chuyên môn, liên hệ, mã QR, lưu danh bạ. Muốn giới thiệu thêm thì gắn link website riêng.'
          : 'Tự ghép trang từ 7 khung mẫu: chia khung, căn lề, màu nền, nhập HTML/CSS.'}</small>
      </section>}

      {isCard ? (
        <div className="nlb-body">
          <aside className="nlb-side">
            <AvatarPanel member={m} onSaved={(photo, crop) => setLoaded({ ...loaded, member: { ...m, photo, crop }, card: { ...loaded.card, photo, crop, cut: '' } })} />
            {/* Một khung thông tin dùng chung cho danh thiếp — gõ là bản xem trước đổi theo, bấm "Lưu danh thiếp" để lên website */}
            <section className="admin-panel adm-form nlb-cardform">
              <h3>Thông tin danh thiếp</h3>
              <div className="nlb-cardform__two">
                <label>Số điện thoại
                  <input inputMode="tel" maxLength={20} placeholder={`Trống = ${CONTACT.phone}`} value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value.replace(/[^0-9+ .()-]/g, '') })} />
                </label>
                <label>Email
                  <input type="email" maxLength={150} placeholder={`Trống = ${CONTACT.email}`} value={form.email} onChange={e => setForm({ ...form, email: e.target.value.trim() })} />
                </label>
              </div>
              <label>Website riêng <small>(không bắt buộc)</small>
                <input type="url" inputMode="url" maxLength={300} placeholder="https://ten-cua-ban.com" value={page.website || ''} onChange={e => setPage({ ...page, website: e.target.value.trim() })} />
              </label>
              <label>Giới thiệu
                <textarea rows={4} maxLength={1200} value={form.bio} onChange={e => setForm({ ...form, bio: e.target.value })} />
              </label>
              <label>Chuyên môn <small>(mỗi dòng một mục, tối đa 6)</small>
                <textarea rows={3} value={form.skills} onChange={e => setForm({ ...form, skills: e.target.value })} />
              </label>
              <label>Sinh nhật <small>(nội bộ, không hiện trên website)</small>
                <input placeholder="dd/mm" maxLength={5} inputMode="numeric" value={form.birthday} onChange={e => setForm({ ...form, birthday: e.target.value })} />
              </label>
              <p className="field-note">Họ tên và chức danh do quản trị viên sửa ở <b>Thương hiệu → Đội ngũ & nhân sự</b>.</p>
              <button type="button" className="nlb-cardform__adv" onClick={() => setPage({ ...page, layout: 'blocks' })}><LayoutGrid size={14} /> Tự thiết kế trang nhiều khung (nâng cao)</button>
            </section>
          </aside>
          <section className="nlb-preview">
            <div className="nlb-preview__bar">
              <span><Sparkles size={15} /> Xem trước danh thiếp</span>
              <span className="nlb-seg">
                <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}><Monitor size={15} /> Máy tính</button>
                <button type="button" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}><Smartphone size={15} /> Điện thoại</button>
              </span>
            </div>
            <div className={`nlb-stage nlb-stage--${device} nlb-stage--card`}>
              <BusinessCard card={{ ...loaded.card, phone: form.phone || CONTACT.phone, email: form.email || CONTACT.email, bio: form.bio,
                skills: form.skills.split(/\n|,/).map(x => x.trim()).filter(Boolean).slice(0, 4),
                website: /^https:\/\/[^\s]+\.[a-z]{2,}/i.test(page.website || '') ? page.website! : '' }} url={url} first={false} />
            </div>
          </section>
        </div>
      ) : (
      <div className="nlb-body">
        <aside className="nlb-side">
          <AvatarPanel member={m} onSaved={(photo, crop) => {
            setLoaded({ ...loaded, member: { ...m, photo, crop }, card: { ...loaded.card, photo, crop, cut: '' } });
            // Ảnh bìa đang dùng ảnh đại diện cũ (hoặc chưa có ảnh) → đổi theo ảnh mới
            setPage(cur => ({ ...cur, blocks: cur.blocks.map(b => (b.type === 'hero' && (!b.image || b.image === m.photo) ? { ...b, image: photo, crop } : b)) }));
          }} />
          <section className="admin-panel nlb-list">
            <div className="nlb-list__head">
              <h3>Khung trên trang <small>({blocks.length})</small></h3>
              <button type="button" className="admin-primary" onClick={() => setAdding(true)}><Plus size={15} /> Thêm khung</button>
            </div>
            {!blocks.length && <p className="field-note">Chưa có khung nào. Bấm “Thêm khung” và chọn một trong 7 mẫu.</p>}
            <ol>
              {blocks.map((b, i) => {
                const t = templateOf(b.type), Icon = ICONS[t.icon];
                return (
                  <li key={b.id} id={`nlb-row-${b.id}`} className={`nlb-row${b.id === sel ? ' is-on' : ''}${b.hidden ? ' is-hidden' : ''}`}>
                    <button type="button" className="nlb-row__main" onClick={() => select(b.id)}>
                      <Icon size={16} aria-hidden="true" />
                      <span><b>{t.label}</b><small>{blockTitle(b)} · {SPANS.find(s => s.id === b.span)?.label}</small></span>
                    </button>
                    <span className="nlb-row__tools">
                      <button type="button" title="Lên trên" aria-label="Lên trên" disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={15} /></button>
                      <button type="button" title="Xuống dưới" aria-label="Xuống dưới" disabled={i === blocks.length - 1} onClick={() => move(i, 1)}><ArrowDown size={15} /></button>
                      <button type="button" title={b.hidden ? 'Hiện khung' : 'Ẩn khung'} aria-label={b.hidden ? 'Hiện khung' : 'Ẩn khung'} onClick={() => patch(b.id, { hidden: !b.hidden })}>{b.hidden ? <EyeOff size={15} /> : <Eye size={15} />}</button>
                      <button type="button" title="Nhân bản" aria-label="Nhân bản" onClick={() => duplicate(i)}><Copy size={15} /></button>
                      <button type="button" title="Xóa khung" aria-label="Xóa khung" className="is-danger" onClick={() => remove(i)}><Trash2 size={15} /></button>
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {current && (
            <section className="admin-panel nlb-inspector">
              <div className="nlb-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === 'noi-dung'} onClick={() => setTab('noi-dung')}>Nội dung</button>
                <button type="button" role="tab" aria-selected={tab === 'bo-cuc'} onClick={() => setTab('bo-cuc')}>Bố cục & màu</button>
              </div>
              <p className="field-note">{templateOf(current.type).hint}</p>
              {tab === 'noi-dung'
                ? <ContentForm b={current} t={templateOf(current.type)} onChange={v => patch(current.id, v)} />
                : <LayoutForm b={current} t={templateOf(current.type)} onChange={v => patch(current.id, v)} />}
            </section>
          )}
        </aside>

        <section className="nlb-preview">
          <div className="nlb-preview__bar">
            <span><Sparkles size={15} /> Xem trước — bấm vào khung để sửa</span>
            <span className="nlb-seg">
              <button type="button" aria-pressed={device === 'desktop'} onClick={() => setDevice('desktop')}><Monitor size={15} /> Máy tính</button>
              <button type="button" aria-pressed={device === 'phone'} onClick={() => setDevice('phone')}><Smartphone size={15} /> Điện thoại</button>
            </span>
          </div>
          <div className={`nlb-stage nlb-stage--${device}`}>
            <ProfileCanvas page={page} name={m.name} url={url} selected={sel} onSelect={select} showHidden />
          </div>
        </section>
      </div>
      )}

      {adding && <TemplatePicker onPick={add} onClose={() => setAdding(false)} />}
    </div>
  );
}

/* ================================================================ Chọn mẫu khung */
function TemplatePicker({ onPick, onClose }: { onPick: (t: BlockType) => void; onClose: () => void }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [onClose]);
  return (
    <div className="nlb-modal" role="dialog" aria-modal="true" aria-label="Chọn mẫu khung" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="nlb-modal__card">
        <div className="nlb-modal__head"><b>Chọn mẫu khung</b><button type="button" aria-label="Đóng" onClick={onClose}><X size={18} /></button></div>
        <p className="field-note">Khung mới được chèn ngay sau khung đang chọn. Sau đó có thể đổi độ rộng để đặt hai, ba khung cạnh nhau.</p>
        <div className="nlb-templates">
          {TEMPLATES.map(t => {
            const Icon = ICONS[t.icon];
            return (
              <button key={t.type} type="button" className="nlb-template" onClick={() => onPick(t.type)}>
                <span className="nlb-template__icon"><Icon size={22} /></span>
                <b>{t.label}</b>
                <small>{t.hint}</small>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ================================================================ Nội dung khung */
function ContentForm({ b, t, onChange }: { b: ProfileBlock; t: Template; onChange: (v: Partial<ProfileBlock>) => void }) {
  const items = t.items;
  const setItem = (i: number, v: Partial<ProfileItem>) => onChange({ items: b.items.map((x, k) => (k === i ? { ...x, ...v } : x)) });
  function moveItem(i: number, d: -1 | 1) {
    const j = i + d;
    if (j < 0 || j >= b.items.length) return;
    const next = [...b.items];
    [next[i], next[j]] = [next[j], next[i]];
    onChange({ items: next });
  }
  return (
    <div className="adm-form nlb-form">
      {t.fields.map(f => f.key === 'image'
        ? (
          <div key={f.key} className="nlb-imgfield">
            <MediaPicker label={f.label} value={b.image} onChange={image => onChange({ image, crop: '' })} />
            <CropButton src={b.image} value={b.crop} onChange={crop => onChange({ crop })}
              frames={b.type === 'hero' ? [FRAMES.circle] : [FRAMES.photo]} defaultY={b.type === 'hero' ? 15 : 50} />
          </div>
        )
        : (
          <label key={f.key}>{f.label}
            {f.multiline || f.key === 'heading' || f.key === 'sub'
              ? <textarea rows={f.multiline ? 6 : 2} maxLength={f.multiline ? 3000 : 200} value={b[f.key]} placeholder={f.placeholder} onChange={e => onChange({ [f.key]: e.target.value })} />
              : <input maxLength={200} value={b[f.key]} placeholder={f.placeholder} inputMode={f.key === 'phone' || f.key === 'zalo' ? 'tel' : f.key === 'email' ? 'email' : undefined} onChange={e => onChange({ [f.key]: e.target.value })} />}
          </label>
        ))}
      {b.type === 'html' && <HtmlEditor value={b.html} onChange={html => onChange({ html })} />}
      {t.qr && (
        <label className="nlb-check"><input type="checkbox" checked={b.qr} onChange={e => onChange({ qr: e.target.checked })} /> Hiện mã QR dẫn tới hồ sơ này</label>
      )}
      {items && (
        <fieldset className="nlb-items">
          <legend>{items.label} <small>({b.items.length}/{items.max})</small></legend>
          {b.items.map((x, i) => (
            <div key={i} className="nlb-item">
              <div className="nlb-item__head">
                <b>{i + 1}. {x.title || items.label}</b>
                <span className="nlb-row__tools">
                  <button type="button" aria-label="Lên trên" disabled={i === 0} onClick={() => moveItem(i, -1)}><ArrowUp size={14} /></button>
                  <button type="button" aria-label="Xuống dưới" disabled={i === b.items.length - 1} onClick={() => moveItem(i, 1)}><ArrowDown size={14} /></button>
                  <button type="button" aria-label="Xóa mục" className="is-danger" onClick={() => onChange({ items: b.items.filter((_, k) => k !== i) })}><Trash2 size={14} /></button>
                </span>
              </div>
              {items.fields.map(f => f.key === 'image'
                ? (
                  <div key={f.key} className="nlb-imgfield">
                    <MediaPicker label={f.label} value={x.image} onChange={image => setItem(i, { image, crop: '' })} />
                    <CropButton src={x.image} value={x.crop} onChange={crop => setItem(i, { crop })} frames={[FRAMES.wide]} defaultY={50} />
                  </div>
                )
                : (
                  <label key={f.key}>{f.label}
                    {f.multiline || f.key === 'title'
                      ? <textarea rows={f.multiline ? 3 : 1} maxLength={1000} value={x[f.key]} placeholder={f.placeholder} onChange={e => setItem(i, { [f.key]: e.target.value })} />
                      : <input maxLength={f.key === 'tag' ? 80 : f.key === 'link' ? 300 : 200} value={x[f.key]} placeholder={f.placeholder} onChange={e => setItem(i, { [f.key]: e.target.value })} />}
                  </label>
                ))}
            </div>
          ))}
          {b.items.length < items.max && (
            <button type="button" className="admin-secondary" onClick={() => onChange({ items: [...b.items, item()] })}><Plus size={15} /> {items.add}</button>
          )}
        </fieldset>
      )}
    </div>
  );
}

/* ================================================================ Bố cục khung */
function LayoutForm({ b, t, onChange }: { b: ProfileBlock; t: Template; onChange: (v: Partial<ProfileBlock>) => void }) {
  return (
    <div className="nlb-layout">
      <div className="nlb-field">
        <span>Độ rộng khung <small>(chia khung: đặt các khung 1/2, 1/3 liền nhau để nằm cạnh nhau)</small></span>
        <div className="nlb-spans">
          {SPANS.map(s => (
            <button key={s.id} type="button" aria-pressed={b.span === s.id} onClick={() => onChange({ span: s.id })}>
              <i className={`nlb-span-ico nlb-span-ico--${s.id}`} aria-hidden="true"><em /></i>{s.label}
            </button>
          ))}
        </div>
      </div>
      <div className="nlb-field">
        <span>Căn lề{b.type === 'hero' ? ' (trái/phải = vị trí ảnh, giữa = ảnh ở trên)' : ''}</span>
        <div className="nlb-seg">
          {ALIGNS.map(a => {
            const Icon = ALIGN_ICON[a.id];
            return <button key={a.id} type="button" aria-pressed={b.align === a.id} onClick={() => onChange({ align: a.id })}><Icon size={15} /> {a.label}</button>;
          })}
        </div>
      </div>
      <div className="nlb-field">
        <span>Nền khung</span>
        <div className="nlb-tones">
          {TONES.map(x => (
            <button key={x.id} type="button" aria-pressed={b.tone === x.id} onClick={() => onChange({ tone: x.id })}>
              <i style={{ background: TONE_SWATCH[x.id] }} aria-hidden="true" />{x.label}
            </button>
          ))}
        </div>
      </div>
      {t.cols && (
        <div className="nlb-field">
          <span>Số cột bên trong khung</span>
          <div className="nlb-seg">
            {[1, 2, 3, 4].map(n => <button key={n} type="button" aria-pressed={b.cols === n} onClick={() => onChange({ cols: n })}>{n} cột</button>)}
          </div>
        </div>
      )}
      <label className="nlb-check"><input type="checkbox" checked={b.hidden} onChange={e => onChange({ hidden: e.target.checked })} /> Tạm ẩn khung này trên website</label>
    </div>
  );
}

/* ================================================================ Khung HTML: dán mã hoặc nhập file */
function HtmlEditor({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const htmlFile = useRef<HTMLInputElement>(null), cssFile = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  async function read(file: File | undefined, kind: 'html' | 'css') {
    if (!file) return;
    if (file.size > HTML_MAX * 3) { setNote('File quá lớn (tối đa khoảng 60.000 ký tự).'); return; }
    const raw = await file.text();
    if (kind === 'html') {
      // Trang HTML đầy đủ → lấy <style> trong <head> + phần <body>; đoạn HTML lẻ → giữ nguyên
      const head = raw.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] || '';
      const headStyles = (head.match(/<style[\s\S]*?<\/style>/gi) || []).join('\n');
      const body = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1];
      const text = (body === undefined ? raw : `${headStyles}\n${body.trim()}`)
        .replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<link[^>]*>/gi, '').trim();
      setNote(/<link[^>]+stylesheet/i.test(raw) ? 'Đã nhập. File có liên kết tới file .css riêng: bấm “Thêm file .css” để nhập kèm.' : 'Đã nhập file HTML.');
      onChange(text.slice(0, HTML_MAX));
    } else {
      onChange(`${value}\n<style>\n${raw}\n</style>`.slice(0, HTML_MAX));
      setNote('Đã thêm CSS vào cuối khung.');
    }
  }
  return (
    <div className="nlb-html">
      <label>Mã HTML <small>({value.length.toLocaleString('vi-VN')}/{HTML_MAX.toLocaleString('vi-VN')} ký tự · JavaScript sẽ bị bỏ qua)</small>
        <textarea rows={14} spellCheck={false} maxLength={HTML_MAX} value={value} onChange={e => onChange(e.target.value)} />
      </label>
      <div className="adm-btn-row">
        <button type="button" className="admin-secondary" onClick={() => htmlFile.current?.click()}><FileUp size={15} /> Nhập file .html</button>
        <button type="button" className="admin-secondary" onClick={() => cssFile.current?.click()}><FileUp size={15} /> Thêm file .css</button>
      </div>
      <input ref={htmlFile} hidden type="file" accept=".html,.htm,text/html" onChange={e => { read(e.target.files?.[0], 'html'); e.target.value = ''; }} />
      <input ref={cssFile} hidden type="file" accept=".css,text/css" onChange={e => { read(e.target.files?.[0], 'css'); e.target.value = ''; }} />
      <p className="field-note">{note || 'Ảnh trong mã HTML dùng đường dẫn ảnh từ Thư viện ảnh (/assets/…) hoặc https://… Ảnh trong máy tính phải tải lên Thư viện trước.'}</p>
    </div>
  );
}

/* ================================================================ Ảnh đại diện (lưu ngay) */
function AvatarPanel({ member, onSaved }: { member: Member; onSaved: (photo: string, crop: string) => void }) {
  const file = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function save(image: string, crop: string, done: string) {
    setBusy(true); setMsg('');
    try {
      await call('/api/admin/staff-pages/', { method: 'PATCH', body: JSON.stringify({ id: member.id, image, crop }) });
      onSaved(image, crop);
      setMsg(done);
    } catch (e) { setMsg((e as Error).message); }
    setBusy(false);
  }
  async function upload(f?: File) {
    if (!f) return;
    setBusy(true); setMsg('Đang tải ảnh…');
    try { const url = await uploadMedia(f); await save(url, '', 'Đã tải ảnh đại diện. Bấm “Cắt ảnh” nếu cần chỉnh khuôn mặt cho vừa khung.'); }
    catch (e) { setMsg((e as Error).message); setBusy(false); }
    if (file.current) file.current.value = '';
  }
  return (
    <section className={`admin-panel nlb-avatar${member.photo ? '' : ' is-empty'}`}>
      <div className="nlb-avatar__preview">
        {member.photo
          ? <img src={member.photo} alt={`Ảnh ${member.name}`} style={cropStyle(member.crop)} />
          : <span>{member.name.replace(/^(dr|mr|ms)\.?\s+/i, '').slice(0, 1)}</span>}
      </div>
      <div className="nlb-avatar__body">
        <h3>Ảnh đại diện</h3>
        <p className="field-note">{member.photo
          ? 'Hiện ở trang Đội ngũ, hồ sơ và bài viết. Đổi ảnh hoặc cắt lại có hiệu lực ngay.'
          : 'Chưa có ảnh: trang Đội ngũ đang hiện chữ viết tắt. Tải ảnh chân dung (dọc, rõ mặt) để hồ sơ chuyên nghiệp hơn.'}</p>
        <div className="adm-btn-row">
          <button type="button" className={member.photo ? 'admin-secondary' : 'admin-primary'} disabled={busy} onClick={() => file.current?.click()}>{busy ? 'Đang lưu…' : '↑ Tải ảnh lên'}</button>
          <LibraryButton value={member.photo} onPick={url => save(url, '', 'Đã đổi ảnh đại diện.')}>▦ Thư viện</LibraryButton>
          <CropButton src={member.photo} value={member.crop} frames={[FRAMES.card, FRAMES.circle]} onChange={crop => save(member.photo, crop, 'Đã lưu vùng cắt ảnh.')} />
        </div>
        <input ref={file} hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => upload(e.target.files?.[0])} />
        {msg && <p className="field-note" role="status">{msg}</p>}
      </div>
    </section>
  );
}
