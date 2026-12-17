'use client';
/**
 * Trang Đội ngũ — danh sách theo 4 nhóm, kiểu "thẻ mở rộng" (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Mỗi nhóm 1 hàng (thẻ co cho vừa nhóm đông nhất); chỉ người đang được rê chuột (hoặc Tab tới) mới mở, rời chuột thì thu lại.
 *  - Người bên cạnh bị đẩy ra ngoài màn hình; mở người gần cuối hàng thì cả hàng trượt sang trái để ô thông tin không bị khuất.
 *  - Thẻ mở rộng sang phải để lộ dần ô thông tin (ảnh và chữ có bề rộng cố định nên không bị xếp lại, không giật)
 *    và ĐẨY người bên cạnh sang phải, không che ai. Mở bằng lớp .is-open (chờ chuột dừng lại một chút, xem intend()).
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

/** Mở thẻ gần cuối hàng → trượt cả hàng sang trái vừa đủ để thẻ đã mở nằm trọn trong hàng */
function shiftFor(card: HTMLElement) {
  const row = card.parentElement;
  if (!row) return;
  const css = getComputedStyle(card);
  const open = card.offsetWidth + (parseFloat(css.getPropertyValue('--info')) || 0);
  const over = card.offsetLeft + open - row.clientWidth;
  row.style.setProperty('--shift', `${-Math.max(0, Math.ceil(over))}px`);
}

/*
 * "Hover intent": chuột phải DỪNG trên một người một chút thì thẻ mới mở, nên lướt ngang qua hàng
 * không làm các thẻ bật mở / đóng liên tục. Thẻ đang mở giữ nguyên cho tới khi chuột dừng hẳn ở người khác
 * hoặc rời khỏi hàng. Bàn phím (Tab) mở ngay.
 */
const OPEN_DELAY = 240, SWITCH_DELAY = 320, CLOSE_DELAY = 260;
const timers = new WeakMap<HTMLElement, number>();
function later(row: HTMLElement, fn: () => void, ms: number) {
  clearTimeout(timers.get(row));
  timers.set(row, window.setTimeout(fn, ms));
}
function openCard(card: HTMLElement) {
  const row = card.parentElement;
  if (!row) return;
  row.querySelectorAll('.tx-acc.is-open').forEach(c => { if (c !== card) c.classList.remove('is-open'); });
  shiftFor(card);
  card.classList.add('is-open');
  row.classList.add('has-open');
}
function closeRow(row: HTMLElement) {
  row.querySelectorAll('.tx-acc.is-open').forEach(c => c.classList.remove('is-open'));
  row.classList.remove('has-open');
  row.style.setProperty('--shift', '0px');
}
function intend(card: HTMLElement) {
  const row = card.parentElement;
  if (!row || touchOnly()) return;
  if (card.classList.contains('is-open')) { clearTimeout(timers.get(row)); return; }
  later(row, () => openCard(card), row.classList.contains('has-open') ? SWITCH_DELAY : OPEN_DELAY);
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
              <div className="tx-row" onMouseLeave={e => { const r = e.currentTarget; later(r, () => closeRow(r), CLOSE_DELAY); }}
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) closeRow(e.currentTarget); }}>
                {row.map(p => {
                  const ph = personPhoto(p);
                  return (
                    <article key={p.id} className="tx-acc" onMouseEnter={e => intend(e.currentTarget)} onFocus={e => { if (!touchOnly()) openCard(e.currentTarget); }}>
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
