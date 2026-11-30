import test from 'node:test';
import assert from 'node:assert/strict';
import { initial } from '../lib/content.ts';
import { normalizeContent } from '../lib/content-defaults.ts';
import { cleanPage, defaultPage, newBlock, staffPageError, TEMPLATES } from '../lib/staff-page.ts';
import { migrateStaffIds, staffSlug, uniqueStaffId, TEAM_SEED } from '../lib/team-seed.ts';
import { ASSIGNABLE_ROLES, can, canManageProfiles } from '../lib/permissions.ts';

test('đội ngũ mặc định: 15 thành viên theo tài liệu đội ngũ, mã = họ tên không dấu', () => {
  assert.equal(TEAM_SEED.length, 15);
  for (const p of TEAM_SEED) assert.equal(p.id, staffSlug(p.name), `${p.name} → /doi-ngu/${staffSlug(p.name)}/`);
  assert.deepEqual(initial.staff.map(p => p.id), TEAM_SEED.map(p => p.id));
});

test('mã đường dẫn: bỏ dấu, chữ đ, trùng tên thêm -2', () => {
  assert.equal(staffSlug('Đoàn Thị Ngọc Hân'), 'doan-thi-ngoc-han');
  assert.equal(staffSlug('  Dr. Shivam Mishra '), 'dr-shivam-mishra');
  assert.equal(uniqueStaffId('Lê Tấn Thành', ['le-tan-thanh']), 'le-tan-thanh-2');
});

test('dữ liệu cũ: mã thanh/trang/nam đổi sang mã theo tên, kể cả tác giả bài viết và chữ đã sửa', () => {
  const old = structuredClone(initial);
  old.staff = [{ id: 'thanh', name: 'Lê Tấn Thành', role: 'CEO', visible: true }, { id: 'avinash', name: 'Avinash Saini', role: 'Creative Director', visible: true }];
  old.posts[0].authorId = 'thanh';
  old.texts = { 'rec.staff.thanh.name': 'Lê Tấn Thành', 'pages.home.title': 'x' };
  old.seeded = [];
  const v = normalizeContent(old);
  assert.equal(v.posts[0].authorId, 'le-tan-thanh');
  assert.ok(v.texts?.['rec.staff.le-tan-thanh.name']);
  assert.ok(!v.staff.some(p => p.id === 'thanh'));
  assert.equal(v.staff.find(p => p.id === 'avinash')?.visible, false, 'nhân sự mẫu cũ bị ẩn');
  assert.equal(v.staff.filter(p => p.visible).length, 15);
  // chạy lại: không đổi gì thêm, quản trị viên tự sửa danh sách sau đó được giữ nguyên
  const again = normalizeContent({ ...v, staff: v.staff.slice(0, 3) });
  assert.equal(again.staff.length, 3);
  assert.equal(migrateStaffIds(v), v);
});

test('hồ sơ gợi ý hợp lệ; 7 mẫu khung đều tạo được khung hợp lệ', () => {
  const p = defaultPage(initial.staff[0], '/assets/team/le-tan-thanh.webp');
  assert.equal(staffPageError(p), null);
  assert.equal(TEMPLATES.length, 7);
  for (const t of TEMPLATES) assert.equal(staffPageError({ blocks: [newBlock(t.type)] }), null, t.label);
});

