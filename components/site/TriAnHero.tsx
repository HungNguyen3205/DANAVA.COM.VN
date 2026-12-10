/**
 * Đầu trang landing TRI ÂN: hai bàn tay (vẽ bằng SVG) cầm điện thoại hiển thị màn hình ứng dụng chăm sóc sức khỏe.
 * Màn hình dựng bằng HTML/CSS (không phải ảnh chụp), số liệu là DỮ LIỆU MINH HỌA — có nhãn ngay trên màn hình.
 * Kích thước trong màn hình dùng đơn vị cqi (theo bề rộng màn hình điện thoại) nên co giãn đúng tỉ lệ.
 * CSS: app/(site)/site-tri-an.css (khối .ta-hold, .ta-app).
 */
import { Activity, Bell, CalendarDays, Check, ChevronDown, ChevronRight, Droplet, HeartPulse, House, Mic, Moon, Phone, Pill, RefreshCw, Smile, Stethoscope, UserRound, Users } from 'lucide-react';

/** Đường biểu đồ nhỏ (dữ liệu minh họa) */
function Spark() {
  return (
    <svg className="ta-app__spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="ta-app__spark-fill" d="M0 22 C10 12 16 24 26 16 S42 10 50 18 S66 24 74 14 S90 8 100 6 V32 H0Z" />
      <path d="M0 22 C10 12 16 24 26 16 S42 10 50 18 S66 24 74 14 S90 8 100 6" />
      <circle cx="100" cy="6" r="3" />
    </svg>
  );
}

function AppScreen() {
  return (
    <div className="ta-app">
      <div className="ta-app__status"><b>9:41</b><span><i /><i /><i /><i /></span></div>
      <header className="ta-app__top">
        <img src="/assets/tri-an/logo-mark.png" alt="" width={44} height={42} />
        <span><b>Tri Ân Care</b>Chào bạn</span>
        <Bell className="ta-app__bell" />
      </header>
      <div className="ta-app__hero">
        <img src="/assets/tri-an/ong-ba.jpg" alt="" width={1200} height={662} />
        <b>Mẹ · 68 tuổi <ChevronDown /></b>
        <span>Cùng mẹ khỏe mỗi ngày</span>
        <small><RefreshCw />Cập nhật 2 phút trước</small>
      </div>
      <div className="ta-app__row"><b>Sức khỏe hôm nay</b><span>Xem tất cả <ChevronRight /></span></div>
      <div className="ta-app__grid">
        <div><p><HeartPulse />Nhịp tim</p><strong>72<small>bpm</small></strong><Spark /><em>Lần đo gần nhất: 09:39</em></div>
        <div><p><Droplet />Oxy trong máu</p><strong>98<small>%</small></strong><Spark /><em>Lần đo gần nhất: 09:39</em></div>
        <div><p><Stethoscope />Huyết áp</p><strong>122/78<small>mmHg</small></strong><Spark /><em>Lần đo gần nhất: 09:37</em></div>
        <div><p><Moon />Giấc ngủ</p><strong>7<small>giờ</small> 20<small>phút</small></strong><span className="ta-app__bars"><i /><i /><i /><i /><i /><i /><i /></span><em>Lần ghi nhận: đêm qua</em></div>
      </div>
      <div className="ta-app__device"><span className="ta-app__watch"><i>09:41</i></span><span><b>GS206</b><small><i />Đã kết nối</small></span><em>Đồng bộ</em></div>
      <div className="ta-app__row"><b>Lịch chăm sóc</b></div>
      <ul className="ta-app__plan">
        <li><time>08:00</time><Pill />Thuốc buổi sáng<em><Check />Đã xác nhận</em></li>
        <li><time>15:30</time><CalendarDays />Hẹn bác sĩ<span>Chi tiết <ChevronRight /></span></li>
      </ul>
      <div className="ta-app__anna"><span className="ta-app__blob"><i /></span><span><b>Trợ lý AI</b>Hôm nay bạn muốn hỏi gì?</span><em><Mic /></em></div>
      <div className="ta-app__sos"><b>Cần trợ giúp?</b><em><Phone />SOS</em></div>
      <p className="ta-app__demo">Dữ liệu minh họa</p>
      <nav className="ta-app__nav">
        <span className="is-on"><House />Trang chủ</span><span><Activity />Sức khỏe</span><span><Users />Gia đình</span><span><Smile />Trợ lý</span><span><UserRound />Cá nhân</span>
      </nav>
    </div>
  );
}

/**
 * Hai bàn tay 3D cầm điện thoại (ảnh do chủ website cung cấp) + màn hình ứng dụng thật bằng HTML.
 * 3 lớp: hand-base.webp (tay + máy, màn hình đã tô trơn) → màn hình HTML nắn theo góc nghiêng của máy
 * → hand-front.webp (chỉ phần ngón tay đè lên màn hình). Ảnh tạo bằng script từ ảnh gốc 1024×1024 (cắt còn 860×924).
 * Màn hình HTML dựng trong khung 300×680px rồi biến hình (matrix3d) vào 4 góc màn hình đo trên ảnh:
 * (487,22.6) (720,11) (685.7,550.4) (439.5,562.7). Lớp .ta-hold__stage 860×924px co theo bề rộng khung bằng
 * scale: tan(atan2(100cqi, 860px)); trình duyệt không hỗ trợ thì ẩn lớp này (màn hình trơn).
 */
export function TriAnHold() {
  return (
    <figure className="ta-hold" role="img" aria-label="Hai bàn tay cầm điện thoại mở ứng dụng chăm sóc sức khỏe người cao tuổi (dữ liệu minh họa)">
      <span className="ta-hold__disc" aria-hidden="true" />
      <img className="ta-hold__img" src="/assets/tri-an/hand-base.webp" alt="" width={860} height={924} fetchPriority="high" />
      <div className="ta-hold__stage" aria-hidden="true">
        <div className="ta-hold__screen"><AppScreen /></div>
      </div>
      <img className="ta-hold__img ta-hold__img--front" src="/assets/tri-an/hand-front.webp" alt="" width={860} height={924} />
    </figure>
  );
}
