'use client';
/**
 * Tab SEO: trường tìm kiếm + bốn nhóm tách riêng
 *   A. Lỗi chặn đăng · B. Khuyến nghị biên tập · C. Kết quả kiểm tra kỹ thuật (chỉ từ công cụ đã chạy thật) · D. Chưa kiểm tra.
 * Không chấm điểm, không chặn theo số chữ, mật độ từ khóa hay điểm Lighthouse.
 */
import type { SiteData } from '@/lib/content';
import { slugOf, type Finding } from '@/lib/post-check';
import { FormSection } from '../kit';
import { AuditBox } from './AuditBox';
import type { PostDoc } from './usePostDoc';

/** Danh sách gợi ý/lỗi kèm nút "Tới chỗ đó" — dùng ở tab SEO và ô "Kiểm tra SEO sau khi AI viết" (AiPanel). */
export function FindingList({ list, goTo }: { list: Finding[]; goTo: (index: number) => void }) {
  return <ul>{list.map(f => <li key={f.id}>{f.text}{f.block !== undefined && <button type="button" className="pe-link" onClick={() => goTo(f.block!)}>Tới chỗ đó</button>}</li>)}</ul>;
}

export function SeoPanel({ s, findings, goTo }: { s: PostDoc; data: SiteData; findings: Finding[]; goTo: (index: number) => void }) {
  const post = s.post!, title = post.seoTitle?.trim() || post.title.trim(), desc = post.seoDescription?.trim() || post.excerpt?.trim() || '';
  const stop = findings.filter(f => f.level === 'chan'), tips = findings.filter(f => f.level === 'goi-y');
  const list = (l: Finding[]) => <FindingList list={l} goTo={goTo} />;
  return (
    <div className="pe-panel">
      <figure className="pe-serp" aria-label="Mô phỏng kết quả Google">
        <figcaption>Mô phỏng kết quả tìm kiếm. Google có thể hiển thị khác.</figcaption>
        <span>danava.com.vn › blogs › {post.slug}</span>
        <b>{title || 'Chưa có tiêu đề'}</b>
        <p>{desc || 'Chưa có mô tả. Google sẽ tự lấy một đoạn trong bài.'}</p>
      </figure>
      <label>Tiêu đề tìm kiếm<input maxLength={300} value={post.seoTitle || ''} placeholder={post.title || 'Để trống = dùng tiêu đề bài'} onChange={e => s.edit({ seoTitle: e.target.value }, 'seoTitle')} /><small className="field-note">{title.length} ký tự. Kết quả thường hiện khoảng 60.</small></label>
      <label>Mô tả tìm kiếm<textarea rows={3} maxLength={300} value={post.seoDescription || ''} placeholder={post.excerpt || 'Để trống = dùng tóm tắt'} onChange={e => s.edit({ seoDescription: e.target.value }, 'seoDescription')} /><small className="field-note">{desc.length} ký tự. Kết quả thường hiện khoảng 160.</small></label>
      <label>Đường dẫn
        <input maxLength={150} value={post.slug} onChange={e => s.edit({ slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }, 'slug')} onBlur={e => { const v = slugOf(e.target.value); if (v && v !== post.slug) s.edit({ slug: v }, 'slug'); }} />
        <small className="field-note">{s.live ? 'Bài đang công khai: đổi đường dẫn sẽ tạo chuyển hướng 301 từ địa chỉ cũ.' : 'Ngắn, đúng chủ đề.'}</small>
        {!s.live && !!slugOf(post.title) && slugOf(post.title) !== post.slug && <button type="button" className="pe-link" onClick={() => s.edit({ slug: slugOf(post.title) })}>Lấy theo tiêu đề</button>}
      </label>

      <section className={`pe-findings${stop.length ? ' is-stop' : ' is-ok'}`}><b>A. Lỗi chặn đăng</b>{stop.length ? list(stop) : <p>Không có.</p>}</section>
      <section className="pe-findings"><b>B. Khuyến nghị biên tập{tips.length ? ` (${tips.length})` : ''}</b>{tips.length ? list(tips) : <p>Không có khuyến nghị nào.</p>}<small>Không bắt buộc. Bạn quyết định có sửa hay không.</small></section>
      <AuditBox id={post.id} live={!!s.live} />

      <FormSection title="Nâng cao" advanced>
        <label className="toggle-label"><input type="checkbox" checked={!!post.noindex} onChange={e => s.edit({ noindex: e.target.checked || undefined })} /> Không cho Google lập chỉ mục bài này</label>
        <label>Canonical (chỉ điền khi bài gốc nằm ở địa chỉ khác)<input maxLength={300} value={post.canonical || ''} placeholder="https://…" onChange={e => s.edit({ canonical: e.target.value.trim() || undefined }, 'canonical')} /></label>
        <p className="field-note">Dữ liệu có cấu trúc của bài là Article. Khối Hỏi đáp không tự tạo FAQ schema.</p>
      </FormSection>
    </div>
  );
}
