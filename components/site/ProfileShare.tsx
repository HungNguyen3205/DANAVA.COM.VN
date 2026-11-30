'use client';
/** Thanh công cụ trên hồ sơ năng lực (trang nhiều khung): sao chép link, chia sẻ (điện thoại), lưu PDF / in. Danh thiếp dùng CardShare.tsx. */
import { useEffect, useState } from 'react';
import { Check, Link2, Printer, Share2 } from 'lucide-react';


export default function ProfileShare({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare('share' in navigator), []);
  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { prompt('Sao chép liên kết hồ sơ:', url); }
  }
  async function share() {
    try { await navigator.share({ title: `${name} · DANAVA`, url }); } catch { /* người dùng đóng hộp chia sẻ */ }
  }

  return (
    <div className="nl-share" role="toolbar" aria-label="Chia sẻ hồ sơ">
      <button type="button" onClick={copy}>{copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}{copied ? 'Đã sao chép' : 'Sao chép link'}</button>
      {canShare && <button type="button" onClick={share}><Share2 aria-hidden="true" />Chia sẻ</button>}
      <button type="button" onClick={() => print()}><Printer aria-hidden="true" />Lưu PDF</button>
    </div>
  );
}
