/**
 * Email tự động của DANAVA WEBINAR — phần thuần (không đụng database / SMTP), dùng cho lib/webinar-mail-run.ts và test.
 * Năm loại thư, mỗi người mỗi loại tối đa MỘT lần (bảng webinar_messages, UNIQUE(registration_id, kind, channel)):
 *   confirm    — ngay sau khi đăng ký (kể cả danh sách chờ)
 *   remind-1d  — khoảng 24 giờ trước buổi (chỉ người đăng ký trước đó hơn 1 ngày)
 *   remind-1h  — khoảng 1 giờ trước buổi (chỉ người đăng ký trước đó hơn 3 giờ, tránh 2 thư liền nhau)
 *   thanks     — sau buổi, người được điểm danh "Đã tham dự"
 *   missed     — sau buổi, người "Không tham dự", chỉ khi đã có video xem lại hoặc tài liệu
 * Buổi đã huỷ, người đã huỷ, người không để lại email → không gửi gì.
 */
import { vnDate, vnRange, googleCalendarUrl, type RegStatus, type SessionStatus } from './webinar.ts';

export const MAIL_KIND = {
  confirm: 'Email xác nhận đăng ký',
  'remind-1d': 'Email nhắc trước 1 ngày',
  'remind-1h': 'Email nhắc trước 1 giờ',
  thanks: 'Email cảm ơn sau buổi',
  missed: 'Email gửi người vắng mặt'
} as const;
export type MailKind = keyof typeof MAIL_KIND;

const H = 3600_000, D = 24 * H;
const GOING: RegStatus[] = ['registered', 'confirmed'];

export type MailTarget = { email: string; status: RegStatus; createdAt: number; startsAt: number; endsAt: number; sessionStatus: SessionStatus; hasReplay: boolean };

/** Loại thư đang tới lúc gửi cho một người (chưa trừ thư đã gửi). */
export function dueMails(x: MailTarget, now = Date.now()): MailKind[] {
  if (!x.email || x.sessionStatus === 'cancelled' || x.status === 'cancelled') return [];
  const out: MailKind[] = [];
  if ((GOING.includes(x.status) || x.status === 'waitlist') && now < x.startsAt && now - x.createdAt < 3 * D) out.push('confirm');
  if (GOING.includes(x.status)) {
    if (now >= x.startsAt - D && now < x.startsAt - 2 * H && x.createdAt <= x.startsAt - D) out.push('remind-1d');
    if (now >= x.startsAt - 75 * 60_000 && now < x.startsAt + 10 * 60_000 && x.createdAt <= x.startsAt - 3 * H) out.push('remind-1h');
  }
  const after = now >= x.endsAt + 30 * 60_000 && now < x.endsAt + 7 * D;
  if (after && x.status === 'attended') out.push('thanks');
  if (after && x.status === 'no_show' && x.hasReplay) out.push('missed');
  return out;
}

export type MailContext = {
  name: string; code: string; title: string; format: string; startsAt: number; endsAt: number;
  pageUrl: string; meetUrl: string; recordingUrl: string; documents: { title: string; href: string }[];
  waitlist: boolean; brand: { name: string; phone: string; email: string };
};
export type WebinarMail = { subject: string; text: string; html: string };

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));
const abs = (href: string, base: string) => (href.startsWith('/') ? new URL(href, base).href : href);

