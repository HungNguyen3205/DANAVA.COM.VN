'use client';
/**
 * Trang Đội ngũ — danh sách theo 4 nhóm, kiểu "thẻ mở rộng" (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Mỗi hàng tối đa 3 người; luôn có một người đang mở (mặc định người đầu hàng).
 *  - Rê chuột (hoặc Tab tới) người nào → thẻ người đó mở rộng ngay trong hàng (ảnh trái, thông tin phải)
 *    và ĐẨY người bên cạnh sang phải, không che ai; rời chuột thẻ vẫn mở (không giật).
 *  - Bấm ảnh → trang hồ sơ năng lực /doi-ngu/<mã>/.
 *  - Màn hình cảm ứng: lưới 2 cột, chạm ảnh → thông tin trượt lên từ dưới.
 */
import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, MessageCircle, X } from 'lucide-react';
import type { Person, SiteData } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { getStaffInitials } from '@/lib/staff';
import { staffDetailFor } from '@/lib/blocks';
import { cropStyle } from '@/lib/image-crop';
import type { TeamGroup } from '@/lib/team-seed';
import { cmsText } from './cms';

const STAFF = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
const PER_ROW = 3;
const initials = (name: string) => getStaffInitials(name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''));
/** "CDO – Giám đốc Phát triển đối tác" → "CDO" trên thẻ thu gọn; chức danh đầy đủ khi mở */
const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
const touchOnly = () => matchMedia('(hover: none), (max-width: 900px)').matches;
const chunk = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

export type ExplorerGroup = { id: TeamGroup; label: string; head: ReactNode; people: Person[] };

export default function TeamExplorer({ data, groups, numberOf, total }: {
  data: SiteData; groups: ExplorerGroup[]; numberOf: Map<string, string>; total: number;
}) {
  const ordered = groups.flatMap(g => g.people);
  const groupOf = (id: string) => groups.find(g => g.people.some(p => p.id === id));
  const [sheet, setSheet] = useState('');
  /** Người đang mở của từng hàng (khóa = mã người đầu hàng) */
  const [open, setOpen] = useState<Record<string, string>>({});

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
    document.documentElement.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', esc); document.documentElement.style.overflow = ''; };
  }, [sheet]);

  function Info({ p }: { p: Person }) {
    const d = staffDetailFor(data, p);
    return (
      <>
        <p className="tx-info__kicker">{groupOf(p.id)?.label}<i aria-hidden="true">·</i>{d.departmentName}</p>
        <h3 className="tx-info__name">{p.name}</h3>
        <p className="tx-info__role">{p.role}</p>
        <p className="tx-info__bio">{d.bio}</p>
        {d.expertise.length > 0 && <ul className="tx-info__chips">{d.expertise.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ul>}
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
    <div className="tx">
      {groups.map(g => (
        <section key={g.id} className="tx-group" aria-label={g.label}>
          {g.head}
          {chunk(g.people, PER_ROW).map(row => {
            const key = row[0].id, current = open[key] || row[0].id;
            return (
              <div key={key} className="tx-row" style={{ ['--n' as string]: row.length }}>
                {row.map(p => {
                  const ph = personPhoto(p), isOpen = p.id === current;
                  const show = () => { if (!touchOnly()) setOpen(m => (m[key] === p.id ? m : { ...m, [key]: p.id })); };
                  return (
                    <article key={p.id} className={`tx-acc${isOpen ? ' is-open' : ''}`} onMouseEnter={show} onFocus={show}>
                      <Link className="tx-acc__photo" href={`/doi-ngu/${p.id}/`} aria-label={`Hồ sơ năng lực ${p.name}`}
                        onClick={e => { if (touchOnly()) { e.preventDefault(); setSheet(p.id); } }}>
                        {ph ? <img src={ph} alt={`Ảnh ${p.name}`} loading="lazy" style={cropStyle(p.crop)} /> : <span className="tx-card__ph">{initials(p.name)}</span>}
                        <span className="tx-acc__no">{numberOf.get(p.id)}</span>
                        <span className="tx-acc__label">
                          <b {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</b>
                          <small>{shortRole(p.role)}</small>
                        </span>
                      </Link>
                      <div className="tx-acc__info" aria-hidden={!isOpen}>
                        <span className="tx-pop__no" aria-hidden="true">{numberOf.get(p.id)}</span>
                        <Info p={p} />
                      </div>
                    </article>
                  );
                })}
              </div>
            );
          })}
        </section>
      ))}

      {/* Điện thoại: thông tin trượt lên từ dưới */}
      {sheetPerson && (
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
        </>
      )}
    </div>
  );
}
