'use client';
/**
 * Kêu gọi cuối trang /webinar/ có ANNA: bé Mây, ô hỏi ANNA và câu hỏi gợi ý (mở cùng một hội thoại ANNA của website),
 * nút đăng ký giữ nguyên bên dưới. ANNA đang tắt (admin → khối ANNA) thì chỉ còn tiêu đề, câu dẫn và nút đăng ký.
 * Chữ do trang truyền vào (đã sửa trong admin / đã dịch, kèm thuộc tính chỉnh trực tiếp).
 */
import { useState, type FormEvent, type ReactNode } from 'react';
import { ArrowUp, Sparkles } from 'lucide-react';
import { ANNA_LIMITS } from '@/lib/anna-shared';
import { useAnna } from '../../anna/AnnaProvider';
import { MayPerch } from '../../anna/MayPerch';

type Attrs = Record<`data-${string}`, string>;
type Piece = { v: string; a: Attrs };

export function WebinarAnnaCta({ head, lead, annaLead, kicker, placeholder, askLabel, inputLabel, chips, register }: {
  head: ReactNode; lead: ReactNode; annaLead: ReactNode; kicker: Piece; placeholder: string; askLabel: Piece; inputLabel: string; chips: Piece[]; register: ReactNode;
}) {
  const { enabled, ask } = useAnna();
  const [text, setText] = useState('');
  if (!enabled) return <>{head}{lead}{register}</>;
  const submit = (e: FormEvent) => { e.preventDefault(); ask(text); setText(''); };
  return (
    <>
      <MayPerch onPick={() => ask()} />
      <p className="wbx-anna__kicker"><Sparkles aria-hidden="true" /><span {...kicker.a}>{kicker.v}</span></p>
      {head}
      {annaLead}
      <form className="an-ask wbx-anna__ask" onSubmit={submit}>
        <label className="s-sr" htmlFor="wbx-anna-input">{inputLabel}</label>
        <input id="wbx-anna-input" value={text} maxLength={ANNA_LIMITS.message} placeholder={placeholder} autoComplete="off" enterKeyHint="send" onChange={e => setText(e.target.value)} />
        <button type="submit"><span {...askLabel.a}>{askLabel.v}</span><ArrowUp aria-hidden="true" /></button>
      </form>
      {chips.length > 0 && (
        <ul className="an-home__chips wbx-anna__chips">
          {chips.map((c, i) => <li key={i}><button type="button" onClick={() => ask(c.v)}><span {...c.a}>{c.v}</span></button></li>)}
        </ul>
      )}
      <div className="wbx-anna__reg">{register}</div>
    </>
  );
}
