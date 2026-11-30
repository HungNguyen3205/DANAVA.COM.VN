'use client';
/**
 * Trang Đội ngũ — danh sách theo 4 nhóm, kiểu "thẻ mở rộng" (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Mỗi nhóm 1 hàng (thẻ co cho vừa nhóm đông nhất); chỉ người đang được rê chuột (hoặc Tab tới) mới mở, rời chuột thì thu lại.
 *  - Người bên cạnh bị đẩy ra ngoài màn hình; mở người gần cuối hàng thì cả hàng trượt sang trái để ô thông tin không bị khuất.
 *  - Thẻ mở rộng sang phải để lộ dần ô thông tin (ảnh và chữ có bề rộng cố định nên không bị xếp lại, không giật)
 *    và ĐẨY người bên cạnh sang phải, không che ai. Thuần CSS (:hover / :focus-within).
 *  - Bấm ảnh → trang hồ sơ năng lực /doi-ngu/<mã>/.
 *  - Màn hình cảm ứng: lưới 2 cột, chạm ảnh → thông tin trượt lên từ dưới.
 */
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, MessageCircle, X } from 'lucide-react';
import type { Person, SiteData } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { getStaffInitials } from '@/lib/staff';
import { staffDetailFor } from '@/lib/blocks';
import { cropStyle } from '@/lib/image-crop';
import type { TeamGroup } from '@/lib/team-seed';
import { cmsText } from './cms';

const STAFF = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
const initials = (name: string) => getStaffInitials(name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''));
/** "CDO – Giám đốc Phát triển đối tác" → "CDO" trên thẻ thu gọn; chức danh đầy đủ khi mở */
const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
const touchOnly = () => matchMedia('(hover: none), (max-width: 900px)').matches;

/** Mở thẻ gần cuối hàng → trượt cả hàng sang trái vừa đủ để thẻ đã mở nằm trọn trong hàng */
function reveal(card: HTMLElement) {
  const row = card.parentElement;
  if (!row || touchOnly()) return;
  const css = getComputedStyle(card);
  const open = card.offsetWidth + (parseFloat(css.getPropertyValue('--info')) || 0);
  const over = card.offsetLeft + open - row.clientWidth;
  row.style.setProperty('--shift', `${-Math.max(0, Math.ceil(over))}px`);
}
const unshift = (row: HTMLElement) => row.style.setProperty('--shift', '0px');

export type ExplorerGroup = { id: TeamGroup; label: string; head: ReactNode; people: Person[] };

