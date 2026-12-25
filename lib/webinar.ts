/**
 * DANAVA WEBINAR & WORKSHOP — phần dùng chung (không đụng database): kiểu dữ liệu, nội dung webinar đầu tiên,
 * lịch định kỳ (giờ Việt Nam), chuẩn hoá số điện thoại, kiểm tra form đăng ký, link lịch Google / file ICS.
 * Lưu trữ ở lib/webinar-db.ts (bảng webinar_*, migration 16 trong lib/database.ts).
 */

/** Giờ Việt Nam cố định UTC+7 (không đổi giờ mùa hè) */
export const VN_OFFSET_MS = 7 * 3600_000;
export const WEBINAR_TZ = 'Asia/Ho_Chi_Minh';

export const WEBINAR_TOPICS = [
  { id: 'quan-ly-van-hanh', label: 'Quản lý và vận hành doanh nghiệp' },
  { id: 'quan-ly-phong-tap', label: 'Quản lý Gym, Yoga, Pilates, Spa' },
  { id: 'digital-marketing', label: 'Digital Marketing' },
  { id: 'ung-dung-ai', label: 'Ứng dụng AI' },
  { id: 'website-landing', label: 'Thiết kế Website & Landing Page' },
  { id: 'setup-phong-gym', label: 'Setup phòng Gym' },
  { id: 'chuyen-doi-so', label: 'Chuyển đổi số' },
  { id: 'kinh-doanh-hoi-vien', label: 'Kinh doanh và phát triển hội viên' }
] as const;
export type WebinarTopic = (typeof WEBINAR_TOPICS)[number]['id'];
export const topicLabel = (id: string) => WEBINAR_TOPICS.find(t => t.id === id)?.label || id;

export const WEBINAR_KIND = { webinar: 'Webinar', workshop: 'Workshop' } as const;
export type WebinarKind = keyof typeof WEBINAR_KIND;

export const BUSINESS_MODELS = ['Phòng Gym', 'CLB Yoga', 'Studio Pilates', 'Phòng Fitness', 'Spa & Wellness', 'Chuỗi nhiều cơ sở', 'Chuẩn bị mở phòng tập', 'Khác'] as const;
export const BRANCH_COUNTS = ['Chưa mở', '1 cơ sở', '2–3 cơ sở', '4 cơ sở trở lên'] as const;
export const MEMBER_SIZES = ['Dưới 100 hội viên', '100–300 hội viên', '300–1.000 hội viên', 'Trên 1.000 hội viên'] as const;

export type WebinarSpeaker = { name: string; title: string; image: string; bio: string[] };
export type WebinarFeature = { title: string; text: string; image: string };
export type WebinarAgenda = { minutes: number; title: string };
export type WebinarFaq = { q: string; a: string };
/** source: lấy giá / quà tặng trực tiếp từ trang Combo phòng tập (lib/combo-gym.ts) để hai trang luôn khớp; bỏ trống = dùng chữ tự nhập */
export type WebinarOffer = { enabled: boolean; title: string; price: string; note: string; href: string; source?: 'combo-landing' | 'combo-marketing' | '' };
export type WebinarSchedule = {
  /** 0 = Chủ nhật … 6 = Thứ Bảy */
  days: number[];
  start: string; // HH:MM giờ Việt Nam
  end: string;
  capacity: number;
  /** Tạo sẵn buổi cho bao nhiêu tuần tới */
  weeksAhead: number;
};

export type WebinarContent = {
  title: string;
  kind: WebinarKind;
  topics: WebinarTopic[];
  featured: boolean;
  recurring: boolean;
  /** Mô tả ngắn trên thẻ danh sách */
  summary: string;
  thumb: string;
  format: string; // Hình thức: Online qua Google Meet…
  durationMin: number;
  hero: { kicker: string; headline: string; sub: string; highlights: string[]; image: string; phone: string; primary: string; secondary: { label: string; href: string } };
  pains: { title: string; items: string[]; message: string };
  features: { title: string; items: WebinarFeature[] };
  agenda: WebinarAgenda[];
  benefits: string[];
  audience: string[];
  speakers: WebinarSpeaker[];
  showClients: boolean;
  /** Logo chạy dưới ảnh đầu trang: tên đối tác chọn theo thứ tự (trống = mọi đối tác đang hiện trên trang chủ) */
  logos: string[];
  /** Logo riêng của webinar (không có trong Thương hiệu → Đối tác): tên + ảnh đã tải lên; hiện sau các logo đã chọn */
  customLogos: { name: string; logo: string }[];
  /** Băng chuyền video: link video chọn từ Hình ảnh & Video theo thứ tự (trống = tự lấy nhóm "DANAVA") */
  videos: string[];
  schedule: WebinarSchedule;
  faq: WebinarFaq[];
  endCta: { title: string; text: string };
  offers: { enabled: boolean; title: string; items: WebinarOffer[] };
  recordingUrl: string;
  documents: { title: string; href: string }[];
  seo: { title: string; description: string; image: string };
};

