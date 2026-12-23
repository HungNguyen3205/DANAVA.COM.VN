'use client';
/** Phần tương tác của nhóm khối B (components/site/campaign/blocks-b.tsx): nút chọn buổi, video tải khi bấm. */
import { useState } from 'react';
import { Play } from 'lucide-react';
import { pickSession } from '../webinar/WebinarForm';

/** Chọn buổi trong form đăng ký (#dang-ky) và cuộn tới form. Bản xem trước: không gửi analytics. */
export function PickSessionButton({ id, label, preview }: { id: string; label: string; preview: boolean }) {
  return <button type="button" className="cp-btn cp-btn--primary cpb-slot__btn" data-field="cta" onClick={() => pickSession(id, !preview)}>{label}</button>;
}

/** Video nhúng (YouTube không cookie / Vimeo): chỉ tải iframe khi người xem bấm phát. */
export function LiteVideo({ src, poster, title }: { src: string; poster: string; title: string }) {
  const [on, setOn] = useState(false);
  if (on) {
    const url = src + (src.includes('?') ? '&' : '?') + 'autoplay=1';
    return <iframe className="cpb-video__frame" src={url} title={title || 'Video'} allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />;
  }
  return (
    <button type="button" className="cpb-video__poster" onClick={() => setOn(true)} aria-label={`Phát video${title ? `: ${title}` : ''}`}>
      {poster ? <img src={poster} alt="" loading="lazy" /> : <span className="cpb-video__blank" aria-hidden="true" />}
      <span className="cpb-video__play" aria-hidden="true"><Play /></span>
    </button>
  );
}
