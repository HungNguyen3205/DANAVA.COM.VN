'use client';
/**
 * Nút chia sẻ trang webinar (đầu trang /webinar/ và trang từng webinar): Facebook, chia sẻ của điện thoại (Zalo, Messenger…), sao chép link.
 * Link chia sẻ không kèm thông tin cá nhân; analytics chỉ ghi cách chia sẻ. CSS: app/(site)/site-webinar.css (tiền tố wsh).
 */
import { useEffect, useState } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';
import { trackEvent } from '../track';

type Text = { label: string; copy: string; copied: string; more: string };
const FbIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3z" /></svg>;

export function WebinarShare({ url, title, text, tone = 'dark' }: { url: string; title: string; text: Text; tone?: 'dark' | 'light' }) {
  const [copied, setCopied] = useState(false);
  const [native, setNative] = useState(false);
  useEffect(() => setNative(typeof navigator.share === 'function'), []);
  const copy = async () => {
    trackEvent('webinar_share', { method: 'copy' });
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { prompt(text.copy, url); }
  };
  const more = async () => {
    trackEvent('webinar_share', { method: 'native' });
    try { await navigator.share({ title, url }); } catch { /* người dùng đóng hộp chia sẻ */ }
  };
  return (
    <div className={`wsh wsh--${tone}`} role="group" aria-label={text.label}>
      <span className="wsh__t"><Share2 aria-hidden="true" />{text.label}</span>
      <a className="wsh__b wsh__b--fb" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" onClick={() => trackEvent('webinar_share', { method: 'facebook' })} aria-label="Facebook" title="Facebook"><FbIcon /></a>
      {native && <button type="button" className="wsh__b" onClick={more} aria-label={text.more} title={text.more}><Share2 aria-hidden="true" /></button>}
      <button type="button" className={`wsh__b wsh__b--copy${copied ? ' is-done' : ''}`} onClick={copy} aria-live="polite">
        {copied ? <Check aria-hidden="true" /> : <Link2 aria-hidden="true" />}<span>{copied ? text.copied : text.copy}</span>
      </button>
    </div>
  );
}
