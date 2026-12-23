import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-webinar-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb, db } = await import('../lib/database.ts');
const W = await import('../lib/webinar.ts');
const D = await import('../lib/webinar-db.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

// Thứ Tư 23/12/2026 10:00 giờ Việt Nam
const NOW = Date.UTC(2026, 11, 23, 3, 0);

test('lịch định kỳ: Thứ Bảy + Chủ nhật 20:30–21:15 giờ Việt Nam, bỏ buổi đã qua', () => {
  const xs = W.recurringStarts({ days: [6, 0], start: '20:30', end: '21:15', capacity: 20, weeksAhead: 2 }, NOW);
  assert.equal(xs.length, 4);
  assert.equal(W.vnDate(xs[0].startsAt), 'Thứ Bảy, 26/12/2026');
  assert.equal(W.vnRange(xs[0].startsAt, xs[0].endsAt), '20:30–21:15');
  assert.equal(new Date(xs[0].startsAt).toISOString(), '2026-12-26T13:30:00.000Z');
  assert.equal(W.vnDate(xs[1].startsAt), 'Chủ nhật, 27/12/2026');
  // Đúng 20:31 Thứ Bảy: buổi hôm đó không còn trong danh sách
  const late = W.recurringStarts({ days: [6], start: '20:30', end: '21:15', capacity: 20, weeksAhead: 1 }, Date.UTC(2026, 11, 26, 13, 31));
  assert.ok(late.every(x => x.startsAt > Date.UTC(2026, 11, 26, 13, 31)));
});

test('chuẩn hoá số điện thoại và kiểm tra form', () => {
  assert.equal(W.normalizePhone('+84 935 917 677'), '0935917677');
  assert.equal(W.normalizePhone('84935917677'), '0935917677');
  assert.equal(W.normalizePhone('0935.917.677'), '0935917677');
  assert.equal(W.normalizePhone('12345'), '');
  assert.equal(typeof W.cleanRegistration({ name: 'An', phone: '0935917677', sessionId: 'ws_abcdef12' }), 'string', 'thiếu đồng ý chính sách');
  const ok = W.cleanRegistration({ name: ' Nguyễn  An ', phone: '0935 917 677', sessionId: 'ws_abcdef12', consent: true, extra: { model: 'CLB Yoga', branches: 'bịa' }, utm: { utm_source: 'facebook', evil: 'x' } });
  assert.ok(typeof ok !== 'string');
  assert.equal(ok.name, 'Nguyễn An');
  assert.equal(ok.extra.model, 'CLB Yoga');
  assert.equal(ok.extra.branches, '', 'giá trị ngoài danh sách bị bỏ');
  assert.deepEqual(ok.utm, { utm_source: 'facebook' });
});

test('nội dung hỏng trong DB không làm vỡ trang', () => {
  const c = W.normalizeWebinar({ schedule: { days: [9], start: '25:00' }, hero: { image: 'javascript:alert(1)' }, recordingUrl: 'http://x', topics: ['bia', 'ung-dung-ai'] });
  assert.deepEqual(c.schedule, W.STUDIO_WEBINAR.schedule);
  assert.equal(c.hero.image, W.STUDIO_WEBINAR.hero.image);
  assert.equal(c.recordingUrl, '');
  assert.deepEqual(c.topics, ['ung-dung-ai']);
});

test('ICS và link Google Calendar', () => {
  const e = { uid: 'WB-ABC', title: 'Webinar, DANAVA', startsAt: Date.UTC(2026, 11, 26, 13, 30), endsAt: Date.UTC(2026, 11, 26, 14, 15), details: 'Dòng 1\nDòng 2', url: 'https://danava.com.vn/webinar/' };
  const ics = W.icsFile(e, NOW);
  assert.match(ics, /DTSTART:20261226T133000Z/);
  assert.match(ics, /SUMMARY:Webinar\\, DANAVA/);
  assert.match(W.googleCalendarUrl(e), /dates=20261226T133000Z%2F20261226T141500Z/);
});

test('mặc định phân hệ tắt; webinar DANAVA Studio được tạo một lần', async () => {
  assert.deepEqual(await D.webinarSettings(), { enabled: false, home: true });
  const list = await D.listWebinars();
  assert.equal(list.length, 1);
  assert.equal(list[0].slug, 'danava-studio');
  assert.equal((await D.listWebinars()).length, 1, 'không tạo trùng');
  assert.equal(await D.getWebinar('../etc'), null);
});

test('đăng ký: chống trùng, đủ suất → danh sách chờ, không vượt sức chứa khi gửi đồng thời', async () => {
  const w = (await D.getWebinar('danava-studio'))!;
  await D.ensureSessions(w, NOW, true);
  await D.ensureSessions(w, NOW, true);
  const sessions = await D.listSessions([w.id], NOW);
  assert.equal(sessions.length, 4, '2 tuần × 2 buổi, chạy hai lần không trùng');
  const s = sessions[0];
  assert.equal(s.capacity, 20);
  const input = (i: number, extra: Partial<{ waitlist: boolean }> = {}) => ({
    name: `Khách ${i}`, phone: `09000000${String(i).padStart(2, '0')}`, email: '', sessionId: s.id,
    extra: { company: '', model: '', province: '', branches: '', members: '', software: '', need: '' }, utm: {}, waitlist: false, ...extra
  });
  const first = await D.registerWebinar(input(0), NOW);
  assert.ok(first.ok && /^WB-[A-Z2-9]{6}$/.test(first.code));
  assert.deepEqual(await D.registerWebinar(input(0), NOW), { ok: false, reason: 'dup' });
  // 30 người cùng gửi một lúc: chỉ 19 suất còn lại được nhận
  const rs = await Promise.all(Array.from({ length: 30 }, (_, i) => D.registerWebinar(input(i + 1), NOW)));
  assert.equal(rs.filter(r => r.ok).length, 19);
  assert.equal(rs.filter(r => !r.ok && r.reason === 'full').length, 11);
  const after = (await D.listSessions([w.id], NOW)).find(x => x.id === s.id)!;
  assert.equal(after.taken, 20);
  const wait = await D.registerWebinar(input(40, { waitlist: true }), NOW);
  assert.ok(wait.ok && wait.waitlist);
  assert.equal((await D.listSessions([w.id], NOW)).find(x => x.id === s.id)!.taken, 20, 'danh sách chờ không chiếm suất');
  // Buổi đã bắt đầu → đóng
  assert.deepEqual(await D.registerWebinar(input(50), s.startsAt + 1), { ok: false, reason: 'closed' });
  // Lead + CRM được ghi
  const sql = await db();
  const lead = await sql.get<{ n: number }>("SELECT COUNT(*) AS n FROM leads WHERE source LIKE 'Webinar:%'");
  assert.ok(Number(lead!.n) >= 20);
  const reg = await sql.get<{ lead_id: string; crm_id: string }>('SELECT lead_id, crm_id FROM webinar_registrations WHERE id=?', [first.ok ? first.id : '']);
  assert.ok(reg!.lead_id && reg!.crm_id);
});
