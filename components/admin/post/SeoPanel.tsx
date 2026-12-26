'use client';
/**
 * Tab Kiểm tra của trình soạn bài:
 *   - Dòng trạng thái ngắn + hai nhóm: "Bắt buộc trước khi đăng" (chỉ các lỗi chặn sẵn có của checkPost) và "Nên làm".
 *   - Hiển thị trên Google (mô phỏng + tiêu đề / mô tả tìm kiếm / đường dẫn), Mục lục tự động, kết quả công cụ (AuditBox), Nâng cao.
 * Bài mới còn trống: chỉ hiện lời nhắc nhẹ, không liệt kê lỗi. Không chấm điểm, không hứa hẹn thứ hạng.
 */
import { AlertCircle, CheckCircle2, CircleDashed, ListTree } from 'lucide-react';
import type { Post, SiteData } from '@/lib/content';
import { blocksOf, blockText } from '@/lib/article';
import { slugOf, type Brief, type Finding } from '@/lib/post-check';
import { FormSection } from '../kit';
import { AuditBox } from './AuditBox';
import type { PostDoc } from './usePostDoc';

/** Danh sách gợi ý/lỗi kèm nút "Tới chỗ đó" — dùng ở tab Kiểm tra và ô "Kiểm tra SEO sau khi AI viết" (AiPanel). */
export function FindingList({ list, goTo }: { list: Finding[]; goTo: (index: number) => void }) {
  return <ul>{list.map(f => <li key={f.id}>{f.text}{f.block !== undefined && <button type="button" className="pe-link" onClick={() => goTo(f.block!)}>Tới chỗ đó</button>}</li>)}</ul>;
}

/** Nơi cần mở để sửa một mục: tiêu đề / nội dung / ô đường dẫn / tab Thông tin bài / tab AI (Cần kiểm chứng). */
export type FixTarget = 'title' | 'body' | 'slug' | 'info' | 'ai';
export type CheckRow = { id: string; label: string; detail: string; state: 'ok' | 'chan' | 'nen'; fix?: FixTarget; block?: number };
export type CheckSummary = { must: CheckRow[]; should: CheckRow[]; tips: Finding[]; stop: Finding[]; mustFix: number; shouldDo: number };

const NEED = /\[cần[\s\]]/gi;
/** Các gợi ý đã có hàng riêng trong nhóm "Nên làm" (không lặp lại ở danh sách chi tiết). */
const COVERED = (id: string) => id === 'topic' || id === 'cover' || id === 'slug-auto' || id === 'facts' || id.startsWith('need-');

/**
 * Gom kết quả checkPost thành hai nhóm dễ đọc. Không thêm luật chặn mới: nhóm bắt buộc chỉ đỏ khi checkPost báo 'chan'.
 * Dùng chung cho tab Kiểm tra, chip trạng thái trên thanh đầu trang và hộp thoại Xuất bản.
 */
export function summarize(post: Post, findings: Finding[], brief: Brief): CheckSummary {
  const stop = findings.filter(f => f.level === 'chan'), tipsAll = findings.filter(f => f.level === 'goi-y');
  const has = (id: string) => findings.find(f => f.id === id);
  const stopOf = (id: string) => stop.filter(f => f.id === id).map(f => f.text).join(' ');
  const needCount = [post.title, post.excerpt || '', ...blocksOf(post).map(blockText)].join('\n').match(NEED)?.length || 0;
  const needFirst = tipsAll.find(f => f.id.startsWith('need-'))?.block;
  const facts = brief.checks.filter(c => !c.done).length;
  const must: CheckRow[] = [
    { id: 'title', label: 'Tiêu đề', state: stopOf('title') ? 'chan' : 'ok', detail: stopOf('title') || 'Đã có', fix: 'title' },
    { id: 'body', label: 'Nội dung', state: stopOf('body') ? 'chan' : 'ok', detail: stopOf('body') || 'Đã có', fix: 'body' },
    { id: 'slug', label: 'Đường dẫn', state: stopOf('slug') ? 'chan' : 'ok', detail: stopOf('slug') || `/blogs/${post.slug}/`, fix: 'slug' }
  ];
  // Lỗi chặn khác (nếu sau này checkPost thêm) vẫn hiện, không bị nuốt mất
  for (const f of stop) if (!['title', 'body', 'slug'].includes(f.id)) must.push({ id: f.id, label: 'Cần sửa', state: 'chan', detail: f.text, block: f.block });
  const should: CheckRow[] = [
    { id: 'topic', label: 'Danh mục chính', state: has('topic') ? 'nen' : 'ok', detail: has('topic') ? 'Chưa chọn' : 'Đã chọn', fix: 'info' },
    { id: 'cover', label: 'Ảnh bìa', state: has('cover') ? 'nen' : 'ok', detail: has('cover') ? 'Chưa có (dùng cho thẻ bài và khi chia sẻ)' : 'Đã có', fix: 'info' },
    ...(has('slug-auto') ? [{ id: 'slug-auto', label: 'Đường dẫn tạm', state: 'nen' as const, detail: 'Đặt theo chủ đề bài trước khi đăng', fix: 'slug' as const }] : []),
    { id: 'need', label: 'Chỗ [cần …]', state: needCount ? 'nen' : 'ok', detail: needCount ? `Còn ${needCount} chỗ chưa điền hoặc chưa kiểm chứng` : 'Không còn', block: needCount ? needFirst : undefined },
    ...(brief.checks.length ? [{ id: 'facts', label: 'Dữ kiện cần kiểm chứng', state: facts ? 'nen' as const : 'ok' as const, detail: facts ? `Còn ${facts}/${brief.checks.length} mục chưa xác nhận` : 'Đã xác nhận hết', fix: 'ai' as const }] : [])
  ];
  const tips = tipsAll.filter(f => !COVERED(f.id));
  return { must, should, tips, stop, mustFix: stop.length, shouldDo: should.filter(r => r.state !== 'ok').length + tips.length };
}

