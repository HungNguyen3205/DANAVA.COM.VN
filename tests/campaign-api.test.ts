/**
 * API quản trị chiến dịch: phần chạy được không cần Next (route handler import '@/…' và next/server nên không nạp được
 * trong node --test; quyền + CSRF dùng chung requireAny của lib/webinar-admin.ts như API webinar).
 * Ở đây kiểm tra chiến dịch mẫu tự tạo + luồng dữ liệu mà route gọi.
 */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-campaign-api-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST; delete process.env.GEMINI_API_KEY;
const { closeDb } = await import('../lib/database.ts');
const { getCampaignBySlug, deleteCampaign, duplicateCampaign, listCampaigns, setCampaignSetting } = await import('../lib/campaign-db.ts');
const { ensureFirstCampaign, SEED_FLAG } = await import('../lib/campaign-seed.ts');
const { FIRST_CAMPAIGN } = await import('../lib/campaign-templates.ts');
const { getWebinar } = await import('../lib/webinar-db.ts');
const { validCampaignSlug } = await import('../lib/campaign.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

test('chiến dịch mẫu: tạo một lần ở dạng nháp, gắn webinar DANAVA Studio, không xuất bản', async () => {
  assert.equal(await ensureFirstCampaign(), true);
  assert.equal(await ensureFirstCampaign(), false);
  const c = await getCampaignBySlug(FIRST_CAMPAIGN.slug);
  assert.ok(c);
  assert.equal(c.status, 'draft');
  assert.equal(c.published, null);
  assert.equal(c.publishedAt, null);
  const w = await getWebinar(FIRST_CAMPAIGN.webinarSlug, { preview: true });
  assert.ok(w);
  assert.equal(c.draft.webinarId, w.id);
  assert.ok(c.draft.blocks.length > 5);
  assert.equal((await listCampaigns()).filter(x => x.slug === FIRST_CAMPAIGN.slug).length, 1);
});

test('chiến dịch mẫu đã xoá không tự tạo lại', async () => {
  const c = (await getCampaignBySlug(FIRST_CAMPAIGN.slug))!;
  assert.equal(await deleteCampaign(c.id), true);
  assert.equal(await ensureFirstCampaign(), false);
  assert.equal(await getCampaignBySlug(FIRST_CAMPAIGN.slug), null);
  // gỡ cờ → tạo lại được (cứu hộ thủ công)
  await setCampaignSetting(SEED_FLAG, '', 'test');
  assert.equal(await ensureFirstCampaign(), true);
});

test('nhân bản: slug dài vẫn hợp lệ', async () => {
  const c = (await getCampaignBySlug(FIRST_CAMPAIGN.slug))!;
  const d = await duplicateCampaign(c.id, 'An');
  assert.ok(d && validCampaignSlug(d.slug) && d.status === 'draft' && d.published === null);
});

test('route: mọi thao tác ghi đi qua requireAny (CSRF + cùng nguồn) với đúng quyền và ghi nhật ký', () => {
  const read = (p: string) => readFileSync(new URL(`../app/api/admin/campaigns/${p}`, import.meta.url), 'utf8');
  const perms = (src: string, method: string) => src.match(new RegExp(`export async function ${method}\\([^]*?requireAny\\(req, \\[([^\\]]*)\\]`))?.[1];
  const list = read('route.ts'), one = read('[id]/route.ts'), act = read('[id]/actions/route.ts'), rev = read('[id]/revisions/route.ts');
  assert.equal(perms(list, 'GET'), "'content.read'");
  assert.equal(perms(list, 'POST'), "'content.draft'");
  assert.equal(perms(one, 'GET'), "'content.read'");
  assert.equal(perms(one, 'PUT'), "'content.draft'");
  assert.equal(perms(one, 'PATCH'), "'content.draft'");
  assert.equal(perms(one, 'DELETE'), "'content.publish'");
  assert.equal(perms(act, 'POST'), "'content.publish'");
  assert.equal(perms(rev, 'GET'), "'content.read'");
  // đổi slug chiến dịch đã xuất bản cần quyền xuất bản
  assert.match(one, /publishedAt && !userCan\(user, 'content\.publish'\)/);
  for (const src of [list, one, act]) {
    assert.doesNotMatch(src, /requireAny\(req, \[[^\]]*\], false\)/, 'không được tắt kiểm tra CSRF');
    assert.match(src, /logAction\(/);
  }
});
