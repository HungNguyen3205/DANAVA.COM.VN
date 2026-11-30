'use client';
/**
 * Khung HTML/CSS do thành viên tự nhập (hồ sơ năng lực). An toàn: iframe sandbox KHÔNG có allow-scripts / allow-forms
 * → mã không chạy JavaScript, không gửi biểu mẫu, không đụng tới trang chính. allow-same-origin chỉ để trang chính
 * đo chiều cao nội dung (không có script nào trong khung dùng được quyền này). Liên kết mở tab mới.
 */
import { useEffect, useRef } from 'react';

const wrap = (html: string) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base target="_blank">
<style>html,body{margin:0}body{display:flow-root;font-family:'Be Vietnam Pro',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#18234f;line-height:1.6}img{max-width:100%;height:auto}</style>
</head><body>${html.replace(/<script[\s\S]*?<\/script>/gi, '')}</body></html>`;

export default function HtmlFrame({ html, title }: { html: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const f = ref.current;
    if (!f) return;
    let ro: ResizeObserver | null = null;
    const fit = () => {
      const doc = f.contentDocument;
      if (!doc?.body) return;
      // Chiều cao nội dung thật (html luôn cao bằng khung nên không đo html)
      f.style.height = `${Math.max(24, Math.ceil(doc.body.scrollHeight))}px`;
    };
    const onLoad = () => {
      fit();
      ro?.disconnect();
      const body = f.contentDocument?.body;
      if (body && 'ResizeObserver' in window) { ro = new ResizeObserver(fit); ro.observe(body); }
    };
    f.addEventListener('load', onLoad);
    onLoad();
    return () => { f.removeEventListener('load', onLoad); ro?.disconnect(); };
  }, [html]);
  return (
    <iframe
      ref={ref}
      className="nl-html"
      title={title}
      srcDoc={wrap(html)}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
    />
  );
}