/** Một dòng tóm tắt: "Còn 2 việc bắt buộc · 3 việc nên làm" / "Sẵn sàng đăng". */
export function summaryLine(c: CheckSummary): string {
  if (c.mustFix) return `Còn ${c.mustFix} việc bắt buộc${c.shouldDo ? ` · ${c.shouldDo} việc nên làm` : ''}`;
  return c.shouldDo ? `Đủ điều kiện đăng · ${c.shouldDo} việc nên làm` : 'Sẵn sàng đăng';
}

const ICON = { ok: <CheckCircle2 size={16} aria-hidden="true" />, chan: <AlertCircle size={16} aria-hidden="true" />, nen: <CircleDashed size={16} aria-hidden="true" /> };
const STATE = { ok: 'Đạt', chan: 'Phải sửa', nen: 'Nên làm' };
/** Danh sách mục kiểm tra; onFix/goTo không truyền → chỉ hiển thị (hộp thoại Xuất bản). */
export function CheckRows({ rows, onFix, goTo }: { rows: CheckRow[]; onFix?: (t: FixTarget) => void; goTo?: (index: number) => void }) {
  return (
    <ul className="pe-checkrows">
      {rows.map(r => (
        <li key={r.id} className={`is-${r.state}`}>
          {ICON[r.state]}<span className="pe-sr">{STATE[r.state]}: </span>
          <span><b>{r.label}</b> <small>{r.detail}</small></span>
          {r.state !== 'ok' && (r.block !== undefined && goTo ? <button type="button" className="pe-link" onClick={() => goTo(r.block!)}>Tới chỗ đó</button>
            : r.fix && onFix ? <button type="button" className="pe-link" onClick={() => onFix(r.fix!)}>Sửa</button> : null)}
        </li>
      ))}
    </ul>
  );
}