export default function TeamExplorer({ data, groups, numberOf, total }: {
  data: SiteData; groups: ExplorerGroup[]; numberOf: Map<string, string>; total: number;
}) {
  const ordered = groups.flatMap(g => g.people);
  const groupOf = (id: string) => groups.find(g => g.people.some(p => p.id === id));
  const [sheet, setSheet] = useState('');

  useEffect(() => {
    const u = new URL(location.href), id = u.searchParams.get('nguoi');
    if (!id) return;
    if (touchOnly()) setSheet(id);
    // Chỉ dùng để mở sẵn thông tin trên điện thoại: xóa khỏi thanh địa chỉ để link trang Đội ngũ luôn gọn
    u.searchParams.delete('nguoi');
    history.replaceState(null, '', u);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(''); };
    addEventListener('keydown', esc);
    const root = document.documentElement;
    // Khung đang mở: khóa cuộn trang + ẩn thanh menu dưới / nút liên hệ nổi / ANNA để không đè lên khung
    root.style.overflow = 'hidden';
    root.classList.add('tx-open');
    return () => { removeEventListener('keydown', esc); root.style.overflow = ''; root.classList.remove('tx-open'); };
  }, [sheet]);

  function Info({ p }: { p: Person }) {
    const d = staffDetailFor(data, p);
    return (
      <>
        <p className="tx-info__kicker">{groupOf(p.id)?.label}<i aria-hidden="true">·</i>{d.departmentName}</p>
        <h3 className="tx-info__name">{p.name}</h3>
        <p className="tx-info__role">{p.role}</p>
        <p className="tx-info__bio">{d.bio}</p>
        {d.expertise.length > 0 && <ul className="tx-info__chips">{d.expertise.slice(0, 2).map((x, i) => <li key={i}>{x}</li>)}</ul>}
        <div className="tx-info__btns">
          <Link className="tx-btn tx-btn--main" href={`/doi-ngu/${p.id}/`}>Xem hồ sơ <ArrowUpRight aria-hidden="true" /></Link>
          <Link className="tx-btn" href={`/lien-he/?ref=${encodeURIComponent(p.id)}`}><MessageCircle aria-hidden="true" /> Liên hệ</Link>
        </div>
      </>
    );
  }

  const sheetPerson = ordered.find(p => p.id === sheet);
  const at = sheetPerson ? ordered.indexOf(sheetPerson) : -1;

  return (
    <div className="tx" style={{ ['--n' as string]: Math.max(4, ...groups.map(g => g.people.length)) }}>
      {groups.map(g => (
        <section key={g.id} className="tx-group" aria-label={g.label}>
          {g.head}
          {g.people.length > 0 && (() => {
            const row = g.people;
            return (
              <div className="tx-row" onMouseLeave={e => unshift(e.currentTarget)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) unshift(e.currentTarget); }}>
                {row.map(p => {
                  const ph = personPhoto(p);
                  return (
                    <article key={p.id} className="tx-acc" onMouseEnter={e => reveal(e.currentTarget)} onFocus={e => reveal(e.currentTarget)}>
                      <Link className="tx-acc__photo" href={`/doi-ngu/${p.id}/`} aria-label={`Hồ sơ năng lực ${p.name}`}
                        onClick={e => { if (touchOnly()) { e.preventDefault(); setSheet(p.id); } }}>
                        {ph ? <img src={ph} alt={`Ảnh ${p.name}`} loading="lazy" style={cropStyle(p.crop)} /> : <span className="tx-card__ph">{initials(p.name)}</span>}
                        <span className="tx-acc__no">{numberOf.get(p.id)}</span>
                        <span className="tx-acc__label">
                          <b {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</b>
                          <small>{shortRole(p.role)}</small>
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

      {/* Điện thoại: thông tin trượt lên từ dưới */}
      {/* Gắn thẳng vào <body> để nằm trên thanh menu / các lớp nổi của trang */}
      {sheetPerson && createPortal(
        <>
          <div className="tx-backdrop" onClick={() => setSheet('')} aria-hidden="true" />
          <aside className="tx-sheet" role="dialog" aria-modal="true" aria-label={`Thông tin ${sheetPerson.name}`}>
            <button type="button" className="tx-sheet__close" aria-label="Đóng" onClick={() => setSheet('')}><X size={20} /></button>
            <div key={sheetPerson.id} className="tx-sheet__inner">
              <div className="tx-sheet__photo">
                {personPhoto(sheetPerson) ? <img src={personPhoto(sheetPerson)} alt={`Ảnh ${sheetPerson.name}`} style={cropStyle(sheetPerson.crop)} /> : <span className="tx-card__ph">{initials(sheetPerson.name)}</span>}
                <span className="tx-sheet__no">{numberOf.get(sheetPerson.id)}<small>/{String(total).padStart(2, '0')}</small></span>
              </div>
              <div className="tx-sheet__body"><Info p={sheetPerson} /></div>
              <nav className="tx-sheet__nav" aria-label="Xem người khác">
                <button type="button" onClick={() => setSheet(ordered[(at - 1 + ordered.length) % ordered.length].id)} aria-label="Người trước"><ArrowLeft aria-hidden="true" /></button>
                <span>{at + 1} / {ordered.length}</span>
                <button type="button" onClick={() => setSheet(ordered[(at + 1) % ordered.length].id)} aria-label="Người tiếp theo"><ArrowRight aria-hidden="true" /></button>
              </nav>
            </div>
          </aside>
        </>,
        document.body
      )}
    </div>
  );
}
