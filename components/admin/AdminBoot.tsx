'use client';
/**
 * Màn chờ khi mở trang quản trị: kiểm tra phiên, tải dữ liệu, hoặc vừa đăng nhập xong.
 * Cùng chủ đề "Cất cánh cùng DANAVA" với màn đăng nhập: biểu tượng DANAVA giữa quỹ đạo, máy bay giấy bay vòng.
 * Hiện ngay từ HTML máy chủ trả về nên không còn chớp màn đăng nhập. CSS: app/admin/admin-login.css (.boot).
 */
import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';

const STEPS = ['Đang kiểm tra phiên làm việc', 'Đang tải dữ liệu website', 'Đang chuẩn bị bảng điều khiển'];

export default function AdminBoot({ label }: { label?: string }) {
  const steps = label ? [label] : STEPS;
  const [i, setI] = useState(0);
  useEffect(() => {
    if (steps.length < 2) return;
    const t = window.setInterval(() => setI(n => Math.min(n + 1, steps.length - 1)), 1500);
    return () => window.clearInterval(t);
  }, [steps.length]);

  return (
    <div className="boot" role="status" aria-live="polite">
      <div className="boot-sky" aria-hidden="true">
        <span className="boot-blob boot-blob--a" />
        <span className="boot-blob boot-blob--b" />
        <span className="boot-grid" />
      </div>

      <div className="boot-stage">
        <div className="boot-orbit" aria-hidden="true">
          <span className="boot-ring boot-ring--outer" />
          <span className="boot-ring boot-ring--inner" />
          <span className="boot-spin boot-spin--plane"><span className="boot-trail" /><Send size={18} strokeWidth={2.3} className="boot-plane" /></span>
          <span className="boot-spin boot-spin--a"><i /></span>
          <span className="boot-spin boot-spin--b"><i /></span>
          <span className="boot-core">
            <span className="boot-pulse" />
            <span className="boot-pulse boot-pulse--late" />
            <img src="/assets/danava-mark.png" alt="" width={158} height={158} />
          </span>
        </div>

        <img className="boot-logo" src="/assets/danava-logo-trim.png" alt="DANAVA Solutions" width={554} height={135} />
        <p className="boot-text"><span key={steps[i]}>{steps[i]}</span><i className="boot-dots"><b /><b /><b /></i></p>
        <span className="boot-bar" aria-hidden="true"><span /></span>
      </div>

      <p className="boot-foot">DANAVA Solutions · Bảng điều khiển</p>
    </div>
  );
}
