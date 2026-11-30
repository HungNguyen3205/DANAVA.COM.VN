'use client';
/**
 * Trang Đội ngũ — thẻ đều nhau theo 4 nhóm (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Máy tính: rê chuột (hoặc Tab tới) thẻ nào → ô thông tin trượt ra bên phải thẻ đó
 *    (thẻ sát mép phải thì trượt sang trái). Bấm thẻ → trang hồ sơ năng lực /doi-ngu/<mã>/.
 *  - Màn hình cảm ứng: chạm thẻ → thông tin trượt lên từ dưới (có người trước/sau).
 *  - Link /doi-ngu/?nguoi=<mã> mở sẵn thông tin người đó trên điện thoại.
 */
import Link from 'next/link';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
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
/** "CDO – Giám đốc Phát triển đối tác" → "CDO" trên thẻ; chức danh đầy đủ trong ô thông tin */
const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
/** Thiết bị không rê chuột được (điện thoại, máy tính bảng) */
const touchOnly = () => matchMedia('(hover: none), (max-width: 900px)').matches;
const POP_W = 340;

export type ExplorerGroup = { id: TeamGroup; label: string; head: ReactNode; people: Person[] };

export default function TeamExplorer({ data, groups, numberOf, total }: {
  data: SiteData; groups: ExplorerGroup[]; numberOf: Map<string, string>; total: number;
}) {
  const ordered = groups.flatMap(g => g.people);
  const groupOf = (id: string) => groups.find(g => g.people.some(p => p.id === id));
  const [sheet, setSheet] = useState('');
  const [left, setLeft] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const id = new URLSearchParams(location.search).get('nguoi');
    if (id && touchOnly()) setSheet(id);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(''); };
    addEventListener('keydown', esc);
    document.documentElement.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', esc); document.documentElement.style.overflow = ''; };
  }, [sheet]);

  // Ô thông tin không đủ chỗ bên phải thẻ → trượt sang trái
  const place = useCallback((id: string, el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    const toLeft = r.right + POP_W + 16 > document.documentElement.clientWidth;
    setLeft(m => (m[id] === toLeft ? m : { ...m, [id]: toLeft }));
  }, []);

  function Info({ p }: { p: Person }) {
    const d = staffDetailFor(data, p);
    return (
      <>
        <p className="tx-info__kicker">{groupOf(p.id)?.label}<i aria-hidden="true">·</i>{d.departmentName}</p>
        <h3 className="tx-info__name">{p.name}</h3>
        <p className="tx-info__role">{p.role}</p>
        <p className="tx-info__bio">{d.bio}</p>
        {d.expertise.length > 0 && <ul className="tx-info__chips">{d.expertise.slice(0, 4).map((x, i) => <li key={i}>{x}</li>)}</ul>}
        <div className="tx-info__btns">
          <Link className="tx-btn tx-btn--main" href={`/doi-ngu/${p.id}/`}>Xem hồ sơ <ArrowUpRight aria-hidden="true" /></Link>
          <Link className="tx-btn" href={`/lien-he/?ref=${encodeURIComponent(p.id)}`}><MessageCircle aria-hidden="true" /> Liên hệ</Link>
        </div>
      </>
    );
  }

  const open = ordered.find(p => p.id === sheet);
  const at = open ? ordered.indexOf(open) : -1;

  return (
    <div className="tx">
      {groups.map(g => (
        <section key={g.id} className="tx-group" aria-label={g.label}>
          {g.head}
          <div className="tx-cards">
            {g.people.map(p => {
              const ph = personPhoto(p);
              return (
                <div key={p.id} className={`tx-item${left[p.id] ? ' to-left' : ''}`}
                  onMouseEnter={e => place(p.id, e.currentTarget)} onFocus={e => place(p.id, e.currentTarget)}>
                  <Link className="tx-card" href={`/doi-ngu/${p.id}/`}
                    onClick={e => { if (touchOnly()) { e.preventDefault(); setSheet(p.id); } }}>
                    <span className="tx-card__media">
                      {ph ? <img src={ph} alt={`Ảnh ${p.name}`} loading="lazy" style={cropStyle(p.crop)} /> : <span className="tx-card__ph">{initials(p.name)}</span>}
                      <span className="tx-card__no">{numberOf.get(p.id)}</span>
                    </span>
                    <span className="tx-card__name" {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</span>
                    <span className="tx-card__role">{shortRole(p.role)}</span>
                  </Link>
                  {/* Ô thông tin trượt ra cạnh thẻ (chỉ máy tính) */}
                  <div className="tx-pop"><Info p={p} /></div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      {/* Điện thoại: thông tin trượt lên từ dưới */}
      {open && (
        <>
          <div className="tx-backdrop" onClick={() => setSheet('')} aria-hidden="true" />
          <aside className="tx-sheet" role="dialog" aria-modal="true" aria-label={`Thông tin ${open.name}`}>
            <button type="button" className="tx-sheet__close" aria-label="Đóng" onClick={() => setSheet('')}><X size={20} /></button>
            <div key={open.id} className="tx-sheet__inner">
              <div className="tx-sheet__photo">
                {personPhoto(open) ? <img src={personPhoto(open)} alt={`Ảnh ${open.name}`} style={cropStyle(open.crop)} /> : <span className="tx-card__ph">{initials(open.name)}</span>}
                <span className="tx-sheet__no">{numberOf.get(open.id)}<small>/{String(total).padStart(2, '0')}</small></span>
              </div>
              <div className="tx-sheet__body"><Info p={open} /></div>
              <nav className="tx-sheet__nav" aria-label="Xem người khác">
                <button type="button" onClick={() => setSheet(ordered[(at - 1 + ordered.length) % ordered.length].id)} aria-label="Người trước"><ArrowLeft aria-hidden="true" /></button>
                <span>{at + 1} / {ordered.length}</span>
                <button type="button" onClick={() => setSheet(ordered[(at + 1) % ordered.length].id)} aria-label="Người tiếp theo"><ArrowRight aria-hidden="true" /></button>
              </nav>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}
