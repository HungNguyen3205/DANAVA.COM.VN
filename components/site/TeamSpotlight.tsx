'use client';
/**
 * Một người nổi bật ở góc phải đầu trang Đội ngũ (cùng kiểu thẻ với dải ảnh TeamShowcase, chỉ to hơn).
 *  - Bắt đầu từ người đầu danh sách (người sáng lập), tự đổi người sau vài giây; dừng khi rê chuột / bấm nút.
 *  - Bấm thẻ → hồ sơ năng lực. CSS: app/(site)/site-team.css (tiền tố tsp-).
 */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Person } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { getStaffInitials } from '@/lib/staff';
import { cropStyle } from '@/lib/image-crop';
import { liftStyle, personCutout } from '@/lib/team-seed';

const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
const initials = (name: string) => getStaffInitials(name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''));
const DELAY = 5000;

/** roleOf: chức danh theo ngôn ngữ đang xem (mặc định chức danh gốc) */
export default function TeamSpotlight({ people, roleOf = p => p.role }: { people: Person[]; roleOf?: (p: Person) => string }) {
  const [i, setI] = useState(0);
  const [hold, setHold] = useState(false);
  const n = people.length;

  useEffect(() => {
    if (hold || n < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setTimeout(() => setI(v => (v + 1) % n), DELAY);
    return () => clearTimeout(t);
  }, [i, hold, n]);

  if (!n) return null;
  const p = people[i % n], photo = personPhoto(p), cut = personCutout(photo, p);
  const go = (d: number) => { setHold(true); setI(v => (v + d + n) % n); };
  return (
    <div className="tsp" onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)}>
      <Link key={p.id} href={`/doi-ngu/${p.id}/`} className={`ts-card is-active tsp-card${cut ? ' is-cut' : ''}`} style={liftStyle(p)}>
        <span className="ts-card__media">
          {photo ? <img src={cut || photo} alt={`Ảnh ${p.name}`} style={cropStyle(p.crop)} />
            : <span className="ts-card__ph">{initials(p.name)}</span>}
        </span>
        <span className="ts-card__label">
          <b>{p.name}</b>
          <small>{shortRole(roleOf(p))}</small>
        </span>
      </Link>
      {n > 1 && (
        <div className="ts-nav tsp-nav">
          <button type="button" aria-label="Người trước" onClick={() => go(-1)}><ArrowLeft aria-hidden="true" /></button>
          <span className="tsp-count" aria-live="polite">{i + 1} / {n}</span>
          <button type="button" aria-label="Người tiếp theo" onClick={() => go(1)}><ArrowRight aria-hidden="true" /></button>
        </div>
      )}
    </div>
  );
}
