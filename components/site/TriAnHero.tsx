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

/** Hai bàn tay cầm điện thoại: lớp sau (tay trái đỡ máy, các ngón lộ ở mép phải) + máy + lớp trước (ngón cái, tay phải chạm màn hình) */
export function TriAnHold() {
  const skin = (
    <defs>
      <radialGradient id="ta-skin" cx="35%" cy="30%" r="80%"><stop offset="0" stopColor="#ffe3cf" /><stop offset=".55" stopColor="#f5c2a0" /><stop offset="1" stopColor="#dd9a74" /></radialGradient>
      <linearGradient id="ta-sleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d76fe0" /><stop offset=".6" stopColor="#a54cc0" /><stop offset="1" stopColor="#7d3299" /></linearGradient>
      <linearGradient id="ta-sleeve2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f07ba6" /><stop offset=".6" stopColor="#d9467c" /><stop offset="1" stopColor="#a92a5c" /></linearGradient>
    </defs>
  );
  return (
    <figure className="ta-hold">
      <span className="ta-hold__disc" aria-hidden="true" />
      {/* Lớp sau */}
      <svg className="ta-hold__svg" viewBox="0 0 600 640" aria-hidden="true" focusable="false">
        {skin}
        {/* Ống tay áo trái + cổ tay */}
        <path d="M-60 560 C10 520 100 476 176 446 C196 438 214 446 222 466 L250 538 C256 556 248 572 230 580 C150 612 70 650 -20 700 Z" fill="url(#ta-sleeve)" />
        <path d="M168 442 C188 430 214 432 226 452 L256 532 C262 552 252 568 232 576 L214 582 C230 560 232 540 224 516 L200 456 C192 444 180 440 168 442 Z" fill="#e7a0f0" opacity=".9" />
        <path d="M222 470 C236 440 262 424 292 426 L300 528 C282 540 262 548 246 548 Z" fill="url(#ta-skin)" />
        {/* Lòng bàn tay sau máy */}
        <path d="M215 395 C240 330 330 300 400 318 C440 330 456 380 440 430 C420 490 330 520 262 500 C222 488 200 440 215 395 Z" fill="url(#ta-skin)" />
        {/* Bốn ngón lộ ra ở mép phải máy */}
        {[188, 238, 288, 338].map((y, i) => (
          <rect key={y} x={386} y={y} width={100 - i * 8} height={44} rx={22} fill="url(#ta-skin)" stroke="#d99572" strokeOpacity=".35" />
        ))}
      </svg>
      {/* Điện thoại */}
      <div className="ta-hold__phone" role="img" aria-label="Minh họa giao diện ứng dụng chăm sóc sức khỏe người cao tuổi (dữ liệu minh họa)">
        <span className="ta-hold__notch" aria-hidden="true" />
        <div className="ta-hold__screen" aria-hidden="true"><AppScreen /></div>
      </div>
      {/* Lớp trước */}
      <svg className="ta-hold__svg ta-hold__svg--front" viewBox="0 0 600 640" aria-hidden="true" focusable="false">
        {skin}
        {/* Ngón cái tay trái vắt qua mép trái */}
        <path transform="translate(-20 0)" d="M196 430 C188 400 192 368 206 344 C214 330 232 332 236 348 C242 372 238 404 230 432 C224 452 202 452 196 430 Z" fill="url(#ta-skin)" stroke="#d99572" strokeOpacity=".35" />
        {/* Tay phải: ống tay áo, nắm tay, ngón trỏ chạm màn hình */}
        <path d="M380 640 C392 600 410 566 436 548 L560 590 C552 610 548 626 546 640 Z" fill="url(#ta-sleeve2)" />
        <path d="M352 470 C350 430 380 408 420 410 C466 412 500 444 500 492 C500 540 462 572 416 572 C374 572 354 520 352 470 Z" fill="url(#ta-skin)" />
        <path d="M356 470 C352 430 346 380 338 336 C334 312 352 298 368 306 C380 312 384 330 388 352 L398 432 Z" fill="url(#ta-skin)" stroke="#d99572" strokeOpacity=".35" />
        <path d="M398 470 C420 466 446 470 466 480 M392 506 C416 502 444 506 466 516" fill="none" stroke="#d48c66" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" />
        {/* Vòng chạm */}
        <circle className="ta-hold__tap" cx="350" cy="306" r="16" />
      </svg>
    </figure>
  );
}