/** scheduled: tự xuất bản khi tới publishAt (mốc thời gian ms) */
export const WEBINAR_STATUS = { draft: 'Nháp', published: 'Đã xuất bản', scheduled: 'Hẹn giờ xuất bản' } as const;
export type WebinarStatus = keyof typeof WEBINAR_STATUS;
export type Webinar = { id: string; slug: string; status: WebinarStatus; publishAt: number; live: boolean; content: WebinarContent; updatedAt: number; updatedBy: string };
/** Đang hiện cho khách: đã xuất bản, hoặc hẹn giờ và đã tới giờ */
export const isLive = (status: string, publishAt: number, now = Date.now()) => status === 'published' || (status === 'scheduled' && publishAt > 0 && publishAt <= now);

export const SESSION_STATUS = { open: 'Mở đăng ký', closed: 'Đóng đăng ký', cancelled: 'Đã huỷ' } as const;
export type SessionStatus = keyof typeof SESSION_STATUS;
export type WebinarSession = { id: string; webinarId: string; startsAt: number; endsAt: number; capacity: number; status: SessionStatus; taken: number };

/** Trạng thái người đăng ký (điểm danh). Bước bán hàng đi theo CRM (lib/crm.ts). */
export const REG_STATUS = {
  registered: 'Đã đăng ký',
  confirmed: 'Đã xác nhận',
  attended: 'Đã tham dự',
  no_show: 'Không tham dự',
  waitlist: 'Danh sách chờ',
  cancelled: 'Đã huỷ'
} as const;
export type RegStatus = keyof typeof REG_STATUS;
/** Trạng thái giữ một suất của buổi */
export const HOLDS_SEAT: RegStatus[] = ['registered', 'confirmed', 'attended', 'no_show'];

/* ───────────────────────── Nội dung webinar đầu tiên (thông tin do DANAVA cung cấp) ───────────────────────── */

export const STUDIO_WEBINAR_SLUG = 'danava-studio';

