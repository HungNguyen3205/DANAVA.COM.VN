'use client';
/**
 * Trang Đội ngũ — danh sách theo 4 nhóm, kiểu "thẻ mở rộng" (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Mỗi nhóm 1 hàng (thẻ co cho vừa nhóm đông nhất); chỉ người đang được rê chuột (hoặc Tab tới) mới mở, rời chuột thì thu lại.
 *  - Người bên cạnh bị đẩy ra ngoài màn hình; mở người gần cuối hàng thì cả hàng trượt sang trái để ô thông tin không bị khuất.
 *  - Thẻ mở rộng sang phải để lộ dần ô thông tin (ảnh và chữ có bề rộng cố định nên không bị xếp lại, không giật)
 *    và ĐẨY người bên cạnh sang phải, không che ai. Mở bằng lớp .is-open (chờ chuột dừng lại một chút, xem onRowMove()).
 *  - Bấm ảnh → trang hồ sơ năng lực /doi-ngu/<mã>/.
 *  - Màn hình cảm ứng: lưới 2 cột, chạm ảnh → mở thẳng trang danh thiếp của người đó.
 */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowUpRight, MessageCircle } from 'lucide-react';
import type { Person, SiteData } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { getStaffInitials } from '@/lib/staff';
import { staffDetailFor } from '@/lib/blocks';
import { cropStyle } from '@/lib/image-crop';
import type { TeamGroup } from '@/lib/team-seed';
import { cmsText } from './cms';
import { txt } from '@/lib/site-text';
import { shortRole, staffBio, staffDept, staffRole, staffSkills } from '@/lib/team-i18n';

const STAFF = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
const initials = (name: string) => getStaffInitials(name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''));
const touchOnly = () => matchMedia('(hover: none), (max-width: 900px)').matches;

/*
 * Rê chuột kiểu "hover intent" — mượt, không nhảy người:
 *  - Chỉ tính khi chuột DI CHUYỂN THẬT (mousemove). Thẻ mở ra làm cả hàng trượt dưới con trỏ, nhưng như vậy không được tính là chọn người khác.
 *  - Phải dừng chuột trên một người (lệch < SENS px trong OPEN_DELAY / SWITCH_DELAY) thì mới mở / đổi.
 *  - Trong lúc thẻ đang chuyển động (MOTION ms) không đổi người; trước khi mở luôn kiểm tra lại người đó còn nằm dưới chuột.
 *  - Khi mở, hàng trượt sao cho ẢNH của người vừa chọn nằm ngay dưới con trỏ (--shift) và ô thông tin không bị khuất.
 *  - Rời khỏi hàng một lúc (CLOSE_DELAY) thì thu lại. Bàn phím (Tab) mở ngay.
 */
const OPEN_DELAY = 200, SWITCH_DELAY = 380, CLOSE_DELAY = 320, MOTION = 900, SENS = 8;
type RowState = { x: number; y: number; target: HTMLElement | null; ax: number; ay: number; open?: number; close?: number; lock: number };
const rows = new WeakMap<HTMLElement, RowState>();
const stateOf = (row: HTMLElement) => {
  let st = rows.get(row);
  if (!st) rows.set(row, (st = { x: -1, y: -1, target: null, ax: 0, ay: 0, lock: 0 }));
  return st;
};

