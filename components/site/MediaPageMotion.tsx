'use client';
/**
 * Hiệu ứng động toàn trang /thu-vien/ (GSAP + ScrollTrigger):
 * - Hero: tiêu đề, mô tả, số liệu chạy số (count-up), ảnh polaroid bay vào rồi lơ lửng.
 * - Cuộn trang: tiêu đề mục, nhóm video, thẻ video, thẻ ảnh và khối CTA cuối trang hiện mượt theo nhịp.
 * - Tự tắt toàn bộ chuyển động khi người dùng bật prefers-reduced-motion.
 */
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function MediaPageMotion() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.getElementById('main');
    if (!root) return;

    const ctx = gsap.context(() => {
      // 1) Hero entrance choreography
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
      const strip = root.querySelector('.md-collage');
      heroTl
        .from('.md-hero .s-crumbs', { y: 14, opacity: 0, duration: 0.45 })
        .from('.md-kicker', { y: 18, opacity: 0, duration: 0.45 }, '-=0.28')
        .from('.md-title', { y: 28, opacity: 0, duration: 0.65 }, '-=0.28')
        .from('.md-lead', { y: 22, opacity: 0, duration: 0.55 }, '-=0.38')
        .from('.md-facts > div', { y: 24, scale: 0.92, opacity: 0, duration: 0.55, stagger: 0.09, ease: 'back.out(1.4)', clearProps: 'transform' }, '-=0.4')
        .from('.md-collage > li', { y: 60, scale: 0.85, opacity: 0, duration: 0.85, stagger: 0.09, ease: 'back.out(1.4)', clearProps: 'transform,opacity' }, '-=0.42')
        .from('.md-hero__cta > *', { y: 16, opacity: 0, duration: 0.4, stagger: 0.08 }, '-=0.6')
        .add(() => { strip?.classList.add('md-collage--live'); });

      // 2) Count-up số liệu (Hình ảnh / Video / Nhóm ảnh)
      root.querySelectorAll<HTMLElement>('.md-facts dd').forEach((el, idx) => {
        const target = parseInt(el.textContent?.replace(/\D/g, '') || '0', 10);
        if (!target) return;
        const counter = { value: 0 };
        gsap.to(counter, {
          value: target,
          duration: Math.min(1.5, 0.75 + target / 350),
          delay: 0.25 + idx * 0.1,
          ease: 'power2.out',
          onUpdate: () => {
            el.textContent = String(Math.round(counter.value));
          }
        });
      });

      // 3) Thanh lọc nổi lên nhẹ
      gsap.from('.md-filter__row .md-chip', {
        y: 16,
        opacity: 0,
        duration: 0.45,
        stagger: 0.045,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: '.md-filter', start: 'top 95%', once: true }
      });

      // 4) Tiêu đề các mục lớn (.md-head)
      gsap.utils.toArray<HTMLElement>('.md-head').forEach(head => {
        gsap.from(head.children, {
          y: 26,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: head, start: 'top 90%', once: true }
        });
      });

      // 5) Đầu nhóm video + thẻ video nổi theo sóng khi cuộn tới
      gsap.utils.toArray<HTMLElement>('.md-video-group').forEach(group => {
        const head = group.querySelector('.md-video-group__head');
        if (head) {
          gsap.from(head, {
            y: 22,
            opacity: 0,
            duration: 0.55,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: group, start: 'top 90%', once: true }
          });
        }
        group.querySelectorAll<HTMLElement>('.md-reel').forEach(reel => {
          const cards = reel.querySelectorAll('.md-vid');
          if (!cards.length) return;
          gsap.from(cards, {
            y: 38,
            scale: 0.93,
            opacity: 0,
            duration: 0.65,
            stagger: 0.075,
            ease: 'back.out(1.2)',
            clearProps: 'transform,opacity',
            scrollTrigger: { trigger: reel, start: 'top 90%', once: true }
          });
        });
      });

      // 6) Lưới ảnh theo nhóm (album)
      gsap.utils.toArray<HTMLElement>('.md-grid').forEach(grid => {
        const items = grid.querySelectorAll('li');
        if (!items.length) return;
        gsap.from(items, {
          y: 42,
          scale: 0.94,
          opacity: 0,
          duration: 0.68,
          stagger: 0.065,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: grid, start: 'top 90%', once: true }
        });
      });

      // 7) Khối CTA cuối trang
      const cta = root.querySelector('.s-cta');
      if (cta) {
        gsap.from(cta, {
          y: 32,
          opacity: 0,
          duration: 0.7,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: { trigger: cta, start: 'top 92%', once: true }
        });
      }
    }, root);

    // Khi người dùng đổi bộ lọc hoặc bấm "Xem thêm", tạo hiệu ứng nổi cho các thẻ mới hiện ra
    const observer = new MutationObserver(records => {
      const added: HTMLElement[] = [];
      for (const rec of records) {
        rec.addedNodes.forEach(node => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches('.md-vid, .md-grid > li')) added.push(node);
          else node.querySelectorAll<HTMLElement>('.md-vid, .md-grid > li').forEach(el => added.push(el));
        });
      }
      if (added.length) {
        gsap.fromTo(
          added.slice(0, 24),
          { y: 26, scale: 0.94, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 0.48, stagger: 0.045, ease: 'back.out(1.2)', clearProps: 'transform,opacity' }
        );
      }
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, []);

  return null;
}