export const STUDIO_WEBINAR: WebinarContent = {
  title: 'Vận hành phòng tập thông minh cùng DANAVA Studio',
  kind: 'webinar',
  topics: ['quan-ly-phong-tap', 'quan-ly-van-hanh', 'chuyen-doi-so', 'kinh-doanh-hoi-vien'],
  featured: true,
  recurring: true,
  summary: '45 phút khám phá giải pháp quản lý và vận hành phòng tập thông minh: thực trạng, cách tối ưu và demo trực tiếp DANAVA Studio.',
  thumb: '/assets/studio/dashboard.webp',
  format: 'Trực tuyến qua Google Meet',
  durationMin: 45,
  hero: {
    kicker: 'DANAVA WEBINAR – MIỄN PHÍ',
    headline: 'Bạn mở phòng tập để kinh doanh, hay để mỗi ngày bận rộn với đống việc quản lý?',
    sub: '45 phút khám phá giải pháp quản lý và vận hành phòng tập thông minh cùng DANAVA Studio.',
    highlights: ['45 phút chia sẻ và demo trực tiếp', '20 suất đăng ký mỗi buổi', 'Tặng 14 ngày trải nghiệm DANAVA Studio', 'Tổ chức trực tuyến qua Google Meet'],
    image: '/assets/studio/dashboard.webp',
    phone: '/assets/studio/app-01-trang-chu.webp',
    primary: 'Đăng ký webinar miễn phí',
    secondary: { label: 'Khám phá DANAVA Studio', href: '/giai-phap/danava-studio/' }
  },
  pains: {
    title: 'Những việc đang lấy hết thời gian của chủ phòng tập',
    items: [
      'Quản lý hội viên bằng Excel và sổ sách',
      'Không kiểm soát được gói tập hết hạn',
      'Khó quản lý lịch lớp và huấn luyện viên',
      'Điểm danh thủ công',
      'Không nắm rõ doanh thu và công nợ',
      'Nhân viên làm việc thiếu đồng bộ',
      'Khó phát triển thêm chi nhánh',
      'Thiếu công cụ chăm sóc và giữ chân hội viên'
    ],
    message: 'Đừng để công việc quản lý thủ công lấy hết thời gian phát triển kinh doanh của bạn.'
  },
  features: {
    title: 'DANAVA Studio giải quyết thế nào',
    // Chỉ các tính năng có ảnh chụp màn hình thật của sản phẩm (public/assets/studio)
    items: [
      { title: 'Quản lý hội viên', text: 'Hồ sơ, lịch sử tập và gói đang dùng của từng hội viên ở một nơi.', image: '/assets/studio/members.webp' },
      { title: 'Quản lý gói tập', text: 'Tạo gói, theo dõi hạn dùng và gia hạn đúng lúc.', image: '/assets/studio/packages.webp' },
      { title: 'Lịch lớp và huấn luyện viên', text: 'Xếp lịch lớp, phân công huấn luyện viên, theo dõi sĩ số.', image: '/assets/studio/classes.webp' },
      { title: 'Check-in QR', text: 'Hội viên check-in bằng mã QR, không còn điểm danh thủ công.', image: '/assets/studio/checkin.webp' },
      { title: 'Doanh thu và bán hàng', text: 'Bán gói, thu tiền và xem doanh thu theo ngày, theo cơ sở.', image: '/assets/studio/sell.webp' },
      { title: 'Quản lý nhân sự', text: 'Tài khoản, phân quyền và hoa hồng của nhân viên.', image: '/assets/studio/staff.webp' },
      { title: 'Quản lý đa chi nhánh', text: 'Một tài khoản quản lý nhiều cơ sở, hội viên chọn phòng tập trên app.', image: '/assets/studio/app-13-nhieu-phong-tap.webp' },
      { title: 'App hội viên riêng', text: 'App mang thương hiệu phòng tập: gói của tôi, gia hạn, thông báo.', image: '/assets/studio/app-01-trang-chu.webp' },
      { title: 'Báo cáo kinh doanh', text: 'Báo cáo doanh thu, hội viên mới, gia hạn và hiệu quả từng gói.', image: '/assets/studio/reports.webp' },
      { title: 'Đặt lịch và đăng ký lớp', text: 'Hội viên tự đặt lịch, đăng ký lớp; phòng tập duyệt trên một màn hình.', image: '/assets/studio/bookings.webp' }
    ]
  },
  agenda: [
    { minutes: 5, title: 'Giới thiệu và thực trạng vận hành phòng tập' },
    { minutes: 10, title: 'Những vấn đề thường gặp và phương pháp tối ưu' },
    { minutes: 20, title: 'Demo trực tiếp DANAVA Studio' },
    { minutes: 10, title: 'Hỏi đáp, tư vấn và hướng dẫn trải nghiệm' }
  ],
  benefits: [
    'Được tư vấn mô hình vận hành phù hợp',
    'Xem demo phần mềm trực tiếp',
    'Hiểu cách số hoá quy trình quản lý',
    'Hướng dẫn quản lý và chăm sóc hội viên',
    'Nhận 14 ngày trải nghiệm DANAVA Studio miễn phí',
    'Kết nối với đội ngũ tư vấn DANAVA Solutions'
  ],
  audience: ['Chủ phòng Gym', 'Chủ CLB Yoga', 'Chủ Studio Pilates', 'Chủ phòng Fitness', 'Chủ Spa & Wellness', 'Quản lý phòng tập', 'Nhà đầu tư chuẩn bị mở phòng tập', 'Đơn vị kinh doanh mô hình chuỗi'],
  speakers: [{
    name: 'Lê Tấn Thành',
    title: 'CEO & Founder DANAVA Solutions',
    image: '/assets/about/founder.webp',
    bio: ['Founder Yoga Club Vietnam', 'Kinh nghiệm trong lĩnh vực Yoga, truyền thông và công nghệ', 'Phát triển giải pháp chuyển đổi số cho ngành Wellness', 'Đồng hành cùng các đơn vị kinh doanh phòng tập']
  }],
  showClients: true,
  logos: [], customLogos: [],
  videos: [],
  schedule: { days: [6, 0], start: '20:30', end: '21:15', capacity: 20, weeksAhead: 2 },
  faq: [
    { q: 'Webinar có mất phí không?', a: 'Không. Webinar hoàn toàn miễn phí, bạn chỉ cần đăng ký trước để giữ suất (mỗi buổi 20 suất).' },
    { q: 'Tôi chưa mở phòng tập có tham gia được không?', a: 'Được. Webinar phù hợp cả nhà đầu tư đang chuẩn bị mở phòng tập, để hình dung trước quy trình vận hành và quản lý.' },
    { q: 'Tôi đang sử dụng phần mềm khác có tham gia được không?', a: 'Được. Bạn có thể so sánh cách làm hiện tại với DANAVA Studio và hỏi trực tiếp về việc chuyển dữ liệu.' },
    { q: 'Webinar diễn ra trong bao lâu?', a: 'Khoảng 45 phút: 15 phút chia sẻ, 20 phút demo trực tiếp và 10 phút hỏi đáp.' },
    { q: 'Tôi nhận link Google Meet bằng cách nào?', a: 'Sau khi đăng ký, đội ngũ DANAVA liên hệ qua Zalo hoặc số điện thoại bạn để lại để xác nhận và gửi link Google Meet trước buổi webinar.' },
    { q: 'Tôi có được trải nghiệm phần mềm sau webinar không?', a: 'Có. Người tham dự được tặng 14 ngày trải nghiệm DANAVA Studio, đội ngũ DANAVA hướng dẫn cài đặt ban đầu.' },
    { q: 'DANAVA Studio phù hợp với mô hình nào?', a: 'Phòng Gym, CLB Yoga, Studio Pilates, Fitness, Spa & Wellness, từ một cơ sở đến chuỗi nhiều chi nhánh.' },
    { q: 'Tôi có thể đổi lịch tham gia không?', a: 'Có. Bạn liên hệ hotline hoặc Zalo DANAVA để chuyển sang buổi khác còn suất.' }
  ],
  endCta: { title: '45 phút để khám phá một cách vận hành phòng tập thông minh hơn.', text: 'Đăng ký webinar miễn phí – Nhận 14 ngày trải nghiệm DANAVA Studio.' },
  offers: {
    enabled: true,
    title: 'Giải pháp đi kèm dành cho phòng tập',
    items: [
      { enabled: true, title: 'Landing page phòng tập', price: 'Chỉ từ 500.000đ', note: 'Phí duy trì 1.000.000đ/năm.', href: '/combo-phong-tap/', source: 'combo-landing' },
      { enabled: true, title: 'Marketing phòng tập', price: 'Từ 1.990.000đ/tháng', note: 'Tặng 1 tháng sử dụng DANAVA Studio có app hội viên riêng, theo chính sách chương trình.', href: '/combo-phong-tap/', source: 'combo-marketing' }
    ]
  },
  recordingUrl: '',
  documents: [],
  seo: {
    title: 'Webinar DANAVA Studio miễn phí: vận hành phòng tập thông minh',
    description: '45 phút chia sẻ và demo trực tiếp phần mềm quản lý phòng tập DANAVA Studio qua Google Meet. 20 suất mỗi buổi, tặng 14 ngày trải nghiệm.',
    image: '/assets/studio/dashboard.webp'
  }
};

