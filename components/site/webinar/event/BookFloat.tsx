'use client';
/**
 * Nút nổi "Đặt chỗ ngay" của trang /webinar/ (kiểu nút "Vào website TRI ÂN"): hiện khi đã cuộn qua phần đầu trang,
 * ẩn khi khung đăng ký đang ở trong màn hình; bấm là cuộn tới form đăng ký. Dòng phụ là buổi gần nhất và số suất thật (trang truyền vào).
 */
import { useEffect, useState } from 'react';
import { ArrowDown, CalendarCheck } from 'lucide-react';

type Attrs = Record<`data-${string}`, string>;

export function BookFloat({ title, sub }: { title: { v: string; a: Attrs }; sub: string }) {
  const [past, setPast] = useState(false);
  const [atForm, setAtForm] = useState(false);
  useEffect(() => {
    const hero = document.querySelector('.wbx-hero');
    const form = document.getElementById('dang-ky');
    const ios: IntersectionObserver[] = [];
    if (hero) { const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { threshold: 0 }); io.observe(hero); ios.push(io); }
    if (form) { const io = new IntersectionObserver(([e]) => setAtForm(e.isIntersecting), { threshold: 0.15 }); io.observe(form); ios.push(io); }
    return () => ios.forEach(io => io.disconnect());
  }, []);
  const show = past && !atForm;
  return (
    <a className={`wbx-book${show ? ' is-on' : ''}`} href="#dang-ky" aria-hidden={!show || undefined} tabIndex={show ? undefined : -1}>
      <i aria-hidden="true"><CalendarCheck /></i>
      <span><b {...title.a}>{title.v}</b>{sub}</span>
      <ArrowDown aria-hidden="true" />
    </a>
  );
}
