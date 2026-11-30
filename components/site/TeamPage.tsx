'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useSite } from '../SiteStore';
import { personPhoto } from '@/lib/media';
import { STAFF_DEPARTMENTS, getStaffInitials, type StaffDeptId } from '@/lib/staff';
import { staffDetailFor } from '@/lib/blocks';
import { verifiedProjects } from '@/lib/verified-projects';
import type { Person, Project } from '@/lib/content';
import { Crumbs, SectionHeading, CtaBand } from './ui';
import { pageCopy } from '@/lib/blocks';
import { rich } from './rich';
import { cmsText, ct } from './cms';

const STAFF = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
const PROJECT = { scope: 'record', scopeLabel: 'Hồ sơ dự án' } as const;

export function StaffAvatar({ person, size = 'lg' }: { person: Pick<Person, 'id' | 'name' | 'image' | 'role' | 'visible'>; size?: 'lg' | 'xl' }) {
  const photo = personPhoto(person as Person);
  return (
    <span className={`s-avatar s-team-avatar s-team-avatar--${size}`}>
      {photo ? <img src={photo} alt={`Ảnh ${person.name}`} loading="lazy" /> : <span aria-hidden="true">{getStaffInitials(person.name)}</span>}
    </span>
  );
}

export default function TeamPage() {
  const { data } = useSite();
  const copy = pageCopy(data, 'doi-ngu');
  const [dept, setDept] = useState<StaffDeptId>('all');
  const staff = useMemo(() => data.staff.filter(p => p.visible), [data.staff]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: staff.length };
    staff.forEach(p => { const d = staffDetailFor(data, p).departmentId; map[d] = (map[d] || 0) + 1; });
    return map;
  }, [staff]);

  const shown = dept === 'all' ? staff : staff.filter(p => staffDetailFor(data, p).departmentId === dept);
  // Nhóm theo chức danh: người sáng lập (CEO) → ban điều hành (C-level, giám đốc) → đội ngũ → ban cố vấn
  const groups = useMemo(() => {
    const out = { founder: [] as Person[], leaders: [] as Person[], team: [] as Person[], advisors: [] as Person[] };
    for (const p of shown) {
      if (/cố vấn|advisor/i.test(p.role)) out.advisors.push(p);
      else if (!out.founder.length && /founder\s*&\s*ceo|^ceo\b|nhà sáng lập/i.test(p.role)) out.founder.push(p);
      else if (/founder|\b(ceo|cto|cfo|cdo|cmo|coo)\b|giám đốc|director|trưởng/i.test(p.role)) out.leaders.push(p);
      else out.team.push(p);
    }
    return out;
  }, [shown]);
  const tabs = STAFF_DEPARTMENTS.filter(d => d.id === 'all' || counts[d.id]);

  const projects: Project[] = useMemo(() => {
    const list = (data.projects && data.projects.length ? data.projects : verifiedProjects).filter(p => p.published);
    return [...list.filter(p => p.featured), ...list.filter(p => !p.featured)].slice(0, 3);
  }, [data.projects]);
  // Dự án lấy từ dữ liệu (không phải danh sách mặc định) mới sửa được trên trang
  const projectsEditable = !!(data.projects && data.projects.length);

  const t = (k: string, def: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `team.${k}`, def, label, opts);
  const cardCta = t('card.cta', 'Xem hồ sơ', 'Chữ liên kết thẻ');
  const empty = t('empty', 'Chưa có hồ sơ công khai trong phòng ban này.', 'Thông báo trống');
  const pjEyebrow = t('projects.eyebrow', 'Dự án tiêu biểu', 'Dòng chữ nhỏ');
  const pjTitle = t('projects.title', 'Đội ngũ đã cùng làm', 'Tiêu đề');
  const pjLead = t('projects.lead', 'Các dự án triển khai thực tế, có thể đối chiếu trên trang Dự án.', 'Câu dẫn', { multiline: true });
  const pjButton = t('projects.button', 'Tất cả dự án', 'Nút');
  const leadKicker = t('groups.leaders.kicker', 'BAN ĐIỀU HÀNH', 'Nhóm: dòng chữ nhỏ');
  const leadTitle = t('groups.leaders.title', 'Những người dẫn dắt DANAVA', 'Nhóm: tiêu đề');
  const teamKicker = t('groups.team.kicker', 'ĐỘI NGŨ & CỐ VẤN', 'Nhóm: dòng chữ nhỏ');
  const teamTitle = t('groups.team.title', 'Đồng hành cùng khách hàng mỗi ngày', 'Nhóm: tiêu đề');
  const advBadge = t('groups.advisors.badge', 'Cố vấn', 'Nhãn thẻ cố vấn');

  /**
   * Thẻ ảnh dọc: tên, chức danh trên nền ảnh; rê chuột hiện chuyên môn + nút xem hồ sơ.
   * hero = người sáng lập (thẻ lớn 2×2 ô, luôn hiện lời giới thiệu); badge = nhãn góc (mặc định: phòng ban).
   */
  function Portrait({ p, hero, badge }: { p: Person; hero?: boolean; badge?: string }) {
    const detail = staffDetailFor(data, p), photo = personPhoto(p);
    return (
      <article className={`tm-card${hero ? ' tm-card--hero' : ''}${badge ? ' tm-card--advisor' : ''}`}>
        <span className="tm-card__media">
          {photo ? <img src={photo} alt={`Ảnh ${p.name}`} loading={hero ? 'eager' : 'lazy'} /> : <span className="tm-card__ph">{getStaffInitials(p.name)}</span>}
        </span>
        <span className="tm-card__dept">{badge || detail.departmentName}</span>
        <div className="tm-card__info">
          {hero && <p className="tm-card__kicker">{detail.departmentKicker}</p>}
          <h3 className="tm-card__name"><Link className="s-card__cover" href={`/doi-ngu/${p.id}/`}><span {...cmsText(`rec.staff.${p.id}.name`, 'Họ tên', STAFF)}>{p.name}</span></Link></h3>
          <p className="tm-card__role" {...cmsText(`rec.staff.${p.id}.role`, 'Chức vụ', STAFF)}>{p.role}</p>
          {hero
            ? <p className="tm-card__bio">{detail.bio}</p>
            : <p className="tm-card__more">{detail.expertise.slice(0, 3).join(' · ')}</p>}
          <span className="tm-card__cta"><span {...cardCta.a}>{cardCta.v}</span><ArrowRight aria-hidden="true" /></span>
        </div>
      </article>
    );
  }

  return (
    <main id="main">
      {/* Đầu trang + danh sách chung một nền liền mạch (app/(site)/site-team.css) */}
      <div className="tm-page">
      <header className="tm-hero">
        <div className="s-container">
          <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { href: '/ve-danava/', label: 'Về DANAVA' }, { label: 'Đội ngũ' }]} />
          <p className="tm-hero__eyebrow"><span {...cmsText('pages.doi-ngu.kicker', 'Dòng chữ nhỏ')}>{copy.kicker}</span></p>
          <h1 className="tm-hero__title"><span {...cmsText('pages.doi-ngu.title', 'Tiêu đề trang', { rich: true })}>{rich(copy.title)}</span></h1>
          {copy.lead && <p className="tm-hero__lead"><span {...cmsText('pages.doi-ngu.lead', 'Câu dẫn', { multiline: true })}>{copy.lead}</span></p>}
          <div className="tm-hero__meta">
            <span className="tm-faces" aria-hidden="true">
              {staff.slice(0, 7).map(p => {
                const photo = personPhoto(p);
                return <span key={p.id} className="tm-face">{photo ? <img src={photo} alt="" /> : getStaffInitials(p.name)}</span>;
              })}
            </span>
            <span className="tm-hero__stats">
              <b>{staff.length}</b> thành viên<i aria-hidden="true">·</i><b>{tabs.length - 1}</b> phòng ban<i aria-hidden="true">·</i>Đà Nẵng, Việt Nam
            </span>
          </div>
        </div>
      </header>

      <section className="tm-list" aria-label="Danh sách nhân sự">
        <div className="s-container">
          {tabs.length > 2 && (
            <div className="s-tabs s-team-tabs" role="tablist" aria-label="Lọc theo phòng ban">
              {tabs.map(d => {
                const tab = t(`tabs.${d.id}`, d.id === 'all' ? 'Tất cả' : d.label, 'Tên phòng ban (bộ lọc)');
                return (
                <button key={d.id} type="button" role="tab" className="s-tab" aria-selected={dept === d.id} onClick={() => setDept(d.id)}>
                  <span {...tab.a}>{tab.v}</span><span className="s-tab__count">{counts[d.id] || 0}</span>
                </button>
                );
              })}
            </div>
          )}

          {shown.length ? (
            <div className="tm">
              {(groups.founder.length + groups.leaders.length) > 0 && (
                <section className="tm-group" aria-label={leadTitle.v}>
                  <header className="tm-group__head"><p className="tm-kicker" {...leadKicker.a}>{leadKicker.v}</p><h2 {...leadTitle.a}>{leadTitle.v}</h2></header>
                  {/* Người sáng lập: thẻ lớn 2×2 ô bên trái; ban điều hành xếp 2×2 bên phải */}
                  <div className="tm-grid">
                    {groups.founder.map(p => <Portrait key={p.id} p={p} hero />)}
                    {groups.leaders.map(p => <Portrait key={p.id} p={p} />)}
                  </div>
                </section>
              )}

              {(groups.team.length + groups.advisors.length) > 0 && (
                <section className="tm-group" aria-label={teamTitle.v}>
                  <header className="tm-group__head"><p className="tm-kicker" {...teamKicker.a}>{teamKicker.v}</p><h2 {...teamTitle.a}>{teamTitle.v}</h2></header>
                  <div className="tm-grid">
                    {groups.team.map(p => <Portrait key={p.id} p={p} />)}
                    {groups.advisors.map(p => <Portrait key={p.id} p={p} badge={advBadge.v} />)}
                  </div>
                </section>
              )}
            </div>
          ) : (
            <p className="s-empty" {...empty.a}>{empty.v}</p>
          )}
        </div>
      </section>

      </div>

      {projects.length > 0 && (
        <section className="s-section s-section--soft" aria-labelledby="s-team-projects">
          <div className="s-container">
            <SectionHeading
              id="s-team-projects"
              eyebrow={<span {...pjEyebrow.a}>{pjEyebrow.v}</span>}
              title={<span {...pjTitle.a}>{pjTitle.v}</span>}
              lead={<span {...pjLead.a}>{pjLead.v}</span>}
              action={<Link className="s-btn s-btn--secondary" href="/du-an/"><span {...pjButton.a}>{pjButton.v}</span></Link>}
            />
            <div className="s-grid s-grid--3 s-snap">
              {projects.map(p => (
                <article key={p.id} className="s-card s-card--link">
                  <div className="s-card__media">{p.image && <img src={p.image} alt="" loading="lazy" />}</div>
                  <div className="s-card__body">
                    <p className="s-card__tag" {...(projectsEditable ? cmsText(`rec.projects.${p.id}.category`, 'Lĩnh vực dự án', PROJECT) : {})}>{p.category}</p>
                    <h3 className="s-card__title"><Link className="s-card__cover" href={`/du-an/${p.slug}/`}><span {...(projectsEditable ? cmsText(`rec.projects.${p.id}.title`, 'Tên dự án', PROJECT) : {})}>{p.title}</span></Link></h3>
                    <p className="s-card__text" {...(projectsEditable ? cmsText(`rec.projects.${p.id}.client`, 'Khách hàng', PROJECT) : {})}>{p.client}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand data={data} cms={{ title: 'pages.doi-ngu.ctaTitle', lead: copy.ctaLead ? 'pages.doi-ngu.ctaLead' : 'pages.mac-dinh.ctaLead' }} title={rich(copy.ctaTitle)} lead={copy.ctaLead || pageCopy(data, 'mac-dinh').ctaLead} />
    </main>
  );
}
