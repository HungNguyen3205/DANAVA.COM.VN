'use client';
/**
 * Dải ảnh đội ngũ trên đầu trang Đội ngũ (phong cách "Meet our team" tối giản; CSS: app/(site)/site-team.css, tiền tố ts-).
 *  - Thẻ xếp ngang theo vòng cung: thẻ ở giữa cao nhất, ra hai bên thấp dần.
 *  - Ảnh đen trắng; thẻ ở giữa (hoặc đang rê chuột) hiện màu, nền chuyển sắc, nổi lên.
 *  - Nhãn kính mờ: tên + chức danh. Bấm thẻ → hồ sơ năng lực.
 *  - Người sáng lập đứng giữa, các thành viên khác xếp xen kẽ hai bên. Kéo/cuộn ngang hoặc dùng nút mũi tên.
 */
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Person } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { getStaffInitials } from '@/lib/staff';
import { cropStyle } from '@/lib/image-crop';
import { cutoutOf } from '@/lib/team-seed';

const shortRole = (role: string) => role.split(/\s+[–-]\s+/)[0];
const initials = (name: string) => getStaffInitials(name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, ''));

/** Người đứng giữa = phần tử đầu; còn lại xếp xen kẽ trái/phải theo thứ tự (gần giữa = quan trọng hơn) */
function arrange(list: Person[]): Person[] {
  if (list.length < 3) return list;
  const [first, ...rest] = list;
  const left: Person[] = [], right: Person[] = [];
  rest.forEach((p, i) => (i % 2 ? left : right).push(p));
  return [...left.reverse(), first, ...right];
}

/** roleOf: chức danh theo ngôn ngữ đang xem (mặc định chức danh gốc) */
export default function TeamShowcase({ people, roleOf = p => p.role }: { people: Person[]; roleOf?: (p: Person) => string }) {
  const row = useMemo(() => arrange(people), [people]);
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(-1);

  // Vòng cung + thẻ ở giữa: tính theo vị trí từng thẻ so với giữa khung
  const layout = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const mid = el.scrollLeft + el.clientWidth / 2;
    let best = 0, bestD = Infinity;
    [...el.children].forEach((c, i) => {
      const card = c as HTMLElement;
      const d = (card.offsetLeft + card.offsetWidth / 2 - mid) / card.offsetWidth;
      card.style.setProperty('--ts-y', `${Math.min(70, d * d * 12)}px`);
      card.style.setProperty('--ts-r', `${Math.max(-6, Math.min(6, d * 1.4))}deg`);
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
    });
    setActive(best);
  }, []);

  // Mở trang: đặt người đứng giữa vào chính giữa khung
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    // Đặt người đứng giữa vào chính giữa; chạy lại sau khi ảnh/phông chữ tải xong (bề rộng thẻ có thể đổi)
    const toCenter = () => {
      const center = el.children[Math.max(0, row.indexOf(people[0]))] as HTMLElement | undefined;
      if (center) el.scrollLeft = center.offsetLeft + center.offsetWidth / 2 - el.clientWidth / 2;
      layout();
    };
    toCenter();
    const t = setTimeout(toCenter, 400);
    addEventListener('load', toCenter, { once: true });
    let raf = 0;
    const on = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(layout); };
    el.addEventListener('scroll', on, { passive: true });
    addEventListener('resize', on);
    return () => { clearTimeout(t); el.removeEventListener('scroll', on); removeEventListener('resize', on); removeEventListener('load', toCenter); cancelAnimationFrame(raf); };
  }, [row, people, layout]);

  // Kéo bằng chuột (máy tính); điện thoại cuộn ngang tự nhiên
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const step = (dir: number) => {
    const el = track.current, card = el?.children[0] as HTMLElement | undefined;
    if (el && card) el.scrollBy({ left: dir * (card.offsetWidth + 20), behavior: 'smooth' });
  };

  if (!row.length) return null;
  return (
    <div className="ts">
      <div
        ref={track}
        className="ts-track"
        onPointerDown={e => { if (e.pointerType === 'mouse') drag.current = { x: e.clientX, left: track.current!.scrollLeft, moved: false }; }}
        onPointerMove={e => {
          const d = drag.current;
          if (!d || !track.current) return;
          if (Math.abs(e.clientX - d.x) > 4) { d.moved = true; track.current.classList.add('is-drag'); }
          track.current.scrollLeft = d.left - (e.clientX - d.x);
        }}
        onPointerUp={() => { setTimeout(() => { drag.current = null; }, 0); track.current?.classList.remove('is-drag'); }}
        onPointerLeave={() => { drag.current = null; track.current?.classList.remove('is-drag'); }}
        onClickCapture={e => { if (drag.current?.moved) { e.preventDefault(); e.stopPropagation(); } }}
      >
        {row.map((p, i) => {
          const photo = personPhoto(p), cut = cutoutOf(photo);
          return (
            <Link key={p.id} href={`/doi-ngu/${p.id}/`} className={`ts-card${i === active ? ' is-active' : ''}${cut ? ' is-cut' : ''}`} draggable={false}>
              <span className="ts-card__media">
                {photo ? <img src={cut || photo} alt={`Ảnh ${p.name}`} draggable={false} loading={Math.abs(i - row.length / 2) < 4 ? 'eager' : 'lazy'} style={cropStyle(p.crop)} />
                  : <span className="ts-card__ph">{initials(p.name)}</span>}
              </span>
              <span className="ts-card__label">
                <b>{p.name}</b>
                <small>{shortRole(roleOf(p))}</small>
              </span>
            </Link>
          );
        })}
      </div>
      <div className="ts-nav">
        <button type="button" aria-label="Xem người bên trái" onClick={() => step(-1)}><ArrowLeft aria-hidden="true" /></button>
        <button type="button" aria-label="Xem người bên phải" onClick={() => step(1)}><ArrowRight aria-hidden="true" /></button>
      </div>
    </div>
  );
}
