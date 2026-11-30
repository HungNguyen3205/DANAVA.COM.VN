'use client';
/** Nút "Lưu vào danh bạ": tạo file vCard (.vcf) ngay trên trình duyệt — điện thoại mở ra là lưu liên hệ. */
import { UserPlus } from 'lucide-react';
import type { TeamCard } from '@/lib/team-card';

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);

export default function SaveContact({ card, url, label = 'Lưu danh bạ' }: { card: TeamCard; url: string; label?: string }) {
  function save() {
    const lines = [
      'BEGIN:VCARD', 'VERSION:3.0',
      `FN:${esc(card.name)}`, 'ORG:DANAVA Solutions', `TITLE:${esc(card.role)}`,
      card.phone && `TEL;TYPE=CELL:${card.phone.replace(/[^0-9+]/g, '')}`,
      card.email && `EMAIL;TYPE=WORK:${card.email}`,
      url && `URL:${url}`,
      card.website && `URL;TYPE=HOME:${card.website}`,
      'ADR;TYPE=WORK:;;08 Đặng Vũ Hỷ, An Hải;Đà Nẵng;;;Việt Nam',
      'END:VCARD'
    ].filter(Boolean).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines], { type: 'text/vcard;charset=utf-8' }));
    a.download = `${card.id}.vcf`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  return <button type="button" className="bc__btn" onClick={save}><UserPlus aria-hidden="true" />{label}</button>;
}
