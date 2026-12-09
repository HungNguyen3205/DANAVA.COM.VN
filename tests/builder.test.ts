/** DANAVA Web Builder: làm sạch dữ liệu, tách biệt bản sao, nháp/xuất bản, xung đột lưu, quyền theo không gian, form khách. */
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Database tạm riêng cho file test này — không đụng .data/ hay MySQL production.
process.env.DANAVA_DATA_DIR = mkdtempSync(join(tmpdir(), 'danava-bw-'));
delete process.env.DANAVA_DB_HOST;

const database = await import('../lib/database.ts');
const users = await import('../lib/users.ts');
const schema = await import('../lib/builder/schema.ts');
const tpls = await import('../lib/builder/templates.ts');
const store = await import('../lib/builder/store.ts');
after(() => database.closeDb());

const owner = { id: 'u_owner', name: 'Chủ', role: 'owner' };
const WS2_IMG = '/assets/bw/ws_khac123456/0f8fad5b-d9cb-469f-a165-70867728950e.webp';

async function rejects(p: Promise<unknown>, status: number) {
  await assert.rejects(p, (e: unknown) => e instanceof store.BwError && e.status === status);
}

test('làm sạch tài liệu: bỏ javascript:, ảnh của không gian khác, khối lạ, nội dung HTML không chạy', () => {
  const tpl = tpls.templateById('yoga')!;
  const doc = tpls.docFromTemplate(tpl, 'landing');
  const hero = doc.pages[0].blocks.find(b => b.type === 'hero')!;
  hero.props.ctaHref = 'javascript:alert(1)';
  hero.props.image = WS2_IMG;
  hero.props.title = '<img src=x onerror=alert(1)>';
  (doc.pages[0].blocks as unknown[]).push({ id: 'b_lạ', type: 'script', props: { code: 'alert(1)' } });
  const clean = schema.cleanDoc(JSON.parse(JSON.stringify(doc)), { workspaceId: 'ws_cuaminh01' }, 'landing');
  const h = clean.pages[0].blocks.find(b => b.type === 'hero')!;
  assert.equal(h.props.ctaHref, '');
  assert.equal(h.props.image, '');
  assert.equal(h.props.title, '<img src=x onerror=alert(1)>'); // giữ nguyên là chữ; bộ vẽ React tự thoát ký tự
  assert.ok(!clean.pages[0].blocks.some(b => (b.type as string) === 'script'));
  // Ảnh đúng không gian thì giữ
  assert.equal(schema.cleanImage(WS2_IMG, { workspaceId: 'ws_khac123456' }), WS2_IMG);
  assert.equal(schema.cleanImage('/assets/uploads/x.webp', { workspaceId: 'ws_khac123456' }), '');
  assert.equal(schema.safeHref('tel:0901234567'), 'tel:0901234567');
  assert.equal(schema.safeHref('data:text/html,hi'), '');
});

test('tạo từ mẫu không làm đổi mẫu gốc; hai website độc lập', async () => {
  const tpl = tpls.templateById('spa')!;
  const before = JSON.stringify(tpls.docFromTemplate(tpl, 'multi'));
  const ws = (await store.listWorkspaces(owner))[0].id;
  const a = await store.createSite(owner, ws, { name: 'Spa A', kind: 'multi', template: 'spa' });
  const b = await store.createSite(owner, ws, { name: 'Spa B', kind: 'multi', template: 'spa' });
  assert.notEqual(a.slug, b.slug);
  const docA = (await store.getSite(owner, a.id)).doc;
  docA.pages[0].blocks.find(x => x.type === 'hero')!.props.title = 'Chỉ của A';
  await store.saveDraft(owner, a.id, docA, a.draftRev);
  const docB = (await store.getSite(owner, b.id)).doc;
  assert.notEqual(docB.pages[0].blocks.find(x => x.type === 'hero')!.props.title, 'Chỉ của A');
  assert.equal(JSON.stringify(tpls.docFromTemplate(tpl, 'multi')).length, before.length);
  assert.ok(!JSON.stringify(tpls.docFromTemplate(tpl, 'multi')).includes('Chỉ của A'));
  // Nhân bản cũng độc lập
  const c = await store.duplicateSite(owner, a.id);
  const docC = (await store.getSite(owner, c.id)).doc;
  docC.pages[0].title = 'Đổi ở bản sao';
  await store.saveDraft(owner, c.id, docC, c.draftRev);
  assert.notEqual((await store.getSite(owner, a.id)).doc.pages[0].title, 'Đổi ở bản sao');
});

