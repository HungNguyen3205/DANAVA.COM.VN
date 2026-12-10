'use client';
/**
 * Bảng so sánh 3 gói (/bao-gia-web/) chia tab theo nhóm để trang không quá dài.
 * Mọi nhóm đều có sẵn trong HTML (nhóm chưa chọn chỉ bị ẩn) để Google và trình đọc màn hình vẫn đọc được khi cần.
 */
import { useState } from 'react';
import { Check, Minus } from 'lucide-react';
import { COMPARE, PLANS, formatVnd, type Cell } from '@/lib/web-pricing';

const ALT: Record<string, string> = { 'khoi-dau': 'Cất cánh', 'kinh-doanh': 'Bay cao', 'thuong-hieu': 'Vươn tầm' };
const TONE: Record<string, string> = { 'khoi-dau': 'sky', 'kinh-doanh': 'sun', 'thuong-hieu': 'navy' };
const COST = 'Chi phí';

function CellView({ c }: { c: Cell }) {
  if (c === true) return <span className="bgw-yes"><Check aria-hidden="true" /><span className="s-sr">Đã bao gồm</span></span>;
  if (c === 'up') return <span className="bgw-up"><Minus aria-hidden="true" />Nâng cấp theo nhu cầu</span>;
  return <>{c}</>;
}

export function WebPricingCompare() {
  const tabs = [...COMPARE.map(g => g.title), COST];
  const [tab, setTab] = useState(tabs[0]);
  const hot = (i: number) => (PLANS[i].badge ? 'is-hot' : undefined);
  return (
    <div className="bgw-compare">
      <div className="bgw-tabs" role="group" aria-label="Chọn nhóm hạng mục">
        {tabs.map(t => (
          <button key={t} type="button" className="bgw-tab" aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>
      <div className="bgw-table-wrap" role="region" aria-label="Bảng so sánh ba gói" tabIndex={0}>
        <table className="bgw-table">
          <caption className="s-sr">So sánh quyền lợi ba gói thiết kế website</caption>
          <thead>
            <tr>
              <th scope="col">Hạng mục</th>
              {PLANS.map(p => (
                <th scope="col" key={p.id} className={`bgw-table__head bgw-table__head--${TONE[p.id]}${p.badge ? ' is-hot' : ''}`}>
                  <span className="bgw-table__alt">{ALT[p.id]}</span>
                  <span className="bgw-table__plan">{p.name}</span>
                  <span className="bgw-table__price">{formatVnd(p.price)}</span>
                </th>
              ))}
            </tr>
          </thead>
          {COMPARE.map(g => (
            <tbody key={g.title} hidden={tab !== g.title}>
              {g.rows.map(r => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  {r.cells.map((c, i) => <td key={i} className={hot(i)}><CellView c={c} /></td>)}
                </tr>
              ))}
            </tbody>
          ))}
          <tbody hidden={tab !== COST}>
            <tr>
              <th scope="row">Thiết kế và triển khai (một lần)</th>
              {PLANS.map((p, i) => <td key={p.id} className={hot(i)}><b>{formatVnd(p.price)}</b></td>)}
            </tr>
            <tr>
              <th scope="row">Hosting và bảo trì từ năm thứ hai</th>
              {PLANS.map((p, i) => <td key={p.id} className={hot(i)}>{formatVnd(p.maintenance)}/năm</td>)}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
