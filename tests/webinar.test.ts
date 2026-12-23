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
  assert.deepEqual(c.schedule, W.BLANK_WEBINAR.schedule);
  assert.equal(c.hero.image, W.BLANK_WEBINAR.hero.image);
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

test('mặc định phân hệ bật, email tắt; tắt thì giữ tắt; webinar DANAVA Studio được tạo một lần', async () => {
  assert.deepEqual(await D.webinarSettings(), { enabled: true, home: true, mail: false });
  await D.setWebinarSetting('enabled', '0');
  assert.equal((await D.webinarSettings()).enabled, false);
  await D.setWebinarSetting('enabled', '1');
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

test('admin: kiểm tra nội dung, slug, hẹn giờ xuất bản', async () => {
  assert.equal(typeof W.cleanWebinarInput({ title: 'ab' }), 'string');
  assert.equal(typeof W.cleanWebinarInput({ ...W.STUDIO_WEBINAR, thumb: 'https://x.com/a.png' }), 'string', 'ảnh ngoài thư viện bị chặn');
  assert.equal(typeof W.cleanWebinarInput({ ...W.STUDIO_WEBINAR, schedule: { days: [6], start: '21:00', end: '20:00', capacity: 20, weeksAhead: 2 } }), 'string');
  const ok = W.cleanWebinarInput({ ...W.STUDIO_WEBINAR, benefits: ['  A ', '', 'B'], agenda: [{ minutes: 0, title: 'X' }, { minutes: 5, title: ' ' }] });
  assert.ok(typeof ok !== 'string');
  assert.deepEqual(ok.benefits, ['A', 'B']);
  assert.deepEqual(ok.agenda, [{ minutes: 5, title: 'X' }]);
  assert.equal(W.slugify('Workshop Chuyển đổi số 2027!'), 'workshop-chuyen-doi-so-2027');
  assert.equal(W.validSlug('cam-on'), false, 'không trùng trang cảm ơn');
  const w = await D.createWebinar({ ...W.BLANK_WEBINAR, title: 'Workshop thử' }, 'workshop-thu', 'test');
  assert.ok(w !== 'slug');
  assert.equal(await D.createWebinar(W.BLANK_WEBINAR, 'workshop-thu', 'test'), 'slug');
  assert.equal(await D.getWebinar('workshop-thu'), null, 'nháp không hiện cho khách');
  const later = Date.now() + 3600_000;
  const saved = await D.updateWebinar(w.id, { content: w.content, slug: 'workshop-thu', status: 'scheduled', publishAt: later }, 'test', w.updatedAt);
  assert.ok(saved && typeof saved !== 'string' && !saved.live);
  assert.equal(await D.updateWebinar(w.id, { content: w.content, slug: 'workshop-thu', status: 'draft', publishAt: 0 }, 'test', w.updatedAt), 'conflict', 'bản cũ không ghi đè');
  assert.ok(W.isLive('scheduled', later, later + 1));
  const copy = await D.duplicateWebinar(w.id, 'test');
  assert.equal(copy!.slug, 'workshop-thu-ban-sao');
  assert.equal(copy!.status, 'draft');
  assert.equal(await D.deleteWebinar(copy!.id), true);
});

test('admin: dời giờ buổi định kỳ không sinh lại buổi cũ; đổi trạng thái kiểm tra suất', async () => {
  const w = (await D.getWebinar('danava-studio'))!;
  const before = await D.listSessionsAdmin({ webinarId: w.id, from: NOW });
  const last = before[before.length - 1];
  const moved = { startsAt: last.startsAt + 3600_000, endsAt: last.endsAt + 3600_000, capacity: 1, meetUrl: 'https://meet.google.com/abc-defg-hij', note: '', status: 'open' as const };
  assert.equal(await D.updateSession(last.id, moved), 'ok');
  await D.ensureSessions(w, NOW, true);
  const after = await D.listSessionsAdmin({ webinarId: w.id, from: NOW });
  assert.equal(after.length, before.length, 'không tạo lại buổi ở giờ gốc');
  assert.equal(after.find(x => x.id === last.id)!.slotAt, last.startsAt);
  // Buổi 1 suất: người thứ 2 vào chờ; chuyển người chờ lên "Đã xác nhận" bị chặn vì đủ suất
  const reg = (i: number, waitlist = false) => D.registerWebinar({ name: `Người ${i}`, phone: `09110000${i}0`, email: '', sessionId: last.id, extra: { company: '', model: '', province: '', branches: '', members: '', software: '', need: '' }, utm: { utm_source: 'zalo', utm_campaign: 'thang1' }, waitlist }, NOW);
  const a = await reg(1); const b = await reg(2, true);
  assert.ok(a.ok && b.ok && b.waitlist);
  assert.equal(await D.updateRegistration(b.ok ? b.id : '', { status: 'confirmed' }, 'test'), 'full');
  assert.equal(await D.updateRegistration(a.ok ? a.id : '', { status: 'cancelled', owner: 'Lan' }, 'test'), 'ok');
  assert.equal(await D.updateRegistration(b.ok ? b.id : '', { status: 'confirmed', log: 'Đã gọi xác nhận' }, 'test'), 'ok');
  const acts = await D.registrationActivities(b.ok ? b.id : '');
  assert.ok(acts.some(x => x.text === 'Đã gọi xác nhận') && acts.some(x => x.kind === 'status'));
  const list = await D.listRegistrations({ owner: 'Lan' });
  assert.equal(list.total, 1);
  assert.equal((await D.listRegistrations({ q: '0911000010' })).total, 1, 'tìm theo số điện thoại');
  assert.equal((await D.listRegistrations({ campaign: 'thang1' })).total, 2);
  const st = await D.webinarStats({});
  assert.ok(st.total >= 22 && st.byStatus.confirmed >= 1 && st.webinars >= 2);
  assert.ok(st.bySource.some(x => x.source.startsWith('zalo')));
});

test('CSV xuất Excel chặn công thức', async () => {
  const out = W.csv([['=HYPERLINK("x")', 'a,b', '+84 9']]);
  assert.ok(out.startsWith('\uFEFF'));
  assert.match(out, /"'=HYPERLINK\(""x""\)","a,b",'\+84 9/);
});

test('email tự động: đúng thời điểm, mỗi loại một lần', async () => {
  const M = await import('../lib/webinar-mail.ts');
  const H = 3600_000, start = NOW + 3 * 24 * H, end = start + 45 * 60_000;
  const base = { email: 'a@b.vn', status: 'registered' as const, createdAt: NOW, startsAt: start, endsAt: end, sessionStatus: 'open' as const, hasReplay: false };
  assert.deepEqual(M.dueMails(base, NOW), ['confirm']);
  assert.deepEqual(M.dueMails({ ...base, email: '' }, NOW), [], 'không email → không gửi');
  assert.deepEqual(M.dueMails({ ...base, sessionStatus: 'cancelled' }, NOW), [], 'buổi huỷ → không gửi');
  const early = { ...base, createdAt: NOW - 5 * 24 * H };
  assert.deepEqual(M.dueMails(early, start - 20 * H), ['remind-1d']);
  assert.deepEqual(M.dueMails(early, start - 60 * 60_000), ['remind-1h']);
  assert.deepEqual(M.dueMails(base, start - 20 * H), ['confirm', 'remind-1d'], 'thư xác nhận chưa gửi được vẫn còn hạn 3 ngày');
  assert.deepEqual(M.dueMails({ ...base, createdAt: start - 30 * 60_000 }, start - 20 * 60_000), ['confirm'], 'đăng ký sát giờ: chỉ thư xác nhận');
  assert.deepEqual(M.dueMails({ ...early, status: 'waitlist' }, start - 60 * 60_000), [], 'danh sách chờ không nhận nhắc lịch');
  assert.deepEqual(M.dueMails({ ...base, status: 'attended' }, end + H), ['thanks']);
  assert.deepEqual(M.dueMails({ ...base, status: 'no_show' }, end + H), [], 'vắng mặt + chưa có video → không gửi');
  assert.deepEqual(M.dueMails({ ...base, status: 'no_show', hasReplay: true }, end + H), ['missed']);
  const mail = M.composeWebinarMail('remind-1h', { name: 'Nguyễn <b>An</b>', code: 'WB-ABCDEF', title: 'Webinar & "Studio"', format: 'Google Meet', startsAt: start, endsAt: end, pageUrl: 'https://danava.com.vn/webinar/x/', meetUrl: 'https://meet.google.com/abc-defg-hij', recordingUrl: '', documents: [], waitlist: false, brand: { name: 'DANAVA', phone: '0909', email: 'x@danava.com.vn' } });
  assert.ok(!mail.html.includes('<b>An</b>'), 'tên khách được thoát HTML');
  assert.ok(mail.text.includes('https://meet.google.com/abc-defg-hij') && mail.subject.includes('1 giờ'));
});

test('email tự động: tắt thì không gửi; gửi lỗi không gửi lại ngay, thử lại sau 10 phút; điểm danh ghi vào CRM', async () => {
  Object.assign(process.env, { DANAVA_SMTP_HOST: '127.0.0.1', DANAVA_SMTP_PORT: '1', DANAVA_SMTP_USER: 'test@danava.local', DANAVA_SMTP_PASS: 'x' });
  const R = await import('../lib/webinar-mail-run.ts');
  const w = (await D.getWebinar('danava-studio'))!;
  const s = (await D.listSessions([w.id], NOW))[1];
  const r = await D.registerWebinar({ name: 'Khách Email', phone: '0988000111', email: 'khach@vidu.vn', sessionId: s.id, extra: { company: '', model: '', province: '', branches: '', members: '', software: '', need: '' }, utm: {}, waitlist: false }, NOW);
  assert.ok(r.ok);
  const off = await R.runWebinarMail({ now: NOW });
  assert.equal(off.sent + off.failed, 0);
  await D.setWebinarSetting('mail', '1');
  const one = await R.runWebinarMail({ regId: r.id, now: NOW });
  assert.equal(one.failed, 1, 'máy chủ email không kết nối được → báo lỗi, không giả lập thành công');
  assert.equal((await R.runWebinarMail({ regId: r.id, now: NOW + 60_000 })).failed, 0, 'không gửi lại ngay');
  assert.equal((await R.runWebinarMail({ regId: r.id, now: NOW + 11 * 60_000 })).failed, 1, 'thử lại sau 10 phút');
  const sql = await db();
  const m = await sql.get<{ status: string; attempts: number }>("SELECT status, attempts FROM webinar_messages WHERE registration_id=? AND kind='confirm'", [r.id]);
  assert.deepEqual({ ...m, attempts: Number(m!.attempts) }, { status: 'failed', attempts: 2 });
  assert.ok((await D.registrationActivities(r.id)).some(a => a.kind === 'mail' && a.text.includes('KHÔNG gửi được')));
  // Điểm danh → nhật ký chăm sóc CRM
  assert.equal(await D.updateRegistration(r.id, { status: 'attended' }, 'Lan'), 'ok');
  const crmId = (await sql.get<{ crm_id: string }>('SELECT crm_id FROM webinar_registrations WHERE id=?', [r.id]))!.crm_id;
  const { getCustomer } = await import('../lib/crm-db.ts');
  assert.ok((await getCustomer(crmId))!.notes.some(n => n.text.includes('Đã tham dự') && n.by === 'Lan'));
  await D.setWebinarSetting('mail', '0');
});

test('SEO: Event schema chỉ cho buổi đang mở, giờ Việt Nam, miễn phí, hết suất → SoldOut', () => {
  const start = Date.UTC(2026, 11, 26, 13, 30), end = start + 45 * 60_000;
  assert.equal(W.vnIso(start), '2026-12-26T20:30:00+07:00');
  const ld = W.webinarEventsLD({ slug: 'danava-studio', content: W.STUDIO_WEBINAR }, [
    { startsAt: start, endsAt: end, left: 0, open: true }, { startsAt: start + 86_400_000, endsAt: end + 86_400_000, left: 5, open: true }, { startsAt: start + 2 * 86_400_000, endsAt: end, left: 5, open: false }
  ], 'https://danava.com.vn', { name: 'DANAVA Solutions', url: 'https://danava.com.vn' });
  assert.equal(ld.length, 2, 'buổi đóng đăng ký không khai báo');
  assert.equal(ld[0].offers.availability, 'https://schema.org/SoldOut');
  assert.equal(ld[1].offers.availability, 'https://schema.org/InStock');
  assert.equal(ld[0].offers.price, 0);
  assert.equal(ld[0].location.url, 'https://danava.com.vn/webinar/danava-studio/');
  assert.equal(ld[0].eventAttendanceMode, 'https://schema.org/OnlineEventAttendanceMode');
});
