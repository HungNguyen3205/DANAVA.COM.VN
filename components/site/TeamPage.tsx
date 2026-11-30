'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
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
import TeamExplorer from './TeamExplorer';
import TeamShowcase from './TeamShowcase';
import TeamSpotlight from './TeamSpotlight';
import { ABOUT_DANAVA } from '@/lib/about-danava';
import { Layers, Sparkle, UserRound, Users } from 'lucide-react';
import { homePartners } from '@/lib/site-queries';
import { markOf } from '@/lib/partner-marks';
import { TEAM_GROUPS, groupOf, type TeamGroup } from '@/lib/team-seed';
import { groupLabel, staffRole } from '@/lib/team-i18n';
import { cropStyle } from '@/lib/image-crop';

const STAFF = { scope: 'record', scopeLabel: 'Hồ sơ nhân sự' } as const;
const PROJECT = { scope: 'record', scopeLabel: 'Hồ sơ dự án' } as const;

export function StaffAvatar({ person, size = 'lg' }: { person: Pick<Person, 'id' | 'name' | 'image' | 'role' | 'visible' | 'crop'>; size?: 'lg' | 'xl' }) {
  const photo = personPhoto(person as Person);
  return (
    <span className={`s-avatar s-team-avatar s-team-avatar--${size}`}>
      {photo ? <img src={photo} alt={`Ảnh ${person.name}`} loading="lazy" style={cropStyle(person.crop)} /> : <span aria-hidden="true">{getStaffInitials(person.name)}</span>}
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
  // 3 nhóm (lib/team-seed.ts TEAM_GROUPS + groupOf); trong nhóm giữ thứ tự của quản trị viên
  const byGroup = (list: Person[]) => TEAM_GROUPS.map(g => ({ ...g, people: list.filter(p => groupOf(p) === g.id) }));
  // Dải ảnh & thẻ nổi bật: Ban lãnh đạo trước → người sáng lập (Lê Tấn Thành) đứng giữa khi mở trang
  const stage = (list: Person[]) => [...list.filter(p => groupOf(p) === 'lanh-dao'), ...list.filter(p => groupOf(p) !== 'lanh-dao')];
  // Số thứ tự 01, 02… cố định theo danh sách đầy đủ (lọc phòng ban không làm đổi số)
  const numberOf = useMemo(() => {
    const ordered = byGroup(staff).flatMap(g => g.people);
    return new Map(ordered.map((p, i) => [p.id, String(i + 1).padStart(2, '0')]));
  }, [staff]);
  const groups = byGroup(shown).filter(g => g.people.length);
  const tabs = STAFF_DEPARTMENTS.filter(d => d.id === 'all' || counts[d.id]);

  const projects: Project[] = useMemo(() => {
    const list = (data.projects && data.projects.length ? data.projects : verifiedProjects).filter(p => p.published);
    return [...list.filter(p => p.featured), ...list.filter(p => !p.featured)].slice(0, 3);
  }, [data.projects]);
  // Dự án lấy từ dữ liệu (không phải danh sách mặc định) mới sửa được trên trang
  const projectsEditable = !!(data.projects && data.projects.length);

  const t = (k: string, def: string, label: string, opts: { rich?: boolean; multiline?: boolean } = {}) => ct(data, `team.${k}`, def, label, opts);
  const empty = t('empty', 'Chưa có hồ sơ công khai trong phòng ban này.', 'Thông báo trống');
  const pjEyebrow = t('projects.eyebrow', 'Dự án tiêu biểu', 'Dòng chữ nhỏ');
  const pjTitle = t('projects.title', 'Đội ngũ đã cùng làm', 'Tiêu đề');
  const pjLead = t('projects.lead', 'Các dự án triển khai thực tế, có thể đối chiếu trên trang Dự án.', 'Câu dẫn', { multiline: true });
  const pjButton = t('projects.button', 'Tất cả dự án', 'Nút');
  const heroList = t('hero.list', 'Xem toàn bộ đội ngũ', 'Đầu trang: nút xem danh sách');
  const heroCta = t('hero.cta', 'Nhận tư vấn', 'Đầu trang: nút liên hệ');
  const statMembers = t('hero.stat.members', 'thành viên & chuyên gia', 'Số liệu: thành viên');
  const statGroups = t('hero.stat.groups', 'cố vấn · lãnh đạo · quản lý & chuyên viên', 'Số liệu: các nhóm');
  const statGroupsShort = t('hero.stat.groupsShort', 'nhóm chuyên môn', 'Số liệu: các nhóm (bản ngắn, điện thoại)');
  const statSince = t('hero.stat.since', 'đồng hành cộng đồng Wellness', 'Số liệu: năm bắt đầu');
  const logosTitle = t('hero.logos', 'Đồng hành cùng các thương hiệu', 'Đầu trang: tiêu đề dải logo');
  // Logo đối tác đã xác minh (giống khối logo trang chủ)
  const logos = useMemo(() => homePartners(data).filter(c => c.logo).slice(0, 14).map(c => ({ name: c.name, src: markOf(c.logo).src })), [data]);
  const groupText = (g: TeamGroup, label: string, title: string) => ({
    kicker: t(`groups.${g}.kicker`, label, 'Nhóm: dòng chữ nhỏ'),
    title: t(`groups.${g}.title`, title, 'Nhóm: tiêu đề')
  });

  return (
    <main id="main">
      {/* Đầu trang + danh sách chung một nền liền mạch (app/(site)/site-team.css) */}
      <div className="tm-page">
      <header className="tm-hero tm-hero--split">
        <div className="tm-dots tm-dots--left" aria-hidden="true" />
        <div className="tm-blob tm-blob--a" aria-hidden="true" />
        {/* Mảng màu trang trí: cam góc trên phải, navy bên phải, viên cam nhỏ */}
        <span className="tm-shape tm-shape--orange" aria-hidden="true" />
        <span className="tm-shape tm-shape--navy" aria-hidden="true" />
        <span className="tm-pill tm-pill--a" aria-hidden="true" />
        <span className="tm-pill tm-pill--b" aria-hidden="true" />
        <span className="tm-pill tm-pill--c" aria-hidden="true" />
        <div className="tm-hero__top">
        <div className="s-container tm-split">
          <div className="tm-hero__text tm-split__text">
          <Crumbs data={data} items={[{ href: '/', label: 'Trang chủ' }, { href: '/ve-danava/', label: 'Về DANAVA' }, { label: 'Đội ngũ' }]} />
          <h1 className="tm-hero__title">
            <span {...cmsText('pages.doi-ngu.title', 'Tiêu đề trang', { rich: true })}>{rich(copy.title)}</span>
            {/* Nét cọ cam dưới tiêu đề + lấp lánh */}
            <svg className="tm-swoosh" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 16 C 90 4, 200 4, 396 12" /></svg>
            <svg className="tm-spark tm-spark--a" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" /></svg>
            <svg className="tm-spark tm-spark--b" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 0 L14 10 L24 12 L14 14 L12 24 L10 14 L0 12 L10 10 Z" /></svg>
          </h1>
          {copy.lead && <p className="tm-hero__lead"><span {...cmsText('pages.doi-ngu.lead', 'Câu dẫn', { multiline: true })}>{copy.lead}</span></p>}
          <div className="tm-hero__btns">
            <a className="tm-btn tm-btn--ghost" href="#danh-sach-doi-ngu"><span className="tm-btn__play" aria-hidden="true"><Users /></span><span {...heroList.a}>{heroList.v}</span></a>
            <Link className="tm-btn tm-btn--dark" href="/lien-he/"><span {...heroCta.a}>{heroCta.v}</span></Link>
          </div>
          {/* Điểm nhấn: 3 thẻ số liệu thật (số thành viên, số nhóm, năm bắt đầu) */}
          <ul className="tm-stats">
            <li className="tm-stat">
              <span className="tm-stack" aria-hidden="true">
                {staff.slice(0, 5).map(p => {
                  const ph = personPhoto(p);
                  return <span key={p.id} className="tm-stack__face">{ph ? <img src={ph} alt="" style={cropStyle(p.crop)} /> : getStaffInitials(p.name)}</span>;
                })}
              </span>
              <span className="tm-stat__mico" aria-hidden="true"><UserRound /></span>
              <span><b>{staff.length}</b><small {...statMembers.a}>{statMembers.v}</small></span>
            </li>
            <li className="tm-stat">
              <span className="tm-stat__ico" aria-hidden="true"><Users /></span>
              <span className="tm-stat__mico" aria-hidden="true"><Layers /></span>
              <span><b>{TEAM_GROUPS.length}</b><small className="tm-stat__long" {...statGroups.a}>{statGroups.v}</small><small className="tm-stat__short" {...statGroupsShort.a}>{statGroupsShort.v}</small></span>
            </li>
            <li className="tm-stat">
              <span className="tm-stat__ico" aria-hidden="true"><Sparkle /></span>
              <span className="tm-stat__mico" aria-hidden="true"><Sparkle /></span>
              <span><b>{ABOUT_DANAVA.story[0].year}</b><small {...statSince.a}>{statSince.v}</small></span>
            </li>
          </ul>
          </div>
          {/* Cột phải: một người nổi bật (components/site/TeamSpotlight.tsx) */}
          <div className="tm-split__stage">
            <TeamSpotlight people={stage(staff)} roleOf={p => staffRole(data, p)} />
          </div>
        </div>
        </div>
        {/* Dải ảnh lướt toàn bộ đội ngũ, full chiều ngang dưới màn hình đầu */}
        <TeamShowcase people={stage(staff)} roleOf={p => staffRole(data, p)} />
        {logos.length > 0 && (
          <div className="tm-logos">
            <p {...logosTitle.a}>{logosTitle.v}</p>
            <div className="tm-logos__track" aria-label="Thương hiệu đã đồng hành cùng DANAVA">
              <div className="tm-logos__run">
                {[...logos, ...logos].map((l, i) => <img key={i} src={l.src} alt={i < logos.length ? l.name : ''} aria-hidden={i >= logos.length} loading="lazy" />)}
              </div>
            </div>
          </div>
        )}
      </header>

      <section className="tm-list" id="danh-sach-doi-ngu" aria-label="Danh sách nhân sự">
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
            <TeamExplorer data={data} numberOf={numberOf} total={staff.length} groups={groups.map(g => {
              const text = groupText(g.id, `${g.no}. ${g.label}`, g.title);
              return {
                id: g.id, label: groupLabel(data, g.id, g.label), people: g.people,
                head: <header className="tx-group__head"><p className="tm-kicker" {...text.kicker.a}>{text.kicker.v}</p><h2 {...text.title.a}>{text.title.v}</h2></header>
              };
            })} />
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
