'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Bot } from 'lucide-react';
import { StCard } from './admin/SiteSettings';

/** Cài đặt website → Theo dõi & tích hợp: ANNA đã nối được AI chưa và cần cấu hình gì trên máy chủ. Không bao giờ hiện giá trị khóa. */
export function AnnaStatus() {
  const [ready, setReady] = useState<boolean | null>(null);
  useEffect(() => {
    fetch('/api/anna/', { cache: 'no-store' }).then(r => r.json()).then(v => setReady(!!v.ready)).catch(() => setReady(false));
  }, []);
  const pill = ready === null ? <span className="st-pill">Đang kiểm tra…</span>
    : ready ? <span className="st-pill is-on">Đã kết nối</span> : <span className="st-pill is-bad">Chưa hoạt động</span>;
  return (
    <StCard icon={<Bot size={18} />} title="Trợ lý ANNA · kết nối AI" aside={<div role="status" className="st-card__status">{pill}</div>}
      desc={ready === false ? 'Thiếu khóa API trên máy chủ hoặc ANNA đang tắt.' : 'Khóa API đặt trên máy chủ, không nhập và không hiển thị ở đây.'}>
      <ol className="st-steps">
        <li>Mở cPanel → <b>Setup Node.js App</b> → ứng dụng website.</li>
        <li>Thêm biến <code>GEMINI_API_KEY</code> (ưu tiên, model mặc định gemini-flash-latest) hoặc <code>ANTHROPIC_API_KEY</code>.</li>
        <li>Tùy chọn: <code>DANAVA_AI_MODEL</code>, <code>DANAVA_AI_DAILY_LIMIT</code> (mặc định 500 câu/ngày cho cả website). Bấm <b>Restart</b>.</li>
        <li>Hỏi thử ANNA một câu trên website: có khóa chưa chắc khóa còn hạn mức.</li>
      </ol>
      <p className="st-note">Lời chào, câu hỏi gợi ý và nguồn dữ liệu: <Link className="text-link" href="/admin/chinh-sua/?panel=site">Chỉnh sửa website → Thiết lập website → Widget ANNA</Link>. Câu trả lời chuẩn: <Link className="text-link" href="/admin/kho-tri-thuc/">Kho tri thức</Link>.</p>
    </StCard>
  );
}
