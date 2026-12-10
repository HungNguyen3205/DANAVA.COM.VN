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

/** Một ngón tay nằm ngang (lộ ra ở mép phải máy): thân bo tròn, hơi trĩu xuống ở đầu ngón, có nếp đốt */
function Finger({ y, h, tip, droop }: { y: number; h: number; tip: number; droop: number }) {
  const r = h / 2;
  return (
    <g>
      <path d={`M380 ${y - r} C${tip - 40} ${y - r} ${tip - r - 6} ${y - r + droop * 0.4} ${tip - r} ${y - r + droop} A${r} ${r} 0 0 1 ${tip - r} ${y + r + droop} C${tip - 40} ${y + r + droop * 0.4} ${tip - 60} ${y + r} 380 ${y + r} Z`} fill="url(#ta-fing-h)" />
      <path d={`M${tip - r - 14} ${y - r + droop * 0.7 + 6} q-5 ${r - 6} 0 ${2 * r - 12}`} fill="none" stroke="#c97e5b" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" />
      <path d={`M${tip - 44} ${y - r + 5} C${tip - 30} ${y - r + 4} ${tip - r} ${y - r + droop * 0.5 + 4} ${tip - r + 4} ${y - r + droop + 5}`} fill="none" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

/**
 * Hai bàn tay cầm điện thoại (vẽ trong hệ tọa độ của máy chưa nghiêng: máy chiếm x 190–410, y 30–506;
 * cả hai lớp được xoay 5° quanh tâm máy (300,268) cho khớp với `rotate: 5deg` của .ta-hold__phone).
 * Lớp sau: tay trái đỡ máy (lòng bàn tay, cổ tay, 4 ngón lộ ở mép phải). Lớp trước: ngón cái trái, tay phải chạm màn hình.
 */
export function TriAnHold() {
  const defs = (
    <defs>
      <radialGradient id="ta-skin" cx="38%" cy="28%" r="78%"><stop offset="0" stopColor="#ffeadc" /><stop offset=".5" stopColor="#f7c8a9" /><stop offset=".85" stopColor="#e7a682" /><stop offset="1" stopColor="#d48f6b" /></radialGradient>
      <linearGradient id="ta-fing-h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f0b591" /><stop offset=".28" stopColor="#ffe6d6" /><stop offset=".65" stopColor="#f6c5a5" /><stop offset="1" stopColor="#cf8762" /></linearGradient>
      <linearGradient id="ta-fing-v" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d08b66" /><stop offset=".3" stopColor="#f8cfb3" /><stop offset=".55" stopColor="#ffe8da" /><stop offset="1" stopColor="#d9946f" /></linearGradient>
      <linearGradient id="ta-nail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff6f2" /><stop offset="1" stopColor="#f3c4b6" /></linearGradient>
      <linearGradient id="ta-sleeve" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d97ae2" /><stop offset=".55" stopColor="#a952c3" /><stop offset="1" stopColor="#74308f" /></linearGradient>
      <linearGradient id="ta-sleeve2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f387ae" /><stop offset=".55" stopColor="#d9467c" /><stop offset="1" stopColor="#9f2656" /></linearGradient>
      <radialGradient id="ta-ao" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#6b2a2a" stopOpacity=".28" /><stop offset="1" stopColor="#6b2a2a" stopOpacity="0" /></radialGradient>
    </defs>
  );
  return (
    <figure className="ta-hold">
      <span className="ta-hold__disc" aria-hidden="true" />
      <span className="ta-hold__floor" aria-hidden="true" />
      {/* Lớp sau */}
      <svg className="ta-hold__svg" viewBox="0 0 600 640" aria-hidden="true" focusable="false">
        {defs}
        <g transform="rotate(5 300 268)">
          {/* Cổ tay + ống tay áo trái */}
          <path d="M196 500 C186 556 170 606 150 672 L306 672 C304 616 310 572 324 536 Z" fill="url(#ta-fing-v)" />
          <path d="M112 606 C168 586 262 584 336 602 L360 700 L92 700 Z" fill="url(#ta-sleeve)" />
          <path d="M114 604 C170 584 262 582 336 600 L341 622 C266 604 174 606 118 626 Z" fill="#eaa6f2" opacity=".85" />
          {/* Lòng bàn tay sau máy (lộ ra ở mép trái và dưới máy) */}
          <path d="M174 372 C170 304 232 262 304 262 C384 264 434 302 436 362 L432 474 C428 534 380 574 302 576 C230 578 180 540 174 482 Z" fill="url(#ta-skin)" />
          <path d="M196 540 C226 566 270 574 304 574" fill="none" stroke="#c97e5b" strokeOpacity=".35" strokeWidth="3" strokeLinecap="round" />
          {/* Bốn ngón ôm mép phải máy */}
          <Finger y={196} h={44} tip={478} droop={6} />
          <Finger y={246} h={44} tip={484} droop={8} />
          <Finger y={296} h={42} tip={474} droop={9} />
          <Finger y={343} h={36} tip={452} droop={8} />
          {/* Bóng tiếp xúc giữa ngón và cạnh máy */}
          <ellipse cx="414" cy="270" rx="14" ry="110" fill="url(#ta-ao)" />
        </g>
      </svg>
      {/* Điện thoại */}
      <div className="ta-hold__phone" role="img" aria-label="Minh họa giao diện ứng dụng chăm sóc sức khỏe người cao tuổi (dữ liệu minh họa)">
        <span className="ta-hold__btn ta-hold__btn--a" aria-hidden="true" />
        <span className="ta-hold__btn ta-hold__btn--b" aria-hidden="true" />
        <span className="ta-hold__notch" aria-hidden="true" />
        <div className="ta-hold__screen" aria-hidden="true"><AppScreen /></div>
      </div>
      {/* Lớp trước */}
      <svg className="ta-hold__svg ta-hold__svg--front" viewBox="0 0 600 640" aria-hidden="true" focusable="false">
        {defs}
        <g transform="rotate(5 300 268)">
          {/* Ngón cái trái vắt qua viền trái */}
          <g transform="translate(180 494) rotate(16) scale(.86)">
            <path d="M-26 20 C-28 -30 -24 -80 -20 -112 C-18 -132 -4 -140 8 -136 C20 -132 24 -118 22 -100 C18 -66 16 -26 22 20 Z" fill="url(#ta-fing-v)" />
            <rect x="-11" y="-134" width="24" height="28" rx="11" fill="url(#ta-nail)" stroke="#d99a86" strokeOpacity=".5" />
            <path d="M-8 -128 q4 -3 10 -1" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M-14 -62 q10 4 22 0" fill="none" stroke="#c97e5b" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Tay phải: ống tay áo, nắm tay, ngón trỏ chạm màn hình */}
          <path d="M452 604 C486 582 548 574 600 590 L660 690 L470 700 Z" fill="url(#ta-sleeve2)" />
          <path d="M454 602 C488 580 548 572 600 588 L606 608 C552 594 494 600 462 622 Z" fill="#f8a9c6" opacity=".9" />
          <path d="M392 500 C394 462 426 446 462 450 C506 456 532 488 530 530 C528 574 496 600 460 600 C424 600 396 574 394 538 Z" fill="url(#ta-skin)" />
          {/* Ba ngón co lại */}
          {[[386, 502, 48], [392, 533, 46], [404, 563, 40]].map(([x, y, w]) => (
            <g key={y}>
              <rect x={x} y={y} width={w} height="30" rx="15" fill="url(#ta-fing-h)" />
              <path d={`M${x + 12} ${y + 6} q-4 11 0 22`} fill="none" stroke="#c97e5b" strokeOpacity=".4" strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ))}
          <path d="M478 474 q20 8 30 26 M484 522 q16 6 26 20" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="4" strokeLinecap="round" />
          {/* Ngón trỏ */}
          <g transform="translate(420 480) rotate(-25)">
            <path d="M-19 12 C-19 -40 -17 -100 -16 -138 A16 16 0 0 1 16 -138 C17 -100 19 -40 19 12 Z" fill="url(#ta-fing-v)" />
            <rect x="-10" y="-152" width="20" height="26" rx="9" fill="url(#ta-nail)" stroke="#d99a86" strokeOpacity=".5" />
            <path d="M-6 -147 q4 -3 9 -1" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M-11 -94 q11 4 22 0 M-13 -54 q13 5 26 0" fill="none" stroke="#c97e5b" strokeOpacity=".45" strokeWidth="2.5" strokeLinecap="round" />
          </g>
          {/* Vòng chạm */}
          <circle className="ta-hold__tap" cx="352" cy="330" r="15" />
        </g>
      </svg>
    </figure>
  );
}