/** Soạn thư. Chữ thuần + HTML đơn giản (đọc tốt trên Gmail điện thoại). */
export function composeWebinarMail(kind: MailKind, c: MailContext): WebinarMail {
  const when = `${vnDate(c.startsAt)}, ${vnRange(c.startsAt, c.endsAt)} (giờ Việt Nam)`;
  const first = c.name.trim().split(/\s+/).pop() || c.name;
  const cal = googleCalendarUrl({ title: c.title, startsAt: c.startsAt, endsAt: c.endsAt, details: `${c.format}\n${c.meetUrl || c.pageUrl}` });
  const meet = c.meetUrl ? `Link tham gia: ${c.meetUrl}` : 'Link Google Meet sẽ được gửi trong email nhắc trước giờ bắt đầu.';
  const docs = [...(c.recordingUrl ? [{ title: 'Video xem lại', href: c.recordingUrl }] : []), ...c.documents].map(d => ({ title: d.title, href: abs(d.href, c.pageUrl) }));
  let subject: string, lines: string[];
  const links: { label: string; href: string }[] = [];
  switch (kind) {
    case 'confirm':
      subject = c.waitlist ? `[DANAVA] Bạn đang ở danh sách chờ: ${c.title}` : `[DANAVA] Xác nhận đăng ký: ${c.title}`;
      lines = c.waitlist
        ? [`Chào ${first},`, `Buổi ${when} hiện đã đủ suất. DANAVA đã ghi bạn vào danh sách chờ (mã ${c.code}) và sẽ liên hệ ngay khi có suất trống hoặc mời bạn sang buổi gần nhất.`]
        : [`Chào ${first},`, `Cảm ơn bạn đã đăng ký "${c.title}". Thông tin buổi của bạn:`, `• Thời gian: ${when}`, `• Hình thức: ${c.format}`, `• Mã đăng ký: ${c.code}`, meet];
      if (!c.waitlist) links.push({ label: 'Thêm vào Google Calendar', href: cal });
      break;
    case 'remind-1d':
      subject = `[DANAVA] Ngày mai: ${c.title}`;
      lines = [`Chào ${first},`, `DANAVA nhắc bạn buổi "${c.title}" diễn ra vào ${when}.`, meet, 'Nếu không thể tham gia, bạn chỉ cần trả lời email này để DANAVA nhường suất cho người khác.'];
      links.push({ label: 'Thêm vào Google Calendar', href: cal });
      break;
    case 'remind-1h':
      subject = `[DANAVA] 1 giờ nữa bắt đầu: ${c.title}`;
      lines = [`Chào ${first},`, `Buổi "${c.title}" sẽ bắt đầu lúc ${vnRange(c.startsAt, c.endsAt).split('–')[0]} hôm nay.`, meet, 'Bạn nên vào sớm 5 phút để kiểm tra micro và kết nối.'];
      if (c.meetUrl) links.push({ label: 'Vào phòng Google Meet', href: c.meetUrl });
      break;
    case 'thanks':
      subject = `[DANAVA] Cảm ơn bạn đã tham gia: ${c.title}`;
      lines = [`Chào ${first},`, `Cảm ơn bạn đã dành thời gian tham gia "${c.title}".`, docs.length ? 'Tài liệu và video của buổi:' : 'Nếu cần tư vấn thêm cho doanh nghiệp của bạn, chỉ cần trả lời email này.'];
      links.push(...docs.map(d => ({ label: d.title, href: d.href })));
      break;
    case 'missed':
      subject = `[DANAVA] Video xem lại: ${c.title}`;
      lines = [`Chào ${first},`, `Rất tiếc bạn chưa tham gia được buổi "${c.title}". DANAVA gửi bạn tài liệu và video để xem lại khi thuận tiện:`];
      links.push(...docs.map(d => ({ label: d.title, href: d.href })));
      break;
  }
  links.push({ label: 'Xem trang webinar', href: c.pageUrl });
  const sign = [`${c.brand.name}`, [c.brand.phone && `Hotline: ${c.brand.phone}`, c.brand.email && `Email: ${c.brand.email}`].filter(Boolean).join(' · ')].filter(Boolean);
  const text = [...lines, '', ...links.map(l => `${l.label}: ${l.href}`), '', ...sign].join('\n');
  const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;color:#111a33;max-width:560px">
${lines.map(l => `<p style="margin:0 0 10px">${esc(l).replace(/(https:\/\/[^\s<]+)/g, '<a href="$1">$1</a>')}</p>`).join('\n')}
<p style="margin:16px 0">${links.map((l, i) => `<a href="${esc(l.href)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:bold;${i === 0 ? 'background:#f26b1d;color:#fff' : 'background:#eef1f7;color:#13244f'}">${esc(l.label)}</a>`).join('')}</p>
<p style="margin:20px 0 0;color:#6b7690;font-size:13px">${sign.map(esc).join('<br>')}</p>
</div>`;
  return { subject, text, html };
}