test('kiểm tra hồ sơ: chặn ảnh ngoài thư viện, link javascript:, bố cục sai, HTML quá dài', () => {
  const ok = () => ({ blocks: [newBlock('cards'), newBlock('html')] });
  const a = ok(); a.blocks[0].image = 'https://evil.example/x.png'; assert.ok(staffPageError(a));
  const b = ok(); b.blocks[0].items[0].link = 'javascript:alert(1)'; assert.ok(staffPageError(b));
  const c = ok(); (c.blocks[0] as { span: string }).span = 'huge'; assert.ok(staffPageError(c));
  const d = ok(); d.blocks[0].cols = 7; assert.ok(staffPageError(d));
  const e = ok(); e.blocks[1].html = 'x'.repeat(60001); assert.ok(staffPageError(e));
  const f = ok(); f.blocks[1].id = f.blocks[0].id; assert.ok(staffPageError(f), 'mã khung trùng');
  // cleanPage bỏ trường lạ và mã HTML của khung không phải HTML
  const g = ok(); (g.blocks[0] as unknown as Record<string, unknown>).evil = 1; g.blocks[0].html = '<b>x</b>';
  const clean = cleanPage(g);
  assert.ok(!('evil' in clean.blocks[0]));
  assert.equal(clean.blocks[0].html, '');
});

test('vai trò Nhân viên: chỉ soạn hồ sơ của mình + tải ảnh; quản trị/biên tập soạn mọi hồ sơ', () => {
  assert.ok(ASSIGNABLE_ROLES.includes('staff'));
  assert.ok(can('staff', 'profile.self') && can('staff', 'media.write'));
  assert.ok(!can('staff', 'content.read') && !can('staff', 'leads.read') && !can('staff', 'users.manage'));
  assert.ok(!canManageProfiles('staff') && !canManageProfiles('sales'));
  assert.ok(canManageProfiles('admin') && canManageProfiles('editor') && canManageProfiles('owner'));
});

test('3 nhóm đội ngũ: 3 cố vấn, 7 lãnh đạo (gồm Trần Danh Nam), 5 quản lý & chuyên viên', async () => {
  const { teamGroupOf, groupOf, TEAM_GROUPS } = await import('../lib/team-seed.ts');
  assert.deepEqual(TEAM_GROUPS.map(g => g.id), ['co-van', 'lanh-dao', 'chuyen-vien']);
  const count = (g: string) => TEAM_SEED.filter(p => groupOf({ id: p.id, role: p.role }) === g).length;
  assert.deepEqual([count('co-van'), count('lanh-dao'), count('chuyen-vien')], [3, 7, 5]);
  assert.equal(groupOf({ id: 'tran-danh-nam', role: 'Quản lý vận hành' }), 'lanh-dao');
  // Quản trị viên chọn hàng trong admin → ưu tiên hơn chức danh
  assert.equal(groupOf({ id: 'x', role: 'CTO', group: 'co-van' }), 'co-van');
  assert.equal(teamGroupOf('Trưởng phòng CSKH'), 'quan-ly');
  assert.equal(teamGroupOf('Chuyên viên thiết kế'), 'chuyen-vien');
});

test('cắt ảnh: đọc/ghi "x,y,zoom", mặc định giữ phần đầu, chặn giá trị sai', async () => {
  const { parseCrop, cropString, cropStyle, validCrop } = await import('../lib/image-crop.ts');
  assert.deepEqual(parseCrop(''), { x: 50, y: 15, zoom: 1 });
  assert.deepEqual(parseCrop('30,22.5,1.4'), { x: 30, y: 22.5, zoom: 1.4 });
  assert.equal(cropString({ x: 30.04, y: 22.55, zoom: 1.456 }), '30,22.6,1.46');
  assert.deepEqual(cropStyle('40,10,2'), { objectPosition: '40% 10%', transform: 'scale(2)', transformOrigin: '40% 10%' });
  assert.ok(validCrop('') && validCrop(undefined) && validCrop('0,100,3'));
  for (const bad of ['101,5,1', '5,5,4', '5,5,0.5', 'a,b,c', '5;5;1', '1,2', 5]) assert.ok(!validCrop(bad), String(bad));
  const page = { blocks: [newBlock('hero', { image: '/assets/team/le-tan-thanh.webp', crop: '50,10,1.2' })] };
  assert.equal(staffPageError(page), null);
  page.blocks[0].crop = '50,10,9';
  assert.ok(staffPageError(page));
});
