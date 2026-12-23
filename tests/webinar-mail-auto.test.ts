// Email tự động bổ sung: nhắc 10 phút, hỏi thăm 7 ngày, bật/tắt từng loại. Không gửi email thật (SMTP trỏ vào cổng đóng).
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-wmail-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb } = await import('../lib/database.ts');
const M = await import('../lib/webinar-mail.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const NOW = Date.UTC(2026, 11, 23, 3, 0);
const MIN = 60_000, H = 3600_000, D = 24 * H;
const start = NOW + 3 * D, end = start + 45 * MIN;
const base = { email: 'a@b.vn', status: 'registered' as const, createdAt: NOW, startsAt: start, endsAt: end, sessionStatus: 'open' as const, hasReplay: false };
const ctx = { name: 'Nguyễn An', code: 'WB-ABCDEF', title: 'Webinar Studio', format: 'Google Meet', startsAt: start, endsAt: end, pageUrl: 'https://danava.com.vn/webinar/x/', meetUrl: '', recordingUrl: '', documents: [], waitlist: false, brand: { name: 'DANAVA', phone: '0909', email: 'x@danava.com.vn' } };

test('nhắc 10 phút: cửa sổ 20 phút cuối, cron 10 phút luôn bắt được', () => {
  for (const t of [start - 20 * MIN, start - 15 * MIN, start - 10 * MIN, start - MIN]) assert.ok(M.dueMails(base, t).includes('remind-10m'), `lúc ${(start - t) / MIN} phút trước`);
  assert.ok(!M.dueMails(base, start - 21 * MIN).includes('remind-10m'), 'chưa tới cửa sổ');
  assert.ok(!M.dueMails(base, start).includes('remind-10m'), 'đã bắt đầu → thôi');
  // Mọi pha lệch của cron 10 phút đều có ít nhất một lượt trong cửa sổ
  for (let phase = 0; phase < 10; phase++) {
    let hit = false;
    for (let t = start - 60 * MIN + phase * MIN; t < start + 10 * MIN; t += 10 * MIN) if (M.dueMails(base, t).includes('remind-10m')) hit = true;
    assert.ok(hit, `pha ${phase}`);
  }
});

test('nhắc 10 phút: đăng ký sát giờ / danh sách chờ / vừa nhận nhắc 1 giờ → không gửi', () => {
  assert.ok(!M.dueMails({ ...base, createdAt: start - 30 * MIN }, start - 15 * MIN).includes('remind-10m'), 'đăng ký trước đúng 30 phút: không nhắc');
  assert.ok(M.dueMails({ ...base, createdAt: start - 31 * MIN }, start - 15 * MIN).includes('remind-10m'));
  assert.ok(!M.dueMails({ ...base, status: 'waitlist' }, start - 15 * MIN).includes('remind-10m'));
  assert.ok(!M.dueMails({ ...base, sentAt: { 'remind-1h': start - 30 * MIN } }, start - 15 * MIN).includes('remind-10m'), 'nhắc 1 giờ gửi 15 phút trước');
  assert.ok(M.dueMails({ ...base, sentAt: { 'remind-1h': start - 60 * MIN } }, start - 15 * MIN).includes('remind-10m'));
});

test('nhắc 1 giờ nhường cho nhắc 10 phút; nhắc 10 phút tắt thì nhắc 1 giờ gửi bù tới sát giờ như cũ', () => {
  const early = { ...base, createdAt: start - 5 * D };
  assert.deepEqual(M.dueMails(early, start - 60 * MIN), ['remind-1h']);
  assert.deepEqual(M.dueMails(early, start - 15 * MIN), ['remind-10m'], 'không gửi 2 thư cùng lúc');
  assert.deepEqual(M.dueMails(early, start - 15 * MIN, new Set(['remind-10m'] as const)), ['remind-1h', 'remind-10m'], 'runner lọc remind-10m vì đang tắt');
  assert.ok(M.dueMails(early, start + 5 * MIN, new Set(['remind-10m'] as const)).includes('remind-1h'));
});

test('hỏi thăm 7 ngày: chỉ người Đã tham dự, trong 2 ngày từ mốc 7 ngày', () => {
  const att = { ...base, status: 'attended' as const };
  assert.ok(!M.dueMails(att, end + 6 * D).includes('day-7'));
  assert.deepEqual(M.dueMails(att, end + 7 * D + H), ['day-7'], 'không trùng với thư cảm ơn (hết hạn ở mốc 7 ngày)');
  assert.ok(!M.dueMails(att, end + 9 * D).includes('day-7'));
  for (const status of ['registered', 'confirmed', 'no_show', 'cancelled', 'waitlist'] as const) assert.ok(!M.dueMails({ ...base, status }, end + 7 * D + H).includes('day-7'), status);
});

test('soạn thư: nhắc 10 phút có / không có link Meet; hỏi thăm 7 ngày có link liên hệ, không hứa ưu đãi', () => {
  const withMeet = M.composeWebinarMail('remind-10m', { ...ctx, meetUrl: 'https://meet.google.com/abc-defg-hij' });
  assert.ok(withMeet.text.includes('https://meet.google.com/abc-defg-hij') && withMeet.subject.includes('Sắp bắt đầu'));
  const noMeet = M.composeWebinarMail('remind-10m', ctx);
  assert.ok(!noMeet.text.includes('meet.google.com') && noMeet.text.includes('hotline'));
  const d7 = M.composeWebinarMail('day-7', ctx);
  assert.ok(d7.text.includes('https://danava.com.vn/lien-he/'));
  assert.ok(!/ưu đãi|giảm giá|khuyến mãi|miễn phí/i.test(d7.text));
});

test('bật/tắt từng loại: mặc định 2 loại mới tắt, JSON hỏng → mặc định', () => {
  const def = M.parseMailKinds('');
  assert.equal(def['remind-10m'], false); assert.equal(def['day-7'], false); assert.equal(def.confirm, true);
  assert.deepEqual(M.parseMailKinds('{hỏng'), def);
  assert.equal(M.parseMailKinds('{"day-7":true,"confirm":false,"lạ":true}')['day-7'], true);
  assert.equal(M.parseMailKinds('{"confirm":false}').confirm, false);
  assert.equal(Object.keys(M.parseMailKinds('{"lạ":true}')).length, M.MAIL_KINDS.length);
});

test('runner: loại tắt không gửi; hỏi thăm 7 ngày bỏ qua người đã chốt trong CRM', async () => {
  Object.assign(process.env, { DANAVA_SMTP_HOST: '127.0.0.1', DANAVA_SMTP_PORT: '1', DANAVA_SMTP_USER: 'test@danava.local', DANAVA_SMTP_PASS: 'x' });
  const D_ = await import('../lib/webinar-db.ts');
  const R = await import('../lib/webinar-mail-run.ts');
  const { getCustomer, updateCustomer } = await import('../lib/crm-db.ts');
  const { db } = await import('../lib/database.ts');
  await D_.listWebinars(); // tạo webinar DANAVA Studio mặc định
  const w = (await D_.getWebinar('danava-studio'))!;
  await D_.ensureSessions(w, NOW, true);
  const s = (await D_.listSessions([w.id], NOW))[0];
  const extra = { company: '', model: '', province: '', branches: '', members: '', software: '', need: '' };
  const reg = async (phone: string) => { const r = await D_.registerWebinar({ name: 'Khách', phone, email: `k${phone}@vidu.vn`, sessionId: s.id, extra, utm: {}, waitlist: false }, NOW); assert.ok(r.ok); assert.equal(await D_.updateRegistration(r.id, { status: 'attended' }, 'Lan'), 'ok'); return r.id; };
  const a = await reg('0988000201'), b = await reg('0988000202');
  const sql = await db();
  const crmB = (await sql.get<{ crm_id: string }>('SELECT crm_id FROM webinar_registrations WHERE id=?', [b]))!.crm_id;
  const cb = (await getCustomer(crmB))!;
  const { id: _i, createdAt: _c, updatedAt, updatedBy: _u, ...input } = cb;
  assert.ok(await updateCustomer(crmB, { ...input, stage: 'chot' }, 'Lan', updatedAt));

  const at = s.endsAt + 7 * D + H;
  await D_.setWebinarSetting('mail', '1');
  assert.equal((await R.runWebinarMail({ regId: a, now: at })).failed, 0, 'day-7 mặc định tắt');
  assert.equal((await R.mailKinds())['day-7'], false);
  await R.setMailKind('day-7', true, 'Lan');
  assert.equal((await R.mailKinds())['day-7'], true);
  assert.equal((await R.runWebinarMail({ regId: a, now: at })).failed, 1, 'bật → có thử gửi (SMTP test lỗi, không giả lập thành công)');
  assert.equal((await R.runWebinarMail({ regId: b, now: at })).failed, 0, 'đã chốt → không gửi');
  assert.equal(await sql.get("SELECT id FROM webinar_messages WHERE registration_id=? AND kind='day-7'", [b]), undefined);
  await D_.setWebinarSetting('mail', '0');
  assert.equal((await R.runWebinarMail({ regId: a, now: at + 11 * MIN })).failed, 0, 'công tắc chung tắt → không gửi gì');
});
