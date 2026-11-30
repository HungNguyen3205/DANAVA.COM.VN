'use client';
/**
 * Chia sẻ hồ sơ năng lực: sao chép link, chia sẻ (điện thoại), Facebook, lưu PDF / in.
 *  - variant "bar": thanh nút trên đầu trang (trang nhiều khung).
 *  - variant "card": mục "Chia sẻ danh thiếp" trong khung giới thiệu cạnh danh thiếp — ô link + nút sao chép, hàng ô biểu tượng.
 */
import { useEffect, useState } from 'react';
import { Check, Copy, Link2, Printer, Share2 } from 'lucide-react';

const host = (u: string) => u.replace(/^https?:\/\//, '').replace(/\/$/, '');
const FbIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" /></svg>;

export default function ProfileShare({ url, name, variant = 'bar' }: { url: string; name: string; variant?: 'bar' | 'card' }) {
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

  if (variant === 'card') return (
    <div className="vc-share" role="group" aria-label="Chia sẻ danh thiếp">
      <p className="vc-info__kicker">Chia sẻ danh thiếp</p>
      <div className="vc-share__link">
        <Link2 aria-hidden="true" />
        <span title={url}>{host(url)}</span>
        <button type="button" onClick={copy} className={copied ? 'is-done' : ''}>{copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}{copied ? 'Đã chép' : 'Sao chép'}</button>
      </div>
      <div className="vc-share__row">
        {canShare && <button type="button" className="vc-share__ico vc-share__ico--share" onClick={share}><i><Share2 aria-hidden="true" /></i>Chia sẻ</button>}
        <a className="vc-share__ico vc-share__ico--fb" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"><i><FbIcon /></i>Facebook</a>
        <button type="button" className="vc-share__ico vc-share__ico--pdf" onClick={() => print()}><i><Printer aria-hidden="true" /></i>Lưu PDF</button>
      </div>
    </div>
  );

  return (
    <div className="nl-share" role="toolbar" aria-label="Chia sẻ hồ sơ">
      <button type="button" onClick={copy}>{copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}{copied ? 'Đã sao chép' : 'Sao chép link'}</button>
      {canShare && <button type="button" onClick={share}><Share2 aria-hidden="true" />Chia sẻ</button>}
      <button type="button" onClick={() => print()}><Printer aria-hidden="true" />Lưu PDF</button>
    </div>
  );
}