/** Vị trí trượt của hàng khi mở `card`: thẻ nằm trọn trong hàng; có `cursorX` thì giữ ảnh của người đó dưới con trỏ. */
function shiftFor(card: HTMLElement, cursorX?: number) {
  const row = card.parentElement;
  if (!row) return 0;
  const cards = [...row.children].filter(c => c.classList.contains('tx-acc'));
  const i = cards.indexOf(card), n = cards.length;
  const w = (card.querySelector('.tx-acc__photo') as HTMLElement | null)?.offsetWidth || card.offsetWidth;
  const info = parseFloat(getComputedStyle(card).getPropertyValue('--info')) || 0;
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const rowW = row.clientWidth, left = i * (w + gap);
  const lo = Math.min(0, rowW - (n * w + (n - 1) * gap + info)); // không để trống cuối hàng
  let hi = Math.min(0, rowW - (left + w + info)); // thẻ đã mở nằm trọn trong hàng
  let s = hi;
  if (cursorX != null) {
    const tf = getComputedStyle(row).transform;
    const rowLeft = row.getBoundingClientRect().left - (tf === 'none' ? 0 : new DOMMatrixReadOnly(tf).m41);
    const cx = cursorX - rowLeft; // toạ độ chuột trong hàng (khi chưa trượt)
    // Chuột ở phần thẻ thò ra ngoài mép hàng: cho thẻ mở dài tới chỗ con trỏ (trong phần màn hình còn thấy)
    const reach = Math.min(cx + 60, document.documentElement.clientWidth - rowLeft - 12);
    if (reach > rowW) hi = Math.min(0, reach - (left + w + info));
    s = hi;
    const pos = cx - (left + s);
    if (pos < 28 || pos > w - 28) s = Math.max(lo, Math.min(hi, cx - left - w / 2));
  }
  return Math.round(s);
}

function openCard(card: HTMLElement, cursorX?: number) {
  const row = card.parentElement;
  if (!row || card.classList.contains('is-open')) return;
  row.querySelectorAll('.tx-acc.is-open').forEach(c => c.classList.remove('is-open'));
  row.style.setProperty('--shift', `${shiftFor(card, cursorX)}px`);
  card.classList.add('is-open');
  row.classList.add('has-open');
  stateOf(row).lock = performance.now() + MOTION;
}
function closeRow(row: HTMLElement) {
  row.querySelectorAll('.tx-acc.is-open').forEach(c => c.classList.remove('is-open'));
  row.classList.remove('has-open');
  row.style.setProperty('--shift', '0px');
}
/** Người đang thật sự nằm dưới con trỏ (sau khi hàng đã trượt). */
const cardAt = (row: HTMLElement, x: number, y: number) => {
  const el = document.elementFromPoint(x, y)?.closest('.tx-acc') as HTMLElement | null;
  return el && el.parentElement === row ? el : null;
};

function settle(row: HTMLElement) {
  const st = stateOf(row);
  const wait = st.lock - performance.now();
  if (wait > 0) { st.open = window.setTimeout(() => settle(row), wait + 40); return; }
  const card = cardAt(row, st.x, st.y);
  if (card && card === st.target) openCard(card, st.x);
  st.target = null;
}

function onRowMove(e: React.MouseEvent<HTMLElement>) {
  if (touchOnly()) return;
  const row = e.currentTarget, st = stateOf(row);
  if (Math.abs(e.clientX - st.x) < 2 && Math.abs(e.clientY - st.y) < 2) return; // không phải chuột di chuyển thật
  st.x = e.clientX; st.y = e.clientY;
  clearTimeout(st.close);
  const card = (e.target as HTMLElement).closest('.tx-acc') as HTMLElement | null;
  if (!card || card.parentElement !== row || card.classList.contains('is-open')) {
    clearTimeout(st.open); st.target = null; return;
  }
  // Cùng người và chuột chỉ lệch chút ít: để bộ đếm chạy tiếp; ngược lại đếm lại từ đầu
  if (st.target === card && Math.hypot(st.x - st.ax, st.y - st.ay) < SENS) return;
  clearTimeout(st.open);
  st.target = card; st.ax = st.x; st.ay = st.y;
  st.open = window.setTimeout(() => settle(row), row.classList.contains('has-open') ? SWITCH_DELAY : OPEN_DELAY);
}
function leave(row: HTMLElement) {
  const st = stateOf(row);
  clearTimeout(st.open); clearTimeout(st.close); st.target = null; st.x = st.y = -1;
  st.close = window.setTimeout(() => closeRow(row), CLOSE_DELAY);
}
function onRowLeave(e: React.MouseEvent<HTMLElement>) {
  const row = e.currentTarget, st = stateOf(row);
  if (Math.abs(e.clientX - st.x) >= 2 || Math.abs(e.clientY - st.y) >= 2) { leave(row); return; }
  // Hàng trượt khỏi con trỏ đứng yên: chưa đóng; lần di chuột thật kế tiếp mà con trỏ ở ngoài hàng thì mới đóng
  const check = (ev: MouseEvent) => {
    if (Math.abs(ev.clientX - st.x) < 2 && Math.abs(ev.clientY - st.y) < 2) { window.addEventListener('mousemove', check, { once: true }); return; }
    if (!row.contains(document.elementFromPoint(ev.clientX, ev.clientY))) leave(row);
  };
  window.addEventListener('mousemove', check, { once: true });
}

