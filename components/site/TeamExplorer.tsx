'use client';
/**
 * Trang Đội ngũ — danh sách + khung chi tiết (CSS: app/(site)/site-team.css, tiền tố tx-).
 *  - Trái: 4 nhóm (lãnh đạo, cố vấn, quản lý, chuyên viên), mọi thẻ cùng cỡ; bấm thẻ để chọn.
 *  - Phải: chi tiết người đang chọn (đứng yên khi cuộn): ảnh lớn, nhóm, chức danh, tiểu sử, chuyên môn, nút hồ sơ/liên hệ,
 *    mũi tên người trước/sau. Điện thoại: chi tiết trượt lên từ dưới.
 *  - Link chia sẻ: /doi-ngu/?nguoi=<mã> mở sẵn người đó.
 */
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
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
/** "CDO – Giám đốc Phát triển đối tác" → "CDO" trên thẻ nhỏ; chức danh đầy đủ ở khung chi tiết */
const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];

export type ExplorerGroup = { id: TeamGroup; label: string; head: ReactNode; people: Person[] };

export default function TeamExplorer({ data, groups, numberOf, total }: {
  data: SiteData; groups: ExplorerGroup[]; numberOf: Map<string, string>; total: number;
}) {
  const ordered = groups.flatMap(g => g.people);
  const groupOf = (id: string) => groups.find(g => g.people.some(p => p.id === id));
  const [selected, setSelected] = useState('');
  const [sheet, setSheet] = useState(false);
  const panel = useRef<HTMLElement>(null);

  // Mở sẵn người trong link (?nguoi=<mã>)
  useEffect(() => {
    const id = new URLSearchParams(location.search).get('nguoi');
    if (id) setSelected(id);
  }, []);
  // Lọc phòng ban làm người đang chọn biến mất → chọn người đầu danh sách
  const current = ordered.find(p => p.id === selected) || ordered[0];

  const choose = useCallback((id: string, openSheet = true) => {
    setSelected(id);
    const u = new URL(location.href);
    u.searchParams.set('nguoi', id);
    history.replaceState(null, '', u);
    if (openSheet && matchMedia('(max-width: 900px)').matches) setSheet(true);
  }, []);
  useEffect(() => {
    if (!sheet) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheet(false); };
    addEventListener('keydown', esc);
    document.documentElement.style.overflow = 'hidden';
    return () => { removeEventListener('keydown', esc); document.documentElement.style.overflow = ''; };
  }, [sheet]);

  if (!current) return null;
  const at = ordered.indexOf(current);
  const step = (d: number) => choose(ordered[(at + d + ordered.length) % ordered.length].id, false);
  const detail = staffDetailFor(data, current), photo = personPhoto(current), group = groupOf(current.id);

  return (
    <div className="tx">
      <div className="tx-list">
        {groups.map(g => (
          <section key={g.id} className="tx-group" aria-label={g.label}>
            {g.head}
            <div className="tx-cards">
              {g.people.map(p => {
                const ph = personPhoto(p);
                return (
                  <button key={p.id} type="button" className={`tx-card${p.id === current.id ? ' is-on' : ''}`} aria-pressed={p.id === current.id}
                    aria-controls="tx-detail" onClick={() => choose(p.id)}>
                    <span className="tx-card__media">
                      {ph ? <img src={ph} alt="" loading="lazy" style={cropStyle(p.crop)} /> : <span className="tx-card__ph">{initials(p.name)}</span>}
                      <span className="tx-card__no">{numberOf.get(p.id)}</span>
                    </span>
                    <span className="tx-card__name" {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</span>
                    <span className="tx-card__role">{shortRole(p.role)}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {sheet && <div className="tx-backdrop" onClick={() => setSheet(false)} aria-hidden="true" />}
      <aside id="tx-detail" ref={panel} className={`tx-detail${sheet ? ' is-open' : ''}`} aria-live="polite" aria-label={`Thông tin ${current.name}`}>
        <button type="button" className="tx-detail__close" aria-label="Đóng" onClick={() => setSheet(false)}><X size={20} /></button>
        <div key={current.id} className="tx-detail__inner">
          <div className="tx-detail__photo">
            {photo ? <img src={photo} alt={`Ảnh ${current.name}`} style={cropStyle(current.crop)} /> : <span className="tx-card__ph">{initials(current.name)}</span>}
            <span className="tx-detail__no">{numberOf.get(current.id)}<small>/{String(total).padStart(2, '0')}</small></span>
          </div>
          <div className="tx-detail__body">
            <p className="tx-detail__kicker">{group?.label}<i aria-hidden="true">·</i>{detail.departmentName}</p>
            <h2 className="tx-detail__name"><span {...cmsText(`rec.staff.${current.id}.name`, 'Họ tên', STAFF)}>{current.name}</span></h2>
            <p className="tx-detail__role" {...cmsText(`rec.staff.${current.id}.role`, 'Chức vụ', STAFF)}>{current.role}</p>
            <p className="tx-detail__bio">{detail.bio}</p>
            {detail.expertise.length > 0 && <ul className="tx-detail__chips">{detail.expertise.slice(0, 5).map((x, i) => <li key={i}>{x}</li>)}</ul>}
            <div className="tx-detail__btns">
              <Link className="tx-btn tx-btn--main" href={`/doi-ngu/${current.id}/`}>Xem hồ sơ năng lực <ArrowUpRight aria-hidden="true" /></Link>
              <Link className="tx-btn" href={`/lien-he/?ref=${encodeURIComponent(current.id)}`}><MessageCircle aria-hidden="true" /> Liên hệ tư vấn</Link>
            </div>
          </div>
          <nav className="tx-detail__nav" aria-label="Xem người khác">
            <button type="button" onClick={() => step(-1)} aria-label="Người trước"><ArrowLeft aria-hidden="true" /></button>
            <span>{at + 1} / {ordered.length}</span>
            <button type="button" onClick={() => step(1)} aria-label="Người tiếp theo"><ArrowRight aria-hidden="true" /></button>
          </nav>
        </div>
      </aside>
    </div>
  );
}
