'use client';
/**
 * Bài viết → Danh mục: áp dụng năm danh mục chính (lib/blog-taxonomy.ts) có xem trước.
 * Chỉ đổi BẢN NHÁP; website đổi khi bấm Xuất bản. Bài ngoài năm danh mục được liệt kê để chọn từng bài, không tự chuyển.
 */
import { useMemo, useState } from 'react';
import type { SiteData } from '@/lib/content';
import { MAIN_TOPICS, POST_KINDS, applyTaxonomy, reviewList, taxonomyReady, type PostKind } from '@/lib/blog-taxonomy';
import { Button, FormSection } from '../kit';

export function TaxonomyTool({ draft, setDraft }: { draft: SiteData; setDraft: (d: SiteData) => void }) {
  const ready = taxonomyReady(draft), review = useMemo(() => reviewList(draft), [draft]);
  const [pick, setPick] = useState<Record<string, { topicId: string; kind: PostKind | '' }>>({});
  const [done, setDone] = useState('');
  if (ready && !review.length) return null;
  const count = (id: string) => draft.posts.filter(p => p.topicId === id).length;
  const chosen = Object.values(pick).filter(p => p.topicId).length;
  return (
    <FormSection title={ready ? `Bài cần xem lại danh mục (${review.length})` : 'Áp dụng năm danh mục chính'} advanced={ready}
      description={ready ? 'Các bài này nằm ngoài năm danh mục chính' : 'Xem trước thay đổi, sau đó áp dụng vào bản nháp'}>
      {!ready && (
        <div className="table-wrap"><table>
          <thead><tr><th>Đang có</th><th>Sẽ thành</th><th>Đường dẫn danh mục</th><th>Số bài</th></tr></thead>
          <tbody>{MAIN_TOPICS.map(m => { const cur = draft.topics?.find(t => t.id === m.id); return <tr key={m.id}><td>{cur ? cur.name : 'Chưa có'}</td><td><b>{m.name}</b></td><td>/blogs/chu-de/{m.slug}/</td><td>{count(m.id)}</td></tr>; })}</tbody>
        </table></div>
      )}
      {!ready && <p className="field-note">Địa chỉ các bài viết không đổi. Địa chỉ danh mục cũ tự chuyển hướng sang địa chỉ mới khi xuất bản. Danh mục cũ khác được giữ lại.</p>}
      {review.length > 0 && <>
        <p className="field-note">Gợi ý dựa trên tiêu đề, chưa tự chọn. Bài không chọn giữ nguyên danh mục đang có.</p>
        <div className="table-wrap"><table>
          <thead><tr><th>Bài viết</th><th>Danh mục hiện tại</th><th>Chuyển sang</th><th>Loại nội dung</th></tr></thead>
          <tbody>{review.map(r => {
            const v = pick[r.id] || { topicId: '', kind: r.kind };
            return (
              <tr key={r.id}>
                <td>{r.title}<br /><small className="field-note">{r.suggest ? `Gợi ý: ${MAIN_TOPICS.find(t => t.id === r.suggest)!.name}. ` : ''}{r.why}</small></td>
                <td>{r.from}</td>
                <td><select aria-label={`Danh mục mới cho “${r.title}”`} value={v.topicId} onChange={e => setPick({ ...pick, [r.id]: { ...v, topicId: e.target.value } })}><option value="">Giữ nguyên</option>{MAIN_TOPICS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></td>
                <td><select aria-label={`Loại nội dung của “${r.title}”`} value={v.kind} onChange={e => setPick({ ...pick, [r.id]: { ...v, kind: e.target.value as PostKind | '' } })}><option value="">Không đặt</option>{Object.entries(POST_KINDS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </>}
      <div>
        <Button variant="primary" disabled={ready && !chosen} onClick={() => { setDraft(applyTaxonomy(draft, pick)); setPick({}); setDone(`Đã đưa vào bản nháp${chosen ? `, chuyển ${chosen} bài` : ''}. Bấm Lưu nháp hoặc Xuất bản để giữ; Hoàn tác để bỏ.`); }}>
          {ready ? `Chuyển ${chosen || ''} bài đã chọn` : `Áp dụng vào bản nháp${chosen ? `, chuyển ${chosen} bài` : ''}`}
        </Button>
      </div>
      {done && <p className="field-note" role="status">{done}</p>}
    </FormSection>
  );
}
