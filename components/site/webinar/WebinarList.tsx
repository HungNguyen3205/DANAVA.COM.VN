'use client';
/**
 * Trang /webinar/: webinar nổi bật + lưới thẻ, lọc theo nhóm (?nhom=), chủ đề (?chu-de=) và tìm theo tiêu đề / diễn giả / chủ đề.
 * Dữ liệu (kể cả số suất còn lại) tính ở máy chủ — lib/webinar-view.ts webinarCards().
 */
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { ArrowRight, CalendarDays, Clock, FileText, Mic, MonitorPlay, PlayCircle, Search, Users } from 'lucide-react';
import { CARD_STATUS, WEBINAR_KIND, WEBINAR_TOPICS, topicLabel, vnDate, vnRange } from '@/lib/webinar';
import type { WebinarCard } from '@/lib/webinar-view';

const GROUPS = [
  { id: '', label: 'Tất cả', test: () => true },
  { id: 'sap-dien-ra', label: 'Sắp diễn ra', test: (c: WebinarCard) => c.nextCount > 0 },
  { id: 'dinh-ky', label: 'Webinar định kỳ', test: (c: WebinarCard) => c.recurring },
  { id: 'workshop', label: 'Workshop chuyên đề', test: (c: WebinarCard) => c.kind === 'workshop' },
  { id: 'da-to-chuc', label: 'Đã tổ chức', test: (c: WebinarCard) => c.pastCount > 0 },
  { id: 'video', label: 'Video xem lại', test: (c: WebinarCard) => !!c.recordingUrl },
  { id: 'tai-lieu', label: 'Tài liệu chia sẻ', test: (c: WebinarCard) => c.documents.length > 0 }
] as const;

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

function Card({ c }: { c: WebinarCard }) {
  const href = `/webinar/${c.slug}/`;
  const open = c.status === 'open';
  return (
    <article className="wbl-card">
      <Link href={href} className="wbl-card__img" tabIndex={-1} aria-hidden="true">
        <img src={c.thumb} alt="" width={640} height={400} loading="lazy" />
        <span className={`wbl-status wbl-status--${c.status}`}>{CARD_STATUS[c.status]}</span>
      </Link>
      <div className="wbl-card__body">
        <p className="wbl-card__cat">{WEBINAR_KIND[c.kind as keyof typeof WEBINAR_KIND] || 'Webinar'}{c.topics[0] ? ` · ${topicLabel(c.topics[0])}` : ''}</p>
        <h3><Link href={href}>{c.title}</Link></h3>
        <p className="wbl-card__sum">{c.summary}</p>
        <ul className="wbl-card__meta">
          {c.next && <li><CalendarDays aria-hidden="true" />{vnDate(c.next.startsAt)} · {vnRange(c.next.startsAt, c.next.endsAt)}</li>}
          <li><Clock aria-hidden="true" />{c.durationMin} phút · {c.format}</li>
          {c.speakers.length > 0 && <li><Mic aria-hidden="true" />{c.speakers.join(', ')}</li>}
          {c.next && c.next.open && <li><Users aria-hidden="true" />{c.next.left > 0 ? `Còn ${c.next.left}/${c.next.capacity} suất` : 'Đã đủ suất · nhận danh sách chờ'}</li>}
        </ul>
        <div className="wbl-card__cta">
          {open ? <Link className="s-btn s-btn--primary" href={`${href}#dang-ky`}>Đăng ký miễn phí</Link>
            : c.status === 'replay' ? <a className="s-btn s-btn--primary" href={c.recordingUrl} target="_blank" rel="noopener"><PlayCircle aria-hidden="true" /> Xem lại</a>
              : <Link className="s-btn s-btn--secondary" href={href}>Xem chi tiết</Link>}
          {open && <Link className="wbl-card__more" href={href}>Chi tiết <ArrowRight aria-hidden="true" /></Link>}
        </div>
      </div>
    </article>
  );
}