/* ───────────────────────── Lịch định kỳ ───────────────────────── */

const HM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const minutesOf = (hm: string) => { const m = HM.exec(hm); return m ? Number(m[1]) * 60 + Number(m[2]) : -1; };

/** Các buổi theo lịch định kỳ, bắt đầu sau `from`, trong `weeksAhead` tuần (mốc thời gian UTC ms). */
export function recurringStarts(s: WebinarSchedule, from = Date.now()): { startsAt: number; endsAt: number }[] {
  const a = minutesOf(s.start), b = minutesOf(s.end);
  if (a < 0 || b <= a || !s.days.length) return [];
  const local = new Date(from + VN_OFFSET_MS);
  const y = local.getUTCFullYear(), mo = local.getUTCMonth(), d = local.getUTCDate();
  const out: { startsAt: number; endsAt: number }[] = [];
  for (let i = 0; i < Math.max(1, Math.min(12, s.weeksAhead)) * 7; i++) {
    const dayUtc = Date.UTC(y, mo, d + i);
    if (!s.days.includes(new Date(dayUtc).getUTCDay())) continue;
    const startsAt = dayUtc + a * 60_000 - VN_OFFSET_MS;
    if (startsAt <= from) continue;
    out.push({ startsAt, endsAt: dayUtc + b * 60_000 - VN_OFFSET_MS });
  }
  return out;
}

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const two = (n: number) => String(n).padStart(2, '0');
/** "Thứ Bảy, 26/12/2026" theo giờ Việt Nam */
export function vnDate(ms: number) {
  const t = new Date(ms + VN_OFFSET_MS);
  return `${WEEKDAY[t.getUTCDay()]}, ${two(t.getUTCDate())}/${two(t.getUTCMonth() + 1)}/${t.getUTCFullYear()}`;
}
/** Ngày giờ Việt Nam tách phần (thẻ lịch kiểu vé): { weekday: 'Thứ Bảy', day: '26', month: 12, year: 2026 } */
export function vnDateParts(ms: number) {
  const t = new Date(ms + VN_OFFSET_MS);
  return { weekday: WEEKDAY[t.getUTCDay()], dow: t.getUTCDay(), day: two(t.getUTCDate()), month: t.getUTCMonth() + 1, year: t.getUTCFullYear() };
}
export function vnTime(ms: number) { const t = new Date(ms + VN_OFFSET_MS); return `${two(t.getUTCHours())}:${two(t.getUTCMinutes())}`; }
export const vnRange = (a: number, b: number) => `${vnTime(a)}–${vnTime(b)}`;
export const scheduleText = (s: WebinarSchedule) => `${s.days.map(d => WEEKDAY[d]).join(', ')} · ${s.start}–${s.end}`;

