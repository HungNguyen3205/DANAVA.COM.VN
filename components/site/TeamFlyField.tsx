'use client';
/**
 * Khung "ảnh bay" trên đầu trang Đội ngũ (cảm hứng: trang About của Instrument): ảnh nhỏ của các thành viên bay
 * trong không gian 3D tiến về phía người xem — xa thì nhỏ, mờ; lại gần thì to dần, tỏa ra rồi biến mất, lặp liên tục.
 * Thuần CSS (perspective + translateZ). Vị trí tạo bằng bộ số ngẫu nhiên có hạt giống → server và trình duyệt giống nhau.
 * Nút tạm dừng; tự dừng khi người dùng bật "giảm chuyển động". CSS: app/(site)/site-team.css (tiền tố tf-).
 */
import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import type { Person } from '@/lib/content';
import { personPhoto } from '@/lib/media';
import { cropStyle } from '@/lib/image-crop';

const COUNT = 42;
function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export default function TeamFlyField({ people }: { people: Person[] }) {
  const [paused, setPaused] = useState(false);
  const withPhoto = people.filter(p => personPhoto(p));
  if (!withPhoto.length) return null;
  const r = rng(20261130);
  const items = Array.from({ length: COUNT }, (_, i) => {
    const p = withPhoto[i % withPhoto.length];
    const dur = 13 + r() * 9;
    return {
      key: `${p.id}-${i}`, p,
      style: {
        left: `${6 + r() * 88}%`, top: `${6 + r() * 88}%`,
        ['--s' as string]: `${30 + r() * 46}px`,
        ['--rot' as string]: `${(r() - .5) * 10}deg`,
        animationDuration: `${dur}s`, animationDelay: `${-r() * dur}s`
      }
    };
  });
  return (
    <div className={`tf${paused ? ' is-paused' : ''}`} aria-label="Đội ngũ DANAVA" role="img">
      <div className="tf__space" aria-hidden="true">
        {items.map(({ key, p, style }) => (
          <span key={key} className="tf__item" style={style}>
            <img src={personPhoto(p)} alt="" loading="lazy" style={cropStyle(p.crop)} />
          </span>
        ))}
      </div>
      <button type="button" className="tf__pause" onClick={() => setPaused(v => !v)} aria-label={paused ? 'Tiếp tục chuyển động' : 'Tạm dừng chuyển động'}>
        {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
      </button>
    </div>
  );
}