export type ExplorerGroup = { id: TeamGroup; label: string; head: ReactNode; people: Person[] };

export default function TeamExplorer({ data, groups, numberOf }: {
  data: SiteData; groups: ExplorerGroup[]; numberOf: Map<string, string>; total?: number;
}) {
  const groupOf = (id: string) => groups.find(g => g.people.some(p => p.id === id));

  function Info({ p }: { p: Person }) {
    const d = staffDetailFor(data, p);
    return (
      <>
        <p className="tx-info__kicker">{groupOf(p.id)?.label}<i aria-hidden="true">·</i>{staffDept(data, d.departmentId, d.departmentName)}</p>
        <h3 className="tx-info__name">{p.name}</h3>
        <p className="tx-info__role">{staffRole(data, p)}</p>
        <p className="tx-info__bio">{staffBio(data, p.id, d.bio)}</p>
        {d.expertise.length > 0 && <ul className="tx-info__chips">{staffSkills(data, p.id, d.expertise.slice(0, 2)).map((x, i) => <li key={i}>{x}</li>)}</ul>}
        <div className="tx-info__btns">
          <Link className="tx-btn tx-btn--main" href={`/doi-ngu/${p.id}/`}>{txt(data, 'team.card.view', 'Xem hồ sơ')} <ArrowUpRight aria-hidden="true" /></Link>
          <Link className="tx-btn" href={`/lien-he/?ref=${encodeURIComponent(p.id)}`}><MessageCircle aria-hidden="true" /> {txt(data, 'team.card.contact', 'Liên hệ')}</Link>
        </div>
      </>
    );
  }

  return (
    <div className="tx" style={{ ['--n' as string]: Math.max(4, ...groups.map(g => g.people.length)) }}>
      {groups.map(g => (
        <section key={g.id} className="tx-group" aria-label={g.label}>
          {g.head}
          {g.people.length > 0 && (() => {
            const row = g.people;
            return (
              <div className="tx-row" onMouseMove={onRowMove} onMouseLeave={onRowLeave}
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeRow(e.currentTarget); }}>
                {row.map(p => {
                  const ph = personPhoto(p);
                  return (
                    <article key={p.id} className="tx-acc" onFocus={e => { if (!touchOnly() && e.currentTarget.matches(':focus-within')) openCard(e.currentTarget); }}>
                      <Link className="tx-acc__photo" href={`/doi-ngu/${p.id}/`} aria-label={`Hồ sơ năng lực ${p.name}`}>
                        {ph ? <img src={ph} alt={`Ảnh ${p.name}`} loading="lazy" style={cropStyle(p.crop)} /> : <span className="tx-card__ph">{initials(p.name)}</span>}
                        <span className="tx-acc__no">{numberOf.get(p.id)}</span>
                        <span className="tx-acc__label">
                          <b title={p.name} className={p.name.length > 16 ? 'is-long' : undefined} {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</b>
                          <small title={shortRole(staffRole(data, p))} className={shortRole(staffRole(data, p)).length > 26 ? 'is-long is-xlong' : shortRole(staffRole(data, p)).length > 18 ? 'is-long' : undefined}>{shortRole(staffRole(data, p))}</small>
                        </span>
                      </Link>
                      <div className="tx-acc__info">
                        <div className="tx-acc__inner">
                          <span className="tx-pop__no" aria-hidden="true">{numberOf.get(p.id)}</span>
                          <Info p={p} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })()}
        </section>
      ))}
    </div>
  );
}