/** Buổi còn nhận đăng ký: chưa bắt đầu, đang mở, còn suất */
export const seatsLeft = (x: Pick<WebinarSession, 'capacity' | 'taken'>) => Math.max(0, x.capacity - x.taken);
export const sessionOpen = (x: WebinarSession, now = Date.now()) => x.status === 'open' && x.startsAt > now;

/** Nhãn trạng thái thẻ webinar */
export const CARD_STATUS = {
  open: 'Đang mở đăng ký',
  full: 'Đã đầy',
  upcoming: 'Sắp diễn ra',
  replay: 'Có video xem lại',
  ended: 'Đã kết thúc'
} as const;
export type CardStatus = keyof typeof CARD_STATUS;
export function cardStatus(w: Pick<WebinarContent, 'recordingUrl'>, sessions: WebinarSession[], now = Date.now()): CardStatus {
  const future = sessions.filter(x => x.status !== 'cancelled' && x.startsAt > now);
  if (future.some(x => x.status === 'open' && seatsLeft(x) > 0)) return 'open';
  if (future.some(x => x.status === 'open')) return 'full';
  if (future.length) return 'upcoming';
  return w.recordingUrl ? 'replay' : 'ended';
}

/* ───────────────────────── Form đăng ký ───────────────────────── */

/** Số di động / cố định Việt Nam → dạng 0xxxxxxxxx; sai → '' */
export function normalizePhone(v: unknown): string {
  if (typeof v !== 'string' || v.length > 25) return '';
  let d = v.replace(/[\s.\-()]/g, '');
  if (d.startsWith('+84')) d = '0' + d.slice(3);
  else if (/^84\d{9,10}$/.test(d)) d = '0' + d.slice(2);
  return /^0[1-9]\d{8,9}$/.test(d) ? d : '';
}

const EMAIL = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const pick = <T extends readonly string[]>(v: unknown, list: T): T[number] | '' => (typeof v === 'string' && (list as readonly string[]).includes(v) ? v as T[number] : '');

/** interest / question / marketing: form trang /webinar/ (bản event); bản ghi cũ không có → coi như trống. marketing = đồng ý nhận tin (không bắt buộc, tách khỏi đồng ý tham gia). */
export type RegExtra = { company: string; model: string; province: string; branches: string; members: string; software: string; need: string; interest?: string; question?: string; marketing?: boolean };
export type RegInput = { name: string; phone: string; email: string; sessionId: string; extra: RegExtra; utm: Record<string, string>; waitlist: boolean };

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'ref', 'landing', 'referrer', 'campaign'] as const;

/** Kiểm tra form đăng ký phía máy chủ. Trả về lỗi (chuỗi) hoặc dữ liệu sạch. */
export function cleanRegistration(b: Record<string, unknown>): RegInput | string {
  const name = str(b.name, 150);
  if (name.length < 2) return 'Vui lòng nhập họ và tên.';
  const phone = normalizePhone(b.phone);
  if (!phone) return 'Số điện thoại / Zalo chưa đúng (10 số, ví dụ 0935 917 677).';
  const email = str(b.email, 200);
  if (!email && b.requireEmail === true) return 'Vui lòng nhập email để nhận hướng dẫn tham gia.';
  if (email && !EMAIL.test(email)) return 'Email chưa đúng định dạng.';
  const sessionId = str(b.sessionId, 40);
  if (!/^[a-z0-9_-]{6,40}$/i.test(sessionId)) return 'Vui lòng chọn buổi webinar.';
  if (b.consent !== true) return 'Vui lòng đồng ý chính sách bảo mật và xử lý thông tin đăng ký.';
  const e = (b.extra && typeof b.extra === 'object' ? b.extra : {}) as Record<string, unknown>;
  const extra: RegExtra = {
    company: str(e.company, 150), model: pick(e.model, BUSINESS_MODELS), province: str(e.province, 80),
    branches: pick(e.branches, BRANCH_COUNTS), members: pick(e.members, MEMBER_SIZES), software: str(e.software, 150),
    need: typeof e.need === 'string' ? e.need.trim().slice(0, 1000) : '',
    interest: str(e.interest, 150), question: typeof e.question === 'string' ? e.question.trim().slice(0, 1000) : '', marketing: e.marketing === true
  };
  const u = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, unknown>;
  const utm: Record<string, string> = {};
  for (const k of UTM_KEYS) { const v = str(u[k], k === 'referrer' || k === 'landing' ? 300 : 120); if (v) utm[k] = v; }
  return { name, phone, email, sessionId, extra, utm, waitlist: b.waitlist === true };
}

