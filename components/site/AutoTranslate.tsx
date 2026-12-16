'use client';
/**
 * Tự dịch khi xem trang bằng English / 日本語: gửi danh sách vùng chữ đang hiển thị (khóa data-cms) lên
 * app/api/i18n/fill; máy chủ dịch các câu chưa có bản dịch (đọc câu tiếng Việt từ bản đã xuất bản), lưu lại,
 * rồi trang tải lại phần nội dung (router.refresh — giữ vị trí cuộn). Lần xem sau hiện bản dịch ngay.
 * Không chạy với tiếng Việt và trong trình chỉnh trực tiếp của admin (?cms=1).
 */
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useLocale } from './LangSwitch';

const TEXT = { en: 'Translating this page…', ja: 'このページを翻訳しています…' } as const;
const REMEMBER_MS = 10 * 60_000;

function pagePaths(): string[] {
  const out = new Set<string>();
  document.querySelectorAll<HTMLElement>('[data-cms],[data-cms-link]').forEach(el => {
    const p = el.getAttribute('data-cms') || el.getAttribute('data-cms-link');
    if (p && p.length <= 120) out.add(p);
  });
  return [...out].sort();
}

export function AutoTranslate() {
  const loc = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (loc === 'vi' || new URLSearchParams(location.search).get('cms') === '1') return;
    let alive = true;
    let slow: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(async () => {
      const paths = pagePaths();
      if (!paths.length) return;
      // Vừa hỏi cho đúng trang này (không có gì mới để dịch / dịch lỗi) → không hỏi lại trong 10 phút
      const memo = `danava-fill:${loc}:${pathname}:${paths.length}`;
      try { if (Date.now() - Number(sessionStorage.getItem(memo) || 0) < REMEMBER_MS) return; } catch {}
      slow = setTimeout(() => { if (alive) setBusy(true); }, 700);
      try {
        const r = await fetch('/api/i18n/fill/', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ loc, paths }) });
        const out = r.ok ? await r.json() as { added?: number; pending?: number } : {};
        if (!alive) return;
        if (out.added) router.refresh();
        if (!out.pending) { try { sessionStorage.setItem(memo, String(Date.now())); } catch {} }
      } catch { /* mạng lỗi: trang giữ tiếng Việt cho các câu này */ }
      finally { clearTimeout(slow); if (alive) setBusy(false); }
    }, 400);
    return () => { alive = false; clearTimeout(timer); clearTimeout(slow); };
  }, [loc, pathname, router]);

  if (!busy || loc === 'vi') return null;
  return <div className="s-autotr" role="status" aria-live="polite"><span aria-hidden="true" />{TEXT[loc]}</div>;
}
