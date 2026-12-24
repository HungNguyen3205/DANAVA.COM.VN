/*
 * Tri thức webinar cho ANNA, đọc thẳng từ Quản trị → Webinar & Workshop (webinar đang xuất bản, buổi sắp tới, số suất thật).
 * Không cần nhập bài vào kho tri thức: sửa webinar là ANNA biết ngay, lịch và số suất luôn khớp với trang /webinar/.
 *  - core: mỗi webinar một dòng (không có giờ hay số suất, để phần system ít đổi và giữ bộ nhớ đệm prompt);
 *  - chunks: chi tiết từng webinar (lịch buổi, suất còn, nội dung, diễn giả, hỏi–đáp…), chỉ gửi khi liên quan tới câu hỏi.
 * Không đưa người đăng ký, link Google Meet hay ghi chú nội bộ vào đây. Phân hệ Webinar đang TẮT → ANNA không biết gì về webinar.
 */
import type { SiteChunk } from './anna-knowledge.ts';
import { ensureSessions, listSessions, listWebinars, webinarSettings } from './webinar-db.ts';
import { WEBINAR_KIND, cardStatus, seatsLeft, sessionOpen, topicLabel, vnDate, vnRange, type Webinar, type WebinarSession } from './webinar.ts';

export type WebinarKnowledge = { core: string; chunks: SiteChunk[] };
export const NO_WEBINAR: WebinarKnowledge = { core: '', chunks: [] };

const list = (items: string[] | undefined) => (items || []).map(s => s.trim()).filter(Boolean).join('; ');
const line = (label: string, value: string | undefined) => (value ? `${label}: ${value}\n` : '');

/** Trang đăng ký: webinar chính nằm ở /webinar/, các webinar khác ở /webinar/<slug>/ */
const pageOf = (w: Webinar, main: string | undefined) => (w.slug === main ? '/webinar/' : `/webinar/${w.slug}/`);

/** Buổi chưa diễn ra, chưa huỷ (giống lib/webinar-view.ts → publicSessions; không import file đó vì nó kéo theo phần đăng nhập). */
function upcomingOf(xs: WebinarSession[], now: number) {
  return xs.filter(x => x.status !== 'cancelled' && x.startsAt > now).sort((a, b) => a.startsAt - b.startsAt).slice(0, 8)
    .map(x => ({ startsAt: x.startsAt, endsAt: x.endsAt, capacity: x.capacity, left: seatsLeft(x), open: sessionOpen(x, now) }));
}

/** Webinar chính (trang /webinar/): cùng thứ tự ưu tiên với lib/webinar-view.ts → pickMainWebinar. */
function mainSlug(webinars: Webinar[], sessions: WebinarSession[], now: number) {
  const st = webinars.map(w => ({ w, s: cardStatus(w.content, sessions.filter(x => x.webinarId === w.id), now) }));
  return (st.find(x => x.w.content.featured && x.s === 'open') || st.find(x => x.s === 'open') || st.find(x => x.w.content.featured) || st[0])?.w.slug;
}

export async function webinarKnowledge(now = Date.now()): Promise<WebinarKnowledge> {
  if (!(await webinarSettings()).enabled) return NO_WEBINAR;
  const webinars = await listWebinars();
  if (!webinars.length) return NO_WEBINAR;
  for (const w of webinars) await ensureSessions(w, now);
  const sessions = await listSessions(webinars.map(w => w.id));
  const main = mainSlug(webinars, sessions, now);

  const index: string[] = [];
  const chunks: SiteChunk[] = [];
  for (const w of webinars) {
    const c = w.content;
    const page = pageOf(w, main);
    const kind = WEBINAR_KIND[c.kind] || 'Webinar';
    const upcoming = upcomingOf(sessions.filter(s => s.webinarId === w.id), now);
    const slots = upcoming.map(s => `${vnDate(s.startsAt)}, ${vnRange(s.startsAt, s.endsAt)} (giờ Việt Nam): ${!s.open ? 'đã đóng đăng ký' : s.left > 0 ? `còn ${s.left}/${s.capacity} suất` : 'đã đủ suất, nhận đăng ký danh sách chờ'}`);
    const offers = c.offers.enabled ? c.offers.items.filter(o => o.enabled && o.title.trim()).map(o => [o.title, o.price, o.note].filter(Boolean).join(' — ')) : [];

    index.push(`- ${kind} "${c.title}" (${page}): ${c.summary}`);
    chunks.push({
      title: `${kind} ${c.title}`,
      text: `### ${kind}: ${c.title}
Trang xem chi tiết và đăng ký: ${page}
${line('Mô tả', c.summary)}${line('Chủ đề', list(c.topics.map(topicLabel)))}${line('Hình thức', c.format)}${line('Thời lượng mỗi buổi', c.durationMin ? `${c.durationMin} phút` : '')}${line('Phù hợp với', list(c.audience))}${line('Quyền lợi khi tham gia', list(c.benefits))}${line('Nội dung chương trình', list(c.agenda.map(a => `${a.title} (${a.minutes} phút)`)))}${line('Diễn giả', list(c.speakers.map(s => (s.title ? `${s.name}, ${s.title}` : s.name))))}Lịch các buổi sắp tới: ${slots.length ? `\n${slots.map(s => `- ${s}`).join('\n')}` : 'chưa có buổi mới, lịch sẽ được cập nhật trên trang'}
Cách đăng ký: tại trang ${page}, chọn một buổi rồi điền họ tên, số điện thoại / Zalo và email. Sau khi đăng ký, DANAVA xác nhận và gửi hướng dẫn tham gia cho người đăng ký; link tham gia không đăng công khai trên website. Không cần tạo tài khoản.
${line(c.offers.title || 'Ưu đãi cho người tham gia', list(offers))}${line('Video ghi lại buổi trước', c.recordingUrl)}${line('Tài liệu', list(c.documents.map(d => d.title)))}${c.faq.map(f => `Hỏi: ${f.q}\nĐáp: ${f.a}\n`).join('')}`
    });
  }
  return {
    core: `## Webinar & Workshop của DANAVA\n${index.join('\n')}\nLịch buổi, số suất còn lại, nội dung, diễn giả, chi phí và cách đăng ký được gửi kèm câu hỏi khi liên quan. Danh sách tất cả webinar: /webinar/.\n`,
    chunks
  };
}