/** Mã đăng ký đọc qua điện thoại được: bỏ chữ dễ nhầm (0/O, 1/I/L) */
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function regCode(rand: (n: number) => number = n => Math.floor(Math.random() * n)) {
  let s = 'WB-';
  for (let i = 0; i < 6; i++) s += CODE_CHARS[rand(CODE_CHARS.length)];
  return s;
}

/** Nguồn đăng ký dễ đọc cho bảng quản trị */
export function sourceLabel(utm: Record<string, string>) {
  if (utm.utm_source) return [utm.utm_source, utm.utm_medium, utm.utm_campaign].filter(Boolean).join(' / ');
  if (utm.gclid) return 'google-ads';
  if (utm.fbclid) return 'facebook';
  if (utm.ref) return utm.ref;
  if (utm.referrer) { try { return new URL(utm.referrer).hostname.replace(/^www\./, ''); } catch { /* bỏ qua */ } }
  return 'Trực tiếp';
}

/* ───────────────────────── Lịch: Google Calendar + ICS ───────────────────────── */

const icsTime = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
export function googleCalendarUrl(e: { title: string; startsAt: number; endsAt: number; details: string }) {
  const q = new URLSearchParams({ action: 'TEMPLATE', text: e.title, dates: `${icsTime(e.startsAt)}/${icsTime(e.endsAt)}`, details: e.details, ctz: WEBINAR_TZ });
  return `https://calendar.google.com/calendar/render?${q.toString()}`;
}
const icsEscape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
export function icsFile(e: { uid: string; title: string; startsAt: number; endsAt: number; details: string; url: string }, now = Date.now()) {
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DANAVA Solutions//Webinar//VI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT', `UID:${e.uid}@danava.com.vn`, `DTSTAMP:${icsTime(now)}`, `DTSTART:${icsTime(e.startsAt)}`, `DTEND:${icsTime(e.endsAt)}`,
    `SUMMARY:${icsEscape(e.title)}`, `DESCRIPTION:${icsEscape(e.details)}`, `URL:${e.url}`,
    'BEGIN:VALARM', 'TRIGGER:-PT1H', 'ACTION:DISPLAY', 'DESCRIPTION:Webinar DANAVA sắp bắt đầu', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''
  ].join('\r\n');
}

/* ───────────────────────── Kiểm tra nội dung webinar (dùng khi đọc DB và khi admin lưu) ───────────────────────── */

const safeLink = (v: unknown) => typeof v === 'string' && v.length <= 300 && (/^\/(?!\/)[^\s]*$/.test(v) || /^https:\/\/[^\s]+$/.test(v));
const safeImage = (v: unknown) => typeof v === 'string' && (v === '' || /^\/assets\/[\w./-]+\.(webp|png|jpe?g|avif)$/i.test(v));

/** Nội dung đọc từ DB: trường nào hỏng thì lấy theo mẫu, không làm vỡ trang */
export function normalizeWebinar(raw: unknown, base: WebinarContent = BLANK_WEBINAR): WebinarContent {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<WebinarContent>;
  const out = { ...base, ...r } as WebinarContent;
  if (!Array.isArray(out.topics)) out.topics = base.topics;
  out.topics = out.topics.filter(t => WEBINAR_TOPICS.some(x => x.id === t));
  if (!(out.kind in WEBINAR_KIND)) out.kind = 'webinar';
  for (const k of ['thumb'] as const) if (!safeImage(out[k])) out[k] = base[k];
  out.hero = { ...base.hero, ...(r.hero || {}) };
  if (!safeImage(out.hero.image)) out.hero.image = base.hero.image;
  if (!safeImage(out.hero.phone)) out.hero.phone = base.hero.phone;
  if (!safeLink(out.hero.secondary?.href)) out.hero.secondary = base.hero.secondary;
  out.schedule = { ...base.schedule, ...(r.schedule || {}) };
  const s = out.schedule;
  if (!Array.isArray(s.days) || s.days.some(d => !Number.isInteger(d) || d < 0 || d > 6) || !HM.test(s.start) || !HM.test(s.end) || minutesOf(s.end) <= minutesOf(s.start)) out.schedule = base.schedule;
  out.schedule.capacity = Math.max(1, Math.min(1000, Math.floor(Number(out.schedule.capacity) || base.schedule.capacity)));
  out.schedule.weeksAhead = Math.max(1, Math.min(12, Math.floor(Number(out.schedule.weeksAhead) || 4)));
  for (const k of ['pains', 'features', 'endCta', 'offers', 'seo'] as const) out[k] = { ...base[k], ...(r[k] || {}) } as never;
  for (const k of ['agenda', 'benefits', 'audience', 'speakers', 'faq', 'documents'] as const) if (!Array.isArray(out[k])) out[k] = base[k] as never;
  for (const k of ['logos', 'videos'] as const) out[k] = [...new Set((Array.isArray(out[k]) ? out[k] : []).filter((x): x is string => typeof x === 'string' && !!x.trim() && x.length <= 500))].slice(0, 40);
  // Video: link https:// hoặc file đã tải lên (/assets/uploads/…); trang chỉ hiện link nhận diện được (lib/media-library.ts → videoSource)
  out.customLogos = (Array.isArray(out.customLogos) ? out.customLogos : [])
    .filter(x => x && typeof x.name === 'string' && typeof x.logo === 'string' && !!x.logo && safeImage(x.logo))
    .map(x => ({ name: x.name.trim().slice(0, 80), logo: x.logo })).slice(0, 20);
  out.videos = out.videos.map(x => x.trim()).filter(x => /^https:\/\/\S+$/.test(x) || (/^\/assets\/uploads\/[\w./-]+$/.test(x) && !x.includes('..')));
  out.offers.items = (Array.isArray(out.offers.items) ? out.offers.items : []).filter(o => safeLink(o.href));
  out.documents = out.documents.filter(d => d && typeof d.title === 'string' && safeLink(d.href));
  if (out.recordingUrl && !/^https:\/\/[^\s]+$/.test(out.recordingUrl)) out.recordingUrl = '';
  return out;
}


