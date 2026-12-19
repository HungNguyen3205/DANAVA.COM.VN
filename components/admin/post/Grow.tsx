'use client';
import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';

/** Ô chữ tự cao theo nội dung. Dùng textarea thật nên gõ tiếng Việt (Telex/VNI), trình đọc màn hình và sửa lỗi chính tả hoạt động bình thường. */
export const Grow = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Grow({ className = '', ...rest }, outer) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useImperativeHandle(outer, () => ref.current!);
  const fit = () => { const e = ref.current; if (!e) return; e.style.height = '0px'; e.style.height = `${e.scrollHeight}px`; };
  useLayoutEffect(fit, [rest.value]);
  useLayoutEffect(() => {
    const e = ref.current; if (!e) return;
    let w = e.clientWidth;
    const o = new ResizeObserver(() => { if (e.clientWidth !== w) { w = e.clientWidth; fit(); } });
    o.observe(e);
    return () => o.disconnect();
  }, []);
  return <textarea ref={ref} rows={1} className={`pe-grow ${className}`} {...rest} />;
});
