/**
 * Dữ liệu hiển thị webinar cho trang công khai (máy chủ): cổng bật/tắt, buổi sắp tới kèm số suất thật, thẻ danh sách.
 * Không trả link Google Meet hay thông tin người đăng ký ra ngoài.
 */
import { canPreview } from './auth.ts';
import { ensureSessions, getWebinar, listSessions, listWebinars, webinarSettings } from './webinar-db.ts';
import { cardStatus, seatsLeft, sessionOpen, type CardStatus, type Webinar, type WebinarSession } from './webinar.ts';

export type PublicSession = { id: string; startsAt: number; endsAt: number; capacity: number; left: number; open: boolean };

/** Buổi CHƯA diễn ra, chưa huỷ, theo thứ tự thời gian (tối đa 8). */
export function publicSessions(xs: WebinarSession[], now = Date.now()): PublicSession[] {
  return xs.filter(x => x.status !== 'cancelled' && x.startsAt > now).sort((a, b) => a.startsAt - b.startsAt).slice(0, 8)
    .map(x => ({ id: x.id, startsAt: x.startsAt, endsAt: x.endsAt, capacity: x.capacity, left: seatsLeft(x), open: sessionOpen(x, now) }));
}

/** Phân hệ tắt → chỉ người đăng nhập admin (quyền xem nội dung) xem trước được. */
export async function webinarGate(): Promise<{ show: boolean; preview: boolean; enabled: boolean; home: boolean }> {
  const s = await webinarSettings();
  const admin = await canPreview();
  return { show: s.enabled || admin, preview: !s.enabled && admin, enabled: s.enabled, home: s.home };
}

export async function webinarPage(slug: string) {
  const gate = await webinarGate();
  if (!gate.show) return null;
  const w = await getWebinar(slug, { preview: await canPreview() });
  if (!w) return null;
  await ensureSessions(w);
  const all = await listSessions([w.id]);
  return { gate, webinar: w, sessions: publicSessions(all), status: cardStatus(w.content, all) };
}

export type WebinarCard = {
  slug: string; title: string; kind: string; topics: string[]; summary: string; thumb: string; format: string; durationMin: number;
  speakers: string[]; featured: boolean; recurring: boolean; status: CardStatus; next: PublicSession | null; nextCount: number;
  pastCount: number; recordingUrl: string; documents: { title: string; href: string }[];
};

export async function webinarCards(now = Date.now()): Promise<WebinarCard[]> {
  const list = await listWebinars();
  for (const w of list) await ensureSessions(w);
  const sessions = await listSessions(list.map(w => w.id));
  return list.map((w: Webinar) => {
    const mine = sessions.filter(x => x.webinarId === w.id);
    const upcoming = publicSessions(mine, now);
    const c = w.content;
    return {
      slug: w.slug, title: c.title, kind: c.kind, topics: c.topics, summary: c.summary, thumb: c.thumb, format: c.format, durationMin: c.durationMin,
      speakers: c.speakers.map(s => s.name), featured: c.featured, recurring: c.recurring, status: cardStatus(c, mine, now),
      next: upcoming.find(x => x.open && x.left > 0) || upcoming[0] || null, nextCount: upcoming.length,
      pastCount: mine.filter(x => x.status !== 'cancelled' && x.endsAt <= now).length, recordingUrl: c.recordingUrl, documents: c.documents
    };
  });
}

/** Khối "Webinar sắp diễn ra" trên trang chủ (place 'blog': cuối bài Blogs, không phụ thuộc công tắc trang chủ): webinar nổi bật (rồi tới webinar bất kỳ) có buổi gần nhất còn mở. */
export async function homeWebinar(now = Date.now(), opts: { place?: 'home' | 'blog' } = {}) {
  const s = await webinarSettings();
  if (!s.enabled || ((opts.place || 'home') === 'home' && !s.home)) return null;
  const list = await listWebinars();
  for (const w of list) await ensureSessions(w);
  const sessions = await listSessions(list.map(w => w.id));
  const ranked = [...list].sort((a, b) => Number(b.content.featured) - Number(a.content.featured));
  for (const w of ranked) {
    const next = publicSessions(sessions.filter(x => x.webinarId === w.id), now).find(x => x.open && x.left > 0);
    if (next) return { webinar: w, next };
  }
  return null;
}

/** Webinar chính đặt ngay trên /webinar/ (form #dang-ky): nổi bật còn mở → còn mở bất kỳ → nổi bật → đầu danh sách. Trang /webinar/<slug>/ của nó chuyển về /webinar/#dang-ky. */
export function pickMainWebinar(cards: WebinarCard[]): WebinarCard | null {
  return cards.find(c => c.featured && c.status === 'open') || cards.find(c => c.status === 'open') || cards.find(c => c.featured) || cards[0] || null;
}