/* ───────────────────────── Webinar mới (admin bấm "Tạo webinar") ───────────────────────── */

export const BLANK_WEBINAR: WebinarContent = {
  title: '', kind: 'webinar', topics: [], featured: false, recurring: false, summary: '', thumb: '', format: 'Trực tuyến qua Google Meet', durationMin: 45,
  hero: { kicker: 'DANAVA WEBINAR – MIỄN PHÍ', headline: '', sub: '', highlights: [], image: '', phone: '', primary: 'Đăng ký tham gia miễn phí', secondary: { label: '', href: '/' } },
  pains: { title: '', items: [], message: '' },
  features: { title: '', items: [] },
  agenda: [], benefits: [], audience: [], speakers: [], showClients: false, logos: [], customLogos: [], videos: [],
  schedule: { days: [6], start: '20:30', end: '21:15', capacity: 20, weeksAhead: 2 },
  faq: [], endCta: { title: '', text: '' }, offers: { enabled: false, title: '', items: [] }, recordingUrl: '', documents: [],
  seo: { title: '', description: '', image: '' }
};

export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
export const validSlug = (s: unknown): s is string => typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s) && s.length <= 120 && s !== 'cam-on';

/** Cắt chuỗi / mảng quá dài trong nội dung admin gửi lên (chống dữ liệu phình to) */
function clip(v: unknown, depth = 0): unknown {
  if (typeof v === 'string') return v.slice(0, 3000);
  if (Array.isArray(v)) return v.slice(0, 40).map(x => clip(x, depth + 1));
  if (v && typeof v === 'object' && depth < 6) return Object.fromEntries(Object.entries(v).slice(0, 60).map(([k, x]) => [k, clip(x, depth + 1)]));
  return v;
}