test('lưu nháp không đổi bản công khai; xuất bản tạo phiên bản; khôi phục về nháp', async () => {
  const ws = (await store.listWorkspaces(owner))[0].id;
  let m = await store.createSite(owner, ws, { name: 'Tour thử', kind: 'landing', template: 'tour' });
  assert.equal(m.status, 'draft');
  assert.equal(await store.publishedBySlug(m.slug), null, 'chưa xuất bản thì không có trang công khai');
  m = await store.publishSite(owner, m.id, 'lần đầu', m.draftRev);
  assert.equal(m.status, 'published');
  const doc = (await store.getSite(owner, m.id)).doc;
  doc.pages[0].blocks.find(b => b.type === 'hero')!.props.title = 'Tiêu đề nháp mới';
  m = await store.saveDraft(owner, m.id, doc, m.draftRev);
  assert.equal(m.status, 'changed');
  const pub = await store.publishedBySlug(m.slug);
  assert.ok(pub && !JSON.stringify(pub.doc).includes('Tiêu đề nháp mới'), 'bản công khai chưa đổi');
  m = await store.publishSite(owner, m.id, '', m.draftRev);
  assert.ok(JSON.stringify((await store.publishedBySlug(m.slug))!.doc).includes('Tiêu đề nháp mới'));
  const versions = await store.listVersions(owner, m.id);
  assert.deepEqual(versions.map(v => v.version), [2, 1]);
  assert.ok(versions[0].live);
  m = await store.restoreVersion(owner, m.id, 1, 'draft');
  assert.equal(m.status, 'changed');
  assert.ok(JSON.stringify((await store.publishedBySlug(m.slug))!.doc).includes('Tiêu đề nháp mới'), 'đưa vào nháp không đổi bản công khai');
  // Thùng rác: trang công khai tạm ngừng
  await store.trashSite(owner, m.id, true);
  assert.equal(await store.publishedBySlug(m.slug), null);
  await store.trashSite(owner, m.id, false);
  assert.ok(await store.publishedBySlug(m.slug));
});

test('hai nơi cùng lưu: bản cũ bị từ chối 409, không ghi đè', async () => {
  const ws = (await store.listWorkspaces(owner))[0].id;
  const m = await store.createSite(owner, ws, { name: 'Xung đột', kind: 'landing', template: 'blank' });
  const doc = (await store.getSite(owner, m.id)).doc;
  await store.saveDraft(owner, m.id, doc, m.draftRev);
  await rejects(store.saveDraft(owner, m.id, doc, m.draftRev), 409);
  await rejects(store.publishSite(owner, m.id, '', m.draftRev), 409);
});

