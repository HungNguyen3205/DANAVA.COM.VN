'use client';
/**
 * Thương hiệu → "Đội ngũ trên website": gom "Danh sách nhân sự" (ai hiện, thứ tự, ảnh) và "Nội dung hồ sơ"
 * (khối nội dung trang hồ sơ từng người) vào một tab, chuyển qua lại bằng nút chọn ở đầu.
 */
import { IdCard, Users } from 'lucide-react';
import { type ReactNode } from 'react';
import { useQueryParam } from './ui';

type View = 'list' | 'content';

export function TeamWebsite({ list, content }: { list: ReactNode; content: ReactNode }) {
  const [param, setParam] = useQueryParam('view');
  const view: View = param === 'noi-dung' ? 'content' : 'list';
  const setView = (v: View) => setParam(v === 'content' ? 'noi-dung' : '');
  const opts: [View, ReactNode, string, string][] = [
    ['list', <Users key="i" size={16} aria-hidden="true" />, 'Danh sách & ảnh', 'Ai hiện trên trang Đội ngũ, thứ tự, chức danh, ảnh'],
    ['content', <IdCard key="i" size={16} aria-hidden="true" />, 'Nội dung hồ sơ', 'Giới thiệu, chuyên môn, kỹ năng trên trang hồ sơ từng người']
  ];
  return (
    <div className="tw">
      <div className="tw-seg" role="tablist" aria-label="Đội ngũ trên website">
        {opts.map(([k, icon, label, hint]) => (
          <button key={k} type="button" role="tab" aria-selected={view === k} className={view === k ? 'is-on' : ''} onClick={() => setView(k)}>
            <span className="tw-seg__ic">{icon}</span>
            <span><b>{label}</b><small>{hint}</small></span>
          </button>
        ))}
      </div>
      <div role="tabpanel">{view === 'list' ? list : content}</div>
    </div>
  );
}
