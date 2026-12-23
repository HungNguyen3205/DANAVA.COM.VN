import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-campaign-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb, db } = await import('../lib/database.ts');
const C = await import('../lib/campaign-db.ts');
const { blankDoc, publicState, hasUnpublished } = await import('../lib/campaign.ts');
const { CAMPAIGN_TEMPLATES } = await import('../lib/campaign-templates.ts');
const { newBlock } = await import('../lib/page-blocks.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

const docWith = (title: string) => { const b = newBlock('cHero'); return blankDoc([{ ...b, id: 'hero-main', data: { ...b.data, title } }]); };
const titleOf = (d: { blocks: { data: Record<string, unknown> }[] } | null) => d?.blocks[0]?.data.title;
const make = async (slug: string, title = 'Bản 1') => {
  const c = await C.createCampaign({ name: `Chiến dịch ${slug}`, slug, category: 'Webinar', owner: 'An', doc: docWith(title) }, 'an');
  assert.ok(c !== 'slug');
  return c;
};

test('migration 19 tạo bảng chiến dịch và ghi vào schema_migrations', async () => {
  const s = await db();
  const tables = (await s.all<{ name: string }>(`SELECT name FROM sqlite_master WHERE type='table'`)).map(r => r.name);
  for (const t of ['campaigns', 'campaign_revisions', 'campaign_settings']) assert.ok(tables.includes(t), t);
  const m = await s.get<{ name: string }>('SELECT name FROM schema_migrations WHERE version=19');
  assert.equal(m?.name, 'campaign-platform');
});

test('tạo: slug trùng trả về "slug"; mẫu webinar lưu được', async () => {
  const c = await make('chien-dich-mot');
  assert.equal(c.status, 'draft');
  assert.equal(c.version, 1);
  assert.equal(c.published, null);
  assert.equal(c.publishedVersion, null);
  assert.equal(hasUnpublished(c), true);
  assert.equal(await C.createCampaign({ name: 'x', slug: 'chien-dich-mot', category: '', owner: '', doc: blankDoc() }, 'binh'), 'slug');
  const tpl = await C.createCampaign({ name: 'FOTG', slug: 'fotg-test', category: 'Webinar', owner: '', doc: CAMPAIGN_TEMPLATES[0].doc() }, 'an');
  assert.ok(tpl !== 'slug');
  assert.deepEqual(tpl.draft, CAMPAIGN_TEMPLATES[0].doc(), 'đọc lại đúng nguyên mẫu');
  assert.equal((await C.getCampaignBySlug('fotg-test'))?.id, tpl.id);
  assert.equal(await C.updateMeta(tpl.id, { slug: 'chien-dich-mot' }, 'an'), 'slug');
  const m = await C.updateMeta(tpl.id, { name: 'Đổi tên', startsAt: 123 }, 'an');
  assert.ok(m && m !== 'slug' && m.name === 'Đổi tên' && m.startsAt === 123);
});

test('lưu nháp: đúng phiên bản thì tăng version, sai phiên bản thì conflict', async () => {
  const c = await make('luu-nhap');
  const s1 = await C.saveDraft(c.id, docWith('Bản 2'), 1, 'an');
  assert.ok(s1 && s1 !== 'conflict');
  assert.equal(s1.version, 2);
  assert.equal(titleOf(s1.draft), 'Bản 2');
  assert.equal(await C.saveDraft(c.id, docWith('Đè'), 1, 'binh'), 'conflict');
  assert.equal(titleOf((await C.getCampaign(c.id))!.draft), 'Bản 2');
  assert.equal(await C.saveDraft('cp_khongco', docWith('x'), 1, 'an'), null);
});

test('xuất bản: chép nháp → bản chạy, ghi lịch sử; sửa nháp sau đó không đổi bản chạy', async () => {
  const c = await make('xuat-ban', 'Bản A');
  const p = await C.publishCampaign(c.id, 'an', { note: 'lần đầu' });
  assert.ok(p);
  assert.equal(p.status, 'active');
  assert.equal(titleOf(p.published), 'Bản A');
  assert.equal(p.publishedVersion, 1);
  assert.equal(p.publishedBy, 'an');
  assert.equal(hasUnpublished(p), false);
  assert.equal(publicState(p), 'live');
  const revs = await C.listRevisions(c.id);
  assert.equal(revs.length, 1);
  assert.equal(revs[0].kind, 'publish');
  assert.equal(revs[0].note, 'lần đầu');
  assert.equal(revs[0].blocks, 1);

  const d = await C.saveDraft(c.id, docWith('Bản B'), p.version, 'an');
  assert.ok(d && d !== 'conflict');
  assert.equal(titleOf(d.published), 'Bản A', 'trang đang chạy giữ nguyên');
  assert.equal(titleOf(d.draft), 'Bản B');
  assert.equal(hasUnpublished(d), true);
  assert.equal((await C.liveCampaigns()).find(x => x.slug === 'xuat-ban')?.doc.blocks[0].data.title, 'Bản A');
  assert.equal(await C.publishCampaign('cp_khongco', 'an'), null);
});

test('hẹn giờ: trạng thái scheduled, ẩn đến đúng giờ', async () => {
  const c = await make('hen-gio');
  const at = Date.now() + 3_600_000;
  const p = await C.publishCampaign(c.id, 'an', { at });
  assert.ok(p);
  assert.equal(p.status, 'scheduled');
  assert.equal(p.publishAt, at);
  assert.equal(publicState(p), 'hidden');
  assert.equal(publicState(p, at), 'live');
  assert.equal((await C.liveCampaigns()).some(x => x.slug === 'hen-gio'), false);
  assert.equal((await C.liveCampaigns(at + 1)).some(x => x.slug === 'hen-gio'), true);
  assert.match((await C.listRevisions(c.id))[0].note, /Hẹn xuất bản/);
  // giờ hẹn đã qua → xuất bản ngay
  const now = await C.publishCampaign(c.id, 'an', { at: Date.now() - 1000 });
  assert.equal(now?.status, 'active');
  assert.equal(now?.publishAt, null);
});

test('tạm dừng / chạy lại / lưu trữ / bỏ lưu trữ', async () => {
  const draft = await make('trang-thai-nhap');
  assert.equal(await C.setCampaignStatus(draft.id, 'pause', 'an'), 'unpublished');
  assert.equal(await C.setCampaignStatus(draft.id, 'resume', 'an'), 'unpublished');
  const a = await C.setCampaignStatus(draft.id, 'archive', 'an');
  assert.ok(a && a !== 'unpublished' && a.status === 'archived');
  const u = await C.setCampaignStatus(draft.id, 'unarchive', 'an');
  assert.ok(u && u !== 'unpublished' && u.status === 'draft', 'chưa xuất bản → về nháp');

  const c = await make('trang-thai');
  await C.publishCampaign(c.id, 'an');
  const p = await C.setCampaignStatus(c.id, 'pause', 'an');
  assert.ok(p && p !== 'unpublished');
  assert.equal(p.status, 'paused');
  assert.equal(publicState(p), 'paused');
  assert.equal((await C.liveCampaigns()).some(x => x.slug === 'trang-thai'), false);
  const r = await C.setCampaignStatus(c.id, 'resume', 'an');
  assert.ok(r && r !== 'unpublished' && r.status === 'active' && publicState(r) === 'live');
  const ar = await C.setCampaignStatus(c.id, 'archive', 'an');
  assert.ok(ar && ar !== 'unpublished' && publicState(ar) === 'hidden');
  assert.ok(ar.published, 'lưu trữ không xoá bản xuất bản');
  const un = await C.setCampaignStatus(c.id, 'unarchive', 'an');
  assert.ok(un && un !== 'unpublished' && un.status === 'paused', 'đã xuất bản → tạm dừng, không tự chạy lại');
  assert.equal(await C.setCampaignStatus('cp_khongco', 'pause', 'an'), null);
});

test('khôi phục phiên bản cũ: chỉ vào nháp, hoặc xuất bản luôn', async () => {
  const c = await make('khoi-phuc', 'V1');
  const p1 = (await C.publishCampaign(c.id, 'an'))!;
  const d2 = await C.saveDraft(c.id, docWith('V2'), p1.version, 'an');
  assert.ok(d2 && d2 !== 'conflict');
  const p2 = (await C.publishCampaign(c.id, 'an'))!;
  assert.equal(titleOf(p2.published), 'V2');
  const revs = await C.listRevisions(c.id);
  assert.equal(revs.length, 2);
  const r1 = revs.find(r => r.version === 1)!;
  assert.equal(titleOf(await C.getRevisionDoc(c.id, r1.id)), 'V1');
  assert.equal(await C.getRevisionDoc('cp_khac', r1.id), null, 'không đọc lịch sử của chiến dịch khác');

  const onlyDraft = await C.rollbackCampaign(c.id, r1.id, 'an', false);
  assert.ok(onlyDraft);
  assert.equal(titleOf(onlyDraft.draft), 'V1');
  assert.equal(titleOf(onlyDraft.published), 'V2', 'chưa xuất bản → trang chạy giữ V2');
  assert.equal((await C.listRevisions(c.id)).length, 2);

  const pub = await C.rollbackCampaign(c.id, r1.id, 'binh', true);
  assert.ok(pub);
  assert.equal(titleOf(pub.published), 'V1');
  assert.equal(pub.status, 'active');
  const after3 = await C.listRevisions(c.id);
  assert.equal(after3.length, 3, 'không xoá lịch sử cũ');
  assert.equal(after3.find(r => r.version === pub.version)?.kind, 'rollback');
  assert.equal(await C.rollbackCampaign(c.id, 'cr_khongco', 'an', true), null);
});

test('nhân bản: slug mới, ở dạng nháp, chưa xuất bản', async () => {
  const c = await make('nhan-ban', 'Gốc');
  await C.publishCampaign(c.id, 'an');
  const d = await C.duplicateCampaign(c.id, 'binh');
  assert.ok(d);
  assert.notEqual(d.id, c.id);
  assert.equal(d.slug, 'nhan-ban-2');
  assert.equal(d.status, 'draft');
  assert.equal(d.published, null);
  assert.equal(d.publishedAt, null);
  assert.equal(titleOf(d.draft), 'Gốc');
  assert.equal((await C.listRevisions(d.id)).length, 0);
  assert.equal((await C.duplicateCampaign(c.id, 'binh'))?.slug, 'nhan-ban-3');
  assert.equal(await C.duplicateCampaign('cp_khongco', 'an'), null);
});

test('xoá: chỉ chiến dịch chưa từng xuất bản', async () => {
  const a = await make('xoa-duoc');
  assert.equal(await C.deleteCampaign(a.id), true);
  assert.equal(await C.getCampaign(a.id), null);
  assert.equal(await C.deleteCampaign(a.id), false);
  const b = await make('xoa-khong-duoc');
  await C.publishCampaign(b.id, 'an');
  await C.setCampaignStatus(b.id, 'archive', 'an');
  assert.equal(await C.deleteCampaign(b.id), 'published', 'đã xuất bản (kể cả đã lưu trữ) → không xoá');
  assert.ok(await C.getCampaign(b.id));
});

test('liveCampaigns chỉ gồm chiến dịch đang hiện', async () => {
  const live = new Set((await C.liveCampaigns()).map(x => x.slug));
  for (const s of ['xuat-ban', 'khoi-phuc', 'nhan-ban']) assert.ok(live.has(s), s);
  for (const s of ['chien-dich-mot', 'trang-thai', 'trang-thai-nhap', 'xoa-khong-duoc', 'nhan-ban-2']) assert.equal(live.has(s), false, s);
});

test('cài đặt phân hệ', async () => {
  assert.equal(await C.campaignSetting('seeded'), '');
  await C.setCampaignSetting('seeded', '1', 'an');
  await C.setCampaignSetting('seeded', '2', 'an');
  assert.equal(await C.campaignSetting('seeded'), '2');
});

test('đếm người đăng ký theo utm.campaign của webinar_registrations', async () => {
  const s = await db();
  // chỉ kiểm tra phần đếm: bỏ ràng buộc khoá ngoại tới webinar / buổi
  await s.run('PRAGMA foreign_keys=OFF');
  const now = Date.now();
  const reg = (id: string, phone: string, utm: string | null) => s.run(
    `INSERT INTO webinar_registrations(id, code, webinar_id, session_id, name, phone, utm, status, created_at, updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)`,
    [id, `C${id}`, 'w1', 's1', 'Khách', phone, utm, 'registered', now, now]);
  await reg('r1', '0900000001', JSON.stringify({ campaign: 'xuat-ban', source: 'facebook' }));
  await reg('r2', '0900000002', JSON.stringify({ campaign: 'xuat-ban' }));
  await reg('r3', '0900000003', JSON.stringify({ campaign: 'khoi-phuc' }));
  await reg('r4', '0900000004', JSON.stringify({ source: 'google' }));
  await reg('r5', '0900000005', null);
  await reg('r6', '0900000006', '{"campaign": hỏng');
  await s.run('PRAGMA foreign_keys=ON');
  const list = await C.listCampaigns();
  const by = (slug: string) => list.find(x => x.slug === slug)!;
  assert.equal(by('xuat-ban').leads, 2);
  assert.equal(by('khoi-phuc').leads, 1);
  assert.equal(by('nhan-ban').leads, 0);
  assert.equal(by('xuat-ban').blocks, 1);
  assert.equal(by('xuat-ban').description.length <= 200, true);
});