/** Kiểm tra nội dung webinar admin lưu: trả lỗi (chuỗi) hoặc nội dung sạch */
export function cleanWebinarInput(raw: unknown): WebinarContent | string {
  if (!raw || typeof raw !== 'object') return 'Nội dung webinar không hợp lệ.';
  const r = raw as Partial<WebinarContent>;
  if (typeof r.title !== 'string' || r.title.trim().length < 3) return 'Nhập tiêu đề webinar (ít nhất 3 ký tự).';
  const sch = r.schedule;
  if (sch) {
    if (!Array.isArray(sch.days) || sch.days.some(d => !Number.isInteger(d) || d < 0 || d > 6)) return 'Lịch định kỳ: chọn thứ trong tuần.';
    if (!HM.test(sch.start) || !HM.test(sch.end) || minutesOf(sch.end) <= minutesOf(sch.start)) return 'Lịch định kỳ: giờ kết thúc phải sau giờ bắt đầu (dạng 20:30).';
    if (!Number.isInteger(sch.capacity) || sch.capacity < 1 || sch.capacity > 1000) return 'Sức chứa mỗi buổi từ 1 đến 1000 người.';
  }
  if (r.recordingUrl && !/^https:\/\/[^\s]+$/.test(r.recordingUrl)) return 'Link video xem lại phải bắt đầu bằng https://';
  for (const [label, v] of [['Ảnh thẻ', r.thumb], ['Ảnh hero', r.hero?.image], ['Ảnh điện thoại', r.hero?.phone], ['Ảnh chia sẻ', r.seo?.image]] as const)
    if (v && !safeImage(v)) return `${label}: chọn ảnh trong thư viện (đường dẫn /assets/…).`;
  for (const x of [...(r.features?.items || []), ...(r.speakers || [])]) if (x.image && !safeImage(x.image)) return `Ảnh "${(x as { title?: string; name?: string }).title || (x as { name?: string }).name}": chọn ảnh trong thư viện.`;
  for (const x of r.customLogos || []) if (x?.logo && !safeImage(x.logo)) return `Logo "${x.name}": chọn ảnh trong thư viện hoặc tải lên.`;
  for (const x of [...(r.offers?.items || []), ...(r.documents || [])]) if (!safeLink(x.href)) return `Đường dẫn "${x.title}" phải bắt đầu bằng / hoặc https://`;
  if (r.hero?.secondary?.href && !safeLink(r.hero.secondary.href)) return 'Nút phụ: đường dẫn phải bắt đầu bằng / hoặc https://';
  const c = normalizeWebinar(clip(raw));
  c.title = c.title.trim().slice(0, 150);
  c.durationMin = Math.max(5, Math.min(600, Math.floor(Number(c.durationMin) || 45)));
  c.agenda = c.agenda.filter(a => a && typeof a.title === 'string' && a.title.trim()).map(a => ({ minutes: Math.max(1, Math.min(600, Math.floor(Number(a.minutes) || 5))), title: a.title.trim() }));
  for (const k of ['benefits', 'audience'] as const) c[k] = c[k].filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
  c.hero.highlights = c.hero.highlights.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
  c.pains.items = c.pains.items.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim());
  c.faq = c.faq.filter(f => f && typeof f.q === 'string' && f.q.trim() && typeof f.a === 'string');
  c.speakers = c.speakers.filter(x => x && typeof x.name === 'string' && x.name.trim()).map(x => ({ name: x.name.trim(), title: String(x.title || ''), image: x.image || '', bio: (Array.isArray(x.bio) ? x.bio : []).filter(b => typeof b === 'string' && b.trim()) }));
  c.features.items = c.features.items.filter(x => x && typeof x.title === 'string' && x.title.trim());
  if (JSON.stringify(c).length > 120_000) return 'Nội dung webinar quá dài.';
  return c;
}

/* ───────────────────────── Xuất CSV (Excel) + ngày lọc ───────────────────────── */

/** Ô CSV: chặn công thức Excel (=, +, -, @) và thoát dấu nháy */
export function csvCell(v: unknown) {
  let s = v === null || v === undefined ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
export const csv = (rows: unknown[][]) => '\uFEFF' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n';

/** Ngày dạng YYYY-MM-DD (giờ Việt Nam) → mốc ms; end = cuối ngày */
export function vnDay(v: string | null, end = false): number | undefined {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return undefined;
  const [y, m, d] = v.split('-').map(Number);
  return Date.UTC(y, m - 1, d + (end ? 1 : 0)) - 7 * 3600_000 - (end ? 1 : 0);
}

/* ───────────────────────── SEO: dữ liệu có cấu trúc schema.org/Event ───────────────────────── */

/** Mốc ms → ISO 8601 theo giờ Việt Nam (+07:00), vd. 2026-12-26T20:30:00+07:00 */
export const vnIso = (ms: number) => new Date(ms + VN_OFFSET_MS).toISOString().replace(/\.\d{3}Z$/, '+07:00');

/**
 * Một Event cho mỗi buổi sắp tới còn mở (trực tuyến, miễn phí). Chỉ dùng dữ liệu thật: giờ buổi, số suất còn lại → InStock / SoldOut.
 * `site` = địa chỉ gốc (https://danava.com.vn). Không có buổi → mảng rỗng (không khai báo sự kiện không tồn tại).
 */
export function webinarEventsLD(w: { slug: string; content: WebinarContent }, sessions: { startsAt: number; endsAt: number; left: number; open: boolean }[], site: string, org: { name: string; url: string }) {
  const c = w.content, url = `${site}/webinar/${w.slug}/`;
  const image = [c.seo.image, c.thumb, c.hero.image].filter(Boolean).map(x => `${site}${x}`);
  return sessions.filter(s => s.open).slice(0, 8).map(s => ({
    '@context': 'https://schema.org', '@type': 'Event',
    name: c.title, description: c.seo.description || c.summary || c.hero.sub,
    startDate: vnIso(s.startsAt), endDate: vnIso(s.endsAt),
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
    location: { '@type': 'VirtualLocation', url },
    ...(image.length ? { image } : {}),
    organizer: { '@type': 'Organization', name: org.name, url: org.url },
    ...(c.speakers.length ? { performer: c.speakers.map(p => ({ '@type': 'Person', name: p.name })) } : {}),
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'VND', url: `${url}#dang-ky`, availability: s.left > 0 ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut' },
    isAccessibleForFree: true, inLanguage: 'vi'
  }));
}
