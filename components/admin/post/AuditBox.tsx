'use client';
/**
 * Phần “Kết quả công cụ kiểm tra” của tab Kiểm tra: kết quả công cụ đã chạy thật trên địa chỉ đã đăng, và những gì chưa kiểm tra.
 * Không suy ra "đạt" khi thiếu kết quả. Việc kiểm tra không ảnh hưởng tới lưu hay đăng bài.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { csrfToken } from '../../adminData';
import type { Audit, AuditFinding, AuditState, AuditTool } from '@/lib/post-audit-types';
import { vnTime } from './dialogs';

const NAME: Record<AuditTool, string> = { lighthouse: 'Lighthouse', 'seonaut-loi': 'SEOnaut: vấn đề', 'seonaut-trang': 'SEOnaut: số liệu trang' };
const LEVEL: Record<AuditFinding['severity'], string> = { cao: 'Nghiêm trọng', vua: 'Cần sửa', nhe: 'Nhẹ' };
const STATUS: Record<Audit['status'], string> = { cho: 'Đang chờ', dang: 'Đang chạy', xong: 'Hoàn tất', loi: 'Lỗi' };

async function call(id: string, body?: object): Promise<AuditState & { saved?: number; skipped?: number }> {
  const r = await fetch('/api/admin/post-audit/' + (body ? '' : `?id=${encodeURIComponent(id)}`), {
    cache: 'no-store', signal: AbortSignal.timeout(60_000),
    ...(body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-csrf-token': await csrfToken() }, body: JSON.stringify({ id, ...body }) } : {})
  });
  const v = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(v.error || `Máy chủ báo lỗi ${r.status}.`);
  return v;
}

function Result({ a }: { a: Audit }) {
  const r = a.result!;
  return (
    <div className="pe-audit__result">
      <p>{r.atKind === 'chay' ? 'Chạy lúc' : 'Nhập lúc'} {vnTime(r.at)}{r.atKind === 'nhap' && ' (tệp không ghi giờ quét)'} · {r.source}{r.device && ` · ${r.device}`}</p>
      <p><a href={r.url} target="_blank" rel="noreferrer">{r.url}</a></p>
      {a.changed && <p className="pe-audit__old">Bài đã đổi sau lần kiểm tra này. Kết quả có thể không còn đúng.</p>}
      {(r.scores.length > 0 || r.metrics.length > 0) && <dl>
        {r.scores.map(s => <div key={s.id}><dt>{s.title}</dt><dd>{s.score === null ? 'Không có điểm' : `${s.score}/100`}</dd></div>)}
        {r.metrics.map(m => <div key={m.title}><dt>{m.title}</dt><dd>{m.value}</dd></div>)}
      </dl>}
      {r.findings.length ? <ul className="pe-audit__list">{r.findings.map(f => (
        <li key={f.id}><details>
          <summary><em className={`is-${f.severity}`}>{LEVEL[f.severity]}</em>{f.title}</summary>
          <small>{f.group}</small>
          {f.evidence.length > 0 && <ul>{f.evidence.map((e, i) => <li key={i}><code>{e}</code></li>)}</ul>}
          <p>{f.hint}{f.help && <> <a href={f.help} target="_blank" rel="noreferrer">Hướng dẫn</a></>}</p>
        </details></li>))}</ul> : <p>Công cụ không nêu vấn đề nào trong các mục đã chạy.</p>}
      {r.passed !== null && <p>{r.passed} mục được công cụ chấm đạt{r.broken > 0 && `, ${r.broken} mục công cụ chạy lỗi nên không có kết luận`}.</p>}
    </div>
  );
}

export function AuditBox({ id, live }: { id: string; live: boolean }) {
  const [st, setSt] = useState<AuditState | null>(null), [busy, setBusy] = useState(''), [msg, setMsg] = useState<{ bad: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const load = useCallback(() => call(id).then(setSt, e => setMsg({ bad: true, text: (e as Error).message })), [id]);
  const waiting = !!st?.audits.some(a => a.status === 'cho' || a.status === 'dang');
  useEffect(() => { if (live) void load(); }, [live, load]);
  useEffect(() => { if (!live || !waiting) return; const look = () => { if (!document.hidden) void load(); }, t = setInterval(look, 10_000); document.addEventListener('visibilitychange', look); return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); }; }, [live, waiting, load]);

  const act = async (kind: string, body: object, done: (r: { saved?: number; skipped?: number }) => string) => {
    setBusy(kind); setMsg(null);
    try { const r = await call(id, body); setSt(r); setMsg({ bad: false, text: done(r) }); } catch (e) { setMsg({ bad: true, text: (e as Error).message }); } finally { setBusy(''); }
  };
  const pick = async (f?: File) => {
    if (!f) return;
    if (f.size > 14_000_000) return setMsg({ bad: true, text: 'Tệp quá lớn (tối đa 14 MB).' });
    const text = await f.text();
    await act('import', { action: 'import', name: f.name, text }, r => `Đã nhập kết quả cho ${r.saved} bài${r.skipped ? `, bỏ qua ${r.skipped} địa chỉ không còn công khai` : ''}.`);
  };

  const audits = live ? st?.audits || [] : [], done = (t: AuditTool) => audits.find(a => a.tool === t && a.status === 'xong');
  const lh = done('lighthouse');
  const todo = [
    !lh && (live && st && !st.ready ? 'Lighthouse (tốc độ, trợ năng, SEO kỹ thuật): chưa cấu hình máy kiểm tra.' : 'Lighthouse (tốc độ, trợ năng, SEO kỹ thuật): chưa kiểm tra.'),
    !done('seonaut-loi') && !done('seonaut-trang') && 'SEOnaut (quét toàn website): chưa có kết quả nào được nhập.',
    'Google đã lập chỉ mục bài hay chưa: xem trong Search Console.',
    ...(lh?.result?.manual || []).map(t => `Cần người kiểm tra: ${t}`)
  ].filter((t): t is string => !!t);

  return <>
    <section className="pe-findings pe-audit">
      <b>Kiểm tra kỹ thuật (công cụ đã chạy)</b>
      {!live ? <p>Chưa kiểm tra. Bài cần được đăng trước.</p> : !st ? <p>{msg ? 'Không đọc được trạng thái kiểm tra.' : 'Đang đọc…'}</p> : <>
        {!audits.length && <p>Chưa kiểm tra.</p>}
        {audits.map(a => <div key={a.id} className="pe-audit__run">
          <p><strong>{NAME[a.tool]}</strong> <em className={`is-${a.status}`}>{STATUS[a.status]}</em></p>
          {a.status === 'cho' && <p>Gửi lúc {vnTime(a.requestedAt)}.{!st.alive && ' Máy kiểm tra chưa hoạt động nên yêu cầu sẽ chờ tới khi máy bật.'}</p>}
          {a.status === 'dang' && <p>Thường mất 1–2 phút. Bạn cứ làm việc khác.</p>}
          {a.status === 'loi' && <p className="pe-err">{a.error || 'Không rõ nguyên nhân.'}</p>}
          {a.result && <Result a={a} />}
        </div>)}
        {!st.ready && <p>Chưa cấu hình máy chạy Lighthouse. Bạn vẫn nhập được báo cáo có sẵn.</p>}
        <div className="pe-audit__act">
          {st.ready && <button type="button" className="secondary" disabled={!!busy || audits.some(a => a.tool === 'lighthouse' && (a.status === 'cho' || a.status === 'dang'))} onClick={() => act('request', { action: 'request' }, () => 'Đã gửi yêu cầu.')}>{lh ? 'Kiểm tra lại' : 'Chạy Lighthouse'}</button>}
          <button type="button" className="pe-link" disabled={!!busy} onClick={() => file.current?.click()}>{busy === 'import' ? 'Đang nhập…' : 'Nhập báo cáo'}</button>
          <input ref={file} type="file" hidden accept=".json,.csv,application/json,text/csv" aria-label="Tệp báo cáo" onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <small>Nhận JSON của Lighthouse và CSV của SEOnaut. Kết quả không ảnh hưởng tới việc lưu hay đăng bài.</small>
      </>}
      {msg && <p className={msg.bad ? 'pe-err' : ''} role="status">{msg.text}</p>}
    </section>
    <section className="pe-findings"><b>Chưa kiểm tra</b><ul>{todo.map(t => <li key={t}>{t}</li>)}</ul></section>
  </>;
}