export function WebinarList({ cards }: { cards: WebinarCard[] }) {
  const sp = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const group = GROUPS.find(g => g.id === (sp.get('nhom') || '')) || GROUPS[0];
  const topic = WEBINAR_TOPICS.some(t => t.id === sp.get('chu-de')) ? sp.get('chu-de')! : '';
  const [q, setQ] = useState('');
  const setParam = (k: string, v: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(k, v); else p.delete(k);
    const s = p.toString();
    router.replace(`${path}${s ? `?${s}` : ''}`, { scroll: false });
  };
  const featured = cards.find(c => c.featured && c.status === 'open') || null;
  const shown = useMemo(() => {
    const words = norm(q.trim()).split(/\s+/).filter(Boolean);
    return cards.filter(c => group.test(c) && (!topic || c.topics.includes(topic)) && (!words.length || (() => {
      const hay = norm([c.title, c.summary, ...c.speakers, ...c.topics.map(topicLabel)].join(' '));
      return words.every(w => hay.includes(w));
    })()));
  }, [cards, group, topic, q]);
  const docs = group.id === 'tai-lieu' ? shown.flatMap(c => c.documents.map(d => ({ ...d, from: c.title }))) : [];

  return (
    <>
      {featured && !q && !topic && !group.id && (
        <section className="wbl-feat" aria-labelledby="wbl-feat-t">
          <img src={featured.thumb} alt="" width={1280} height={800} />
          <div>
            <p className="wbl-feat__tag"><MonitorPlay aria-hidden="true" /> Webinar nổi bật · {CARD_STATUS[featured.status]}</p>
            <h2 id="wbl-feat-t">{featured.title}</h2>
            <p>{featured.summary}</p>
            {featured.next && <p className="wbl-feat__when"><CalendarDays aria-hidden="true" /> {vnDate(featured.next.startsAt)} · {vnRange(featured.next.startsAt, featured.next.endsAt)} · còn {featured.next.left}/{featured.next.capacity} suất</p>}
            <div className="wbl-feat__cta">
              <Link className="s-btn s-btn--primary" href={`/webinar/${featured.slug}/#dang-ky`}>Đăng ký miễn phí <ArrowRight aria-hidden="true" /></Link>
              <Link className="s-btn s-btn--secondary" href={`/webinar/${featured.slug}/`}>Xem chương trình</Link>
            </div>
          </div>
        </section>
      )}

      <div className="wbl-tools">
        <div className="wbl-groups" role="tablist" aria-label="Nhóm webinar">
          {GROUPS.map(g => {
            const n = cards.filter(g.test).length;
            return <button key={g.id || 'all'} type="button" role="tab" aria-selected={group.id === g.id} className={group.id === g.id ? 'is-on' : ''} onClick={() => setParam('nhom', g.id)}>{g.label}<small>{n}</small></button>;
          })}
        </div>
        <label className="wbl-search">
          <Search aria-hidden="true" />
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm theo tiêu đề, diễn giả, chủ đề…" aria-label="Tìm webinar" />
        </label>
      </div>
      <div className="wbl-topics" aria-label="Lọc theo chủ đề">
        <button type="button" className={!topic ? 'is-on' : ''} onClick={() => setParam('chu-de', '')}>Mọi chủ đề</button>
        {WEBINAR_TOPICS.map(t => <button key={t.id} type="button" className={topic === t.id ? 'is-on' : ''} aria-pressed={topic === t.id} onClick={() => setParam('chu-de', topic === t.id ? '' : t.id)}>{t.label}</button>)}
      </div>

      {group.id === 'tai-lieu' ? (
        docs.length ? (
          <ul className="wbl-docs">{docs.map(d => <li key={d.href}><a href={d.href} target={d.href.startsWith('https://') ? '_blank' : undefined} rel="noopener"><FileText aria-hidden="true" /><span><b>{d.title}</b><small>{d.from}</small></span></a></li>)}</ul>
        ) : <Empty text="Tài liệu sẽ được chia sẻ tại đây sau mỗi buổi webinar." />
      ) : shown.length ? (
        <div className="wbl-grid" aria-live="polite">{shown.map(c => <Card key={c.slug} c={c} />)}</div>
      ) : (
        <Empty text={q || topic ? 'Chưa có webinar khớp bộ lọc. Thử chủ đề khác hoặc xoá từ khoá tìm kiếm.' : group.id === 'video' ? 'Video xem lại sẽ có tại đây sau các buổi webinar.' : group.id === 'workshop' ? 'Workshop chuyên đề đang được chuẩn bị. Đăng ký webinar để nhận thông báo sớm nhất.' : 'Chưa có webinar trong nhóm này.'} />
      )}
    </>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="wbl-empty">
      <MonitorPlay aria-hidden="true" />
      <p>{text}</p>
      <Link className="s-btn s-btn--secondary" href="/webinar/">Xem tất cả webinar</Link>
    </div>
  );
}