test('quyền: người ngoài không thấy/sửa được; Chỉ xem không sửa được; ảnh không gian khác bị gỡ khi lưu', async () => {
  const outsider = await users.createUser({ username: 'nguoingoai', name: 'Người ngoài', role: 'editor', password: 'mat-khau-dai-1' });
  const viewer = await users.createUser({ username: 'chixem', name: 'Chỉ xem', role: 'writer', password: 'mat-khau-dai-1' });
  assert.ok(outsider !== 'taken' && viewer !== 'taken');
  const out = { id: outsider.id, name: outsider.name, role: outsider.role };
  const view = { id: viewer.id, name: viewer.name, role: viewer.role };
  const ws = (await store.listWorkspaces(owner))[0].id;
  const m = await store.createSite(owner, ws, { name: 'Bí mật', kind: 'landing', template: 'biz' });

  assert.deepEqual(await store.listWorkspaces(out), []);
  await rejects(store.getSite(out, m.id), 404);
  await rejects(store.listSites(out, ws), 404);
  await rejects(store.saveDraft(out, m.id, {}, m.draftRev), 404);
  await rejects(store.listLeads(out, ws), 404);
  await rejects(store.createSite(out, ws, { name: 'Lén', kind: 'landing', template: 'blank' }), 404);

  await store.setMember(owner, ws, view.id, 'viewer');
  assert.equal((await store.getSite(view, m.id)).role, 'viewer');
  await rejects(store.saveDraft(view, m.id, (await store.getSite(view, m.id)).doc, m.draftRev), 403);
  await rejects(store.publishSite(view, m.id), 403);
  await rejects(store.setMember(view, ws, out.id, 'manager'), 403);

  // Không gian thứ hai: website ở đây không thấy từ không gian kia
  const ws2 = await store.createWorkspace(owner, 'Khách B');
  await rejects(store.getSite(view, (await store.createSite(owner, ws2.id, { name: 'Của B', kind: 'landing', template: 'edu' })).id), 404);

  // Ảnh của không gian khác bị gỡ khi lưu
  const doc = (await store.getSite(owner, m.id)).doc;
  doc.pages[0].blocks.find(b => b.type === 'hero')!.props.image = `/assets/bw/${ws2.id}/0f8fad5b-d9cb-469f-a165-70867728950e.webp`;
  await store.saveDraft(owner, m.id, doc, m.draftRev);
  assert.equal((await store.getSite(owner, m.id)).doc.pages[0].blocks.find(b => b.type === 'hero')!.props.image, '');
});

test('form khách: chỉ nhận khi đã xuất bản, lưu đúng website, kiểm tra dữ liệu', async () => {
  const ws = (await store.listWorkspaces(owner))[0].id;
  let m = await store.createSite(owner, ws, { name: 'Yoga form', kind: 'landing', template: 'yoga' });
  const ok = { name: 'Nguyễn Văn A', phone: '0901 234 567', message: 'Tôi muốn đăng ký' };
  await rejects(store.addLead(m.slug, ok), 404);
  m = await store.publishSite(owner, m.id, '', m.draftRev);
  await rejects(store.addLead(m.slug, { ...ok, phone: '12' }), 400);
  await rejects(store.addLead(m.slug, { ...ok, name: '' }), 400);
  await rejects(store.addLead(m.slug, { ...ok, email: 'khong-hop-le' }), 400);
  await rejects(store.addLead('khong-ton-tai', ok), 404);
  await store.addLead(m.slug, ok);
  const leads = await store.listLeads(owner, ws, m.id);
  assert.equal(leads.length, 1);
  assert.equal(leads[0].siteId, m.id);
  assert.equal(leads[0].status, 'new');
  await store.setLeadStatus(owner, leads[0].id, 'done');
  assert.equal((await store.listLeads(owner, ws, m.id))[0].status, 'done');
  // Website không có form (đã ẩn) thì không nhận
  const doc = (await store.getSite(owner, m.id)).doc;
  for (const p of doc.pages) for (const b of p.blocks) if (b.type === 'form') b.hidden = true;
  m = await store.saveDraft(owner, m.id, doc, m.draftRev);
  m = await store.publishSite(owner, m.id, '', m.draftRev);
  await rejects(store.addLead(m.slug, ok), 404);
});

test('cài đặt website: địa chỉ trùng bị từ chối, tên miền DANAVA bị chặn', async () => {
  const ws = (await store.listWorkspaces(owner))[0].id;
  const a = await store.createSite(owner, ws, { name: 'Dia chi A', kind: 'landing', template: 'blank' });
  const b = await store.createSite(owner, ws, { name: 'Dia chi B', kind: 'landing', template: 'blank' });
  await rejects(store.updateSiteSettings(owner, b.id, { slug: a.slug }), 409);
  await rejects(store.updateSiteSettings(owner, b.id, { slug: 'Có Dấu' }), 400);
  await rejects(store.updateSiteSettings(owner, b.id, { domain: 'abc.danava.com.vn' }), 400);
  const m = await store.updateSiteSettings(owner, b.id, { domain: 'https://VIDU.vn/trang', name: 'Tên mới' });
  assert.equal(m.settings.domain, 'vidu.vn');
  assert.equal(m.name, 'Tên mới');
});