export function SeoPanel({ s, findings, goTo, calm = false, onFix = () => {}, toc = [] }: {
  s: PostDoc; data: SiteData; findings: Finding[]; goTo: (index: number) => void;
  /** Bài còn trống và người dùng chưa mở Xuất bản: chỉ hiện lời nhắc nhẹ */
  calm?: boolean;
  onFix?: (t: FixTarget) => void;
  /** Mục lục tự động (tocOf) */
  toc?: { index: number; level: number; title: string }[];
}) {
  const post = s.post!, title = post.seoTitle?.trim() || post.title.trim(), desc = post.seoDescription?.trim() || post.excerpt?.trim() || '';
  const c = summarize(post, findings, s.brief);
  return (
    <div className="pe-panel pe-check">
      {calm ? (
        <div className="pe-calm" role="status">
          <b>Bài đang trống</b>
          <p>Viết tiêu đề và nội dung trước. Những việc cần làm trước khi đăng sẽ hiện ở đây.</p>
        </div>
      ) : <>
        <p className={`pe-checkline${c.mustFix ? ' is-stop' : c.shouldDo ? '' : ' is-ok'}`} role="status">{c.mustFix ? ICON.chan : c.shouldDo ? ICON.nen : ICON.ok}{summaryLine(c)}</p>
        <section className={`pe-findings pe-group${c.mustFix ? ' is-stop' : ''}`} aria-label="Bắt buộc trước khi đăng">
          <b>Bắt buộc trước khi đăng</b>
          <CheckRows rows={c.must} onFix={onFix} goTo={goTo} />
        </section>
        <section className="pe-findings pe-group" aria-label="Nên làm">
          <b>Nên làm{c.shouldDo ? ` (${c.shouldDo})` : ''}</b>
          <CheckRows rows={c.should} onFix={onFix} goTo={goTo} />
          {c.tips.length > 0 && <><small>Gợi ý biên tập (từ quy tắc soạn bài, không phải công cụ đo):</small><FindingList list={c.tips} goTo={goTo} /></>}
          <small>Không bắt buộc. Bạn quyết định có sửa hay không.</small>
        </section>
      </>}

      <FormSection key={calm ? 'calm' : 'full'} title="Hiển thị trên Google" description="Tiêu đề, mô tả, đường dẫn" advanced={calm}>
        <div className="pe-panel">
          <figure className="pe-serp" aria-label="Mô phỏng kết quả Google">
            <figcaption>Mô phỏng. Google có thể hiển thị khác.</figcaption>
            <span>danava.com.vn › blogs › {post.slug}</span>
            <b>{title || 'Chưa có tiêu đề'}</b>
            <p>{desc || 'Chưa có mô tả. Google sẽ tự lấy một đoạn trong bài.'}</p>
          </figure>
          <label>Tiêu đề tìm kiếm<input maxLength={300} value={post.seoTitle || ''} placeholder={post.title || 'Để trống = dùng tiêu đề bài'} onChange={e => s.edit({ seoTitle: e.target.value }, 'seoTitle')} /><small className="field-note">{title.length} ký tự. Kết quả thường hiện khoảng 60.</small></label>
          <label>Mô tả tìm kiếm<textarea rows={3} maxLength={300} value={post.seoDescription || ''} placeholder={post.excerpt || 'Để trống = dùng tóm tắt'} onChange={e => s.edit({ seoDescription: e.target.value }, 'seoDescription')} /><small className="field-note">{desc.length} ký tự. Kết quả thường hiện khoảng 160.</small></label>
          <label>Đường dẫn
            <input id="pe-slug" maxLength={150} value={post.slug} onChange={e => s.edit({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }, 'slug')} onBlur={e => { const v = slugOf(e.target.value); if (v && v !== post.slug) s.edit({ slug: v }, 'slug'); }} />
            <small className="field-note">{s.live ? 'Bài đang công khai: đổi đường dẫn sẽ tạo chuyển hướng 301 từ địa chỉ cũ.' : 'Ngắn, đúng chủ đề.'}</small>
            {!s.live && !!slugOf(post.title) && slugOf(post.title) !== post.slug && <button type="button" className="pe-link" onClick={() => s.edit({ slug: slugOf(post.title) })}>Lấy theo tiêu đề</button>}
          </label>
        </div>
      </FormSection>

      <FormSection title="Mục lục" description={toc.length ? `${toc.length} đề mục, tự lấy từ bài` : 'Tự lấy từ đề mục trong bài'} advanced>
        <nav className="pe-toc" aria-label="Các đề mục của bài">
          {!toc.length && <p className="field-note">Chưa có đề mục. Thêm Tiêu đề mục (H2) để chia bài thành các phần; mục lục trên website lấy từ đây.</p>}
          {toc.map(t => <button key={t.index} type="button" className={`is-l${t.level}`} onClick={() => goTo(t.index)}><ListTree size={14} aria-hidden="true" /> {t.title}</button>)}
        </nav>
      </FormSection>

      <FormSection title="Kết quả công cụ kiểm tra" description="Chỉ hiện kết quả công cụ đã chạy thật" advanced>
        <AuditBox id={post.id} live={!!s.live} />
      </FormSection>

      <FormSection title="Nâng cao" advanced>
        <div className="pe-panel">
          <label className="toggle-label"><input type="checkbox" checked={!!post.noindex} onChange={e => s.edit({ noindex: e.target.checked || undefined })} /> Không cho Google lập chỉ mục bài này</label>
          <label>Canonical (chỉ điền khi bài gốc nằm ở địa chỉ khác)<input maxLength={300} value={post.canonical || ''} placeholder="https://…" onChange={e => s.edit({ canonical: e.target.value.trim() || undefined }, 'canonical')} /></label>
          <p className="field-note">Dữ liệu có cấu trúc của bài là Article. Khối Hỏi đáp không tự tạo FAQ schema.</p>
        </div>
      </FormSection>
    </div>
  );
}
