import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { assignChange, assigneeError, assigneeLabel, assigneeShort, buildLeadAssignees, nextLeadState } from '../lib/lead-assign.ts';
import { saveLead, saveLeadAssignment, getLeadAssignee, closeDb } from '../lib/database.ts';
after(() => closeDb());

test('lead-assign: nhãn và tên ngắn người chăm sóc', () => {
  assert.equal(assigneeLabel('Phạm Trang', 'Trưởng phòng CSKH'), 'Phạm Trang — Trưởng phòng CSKH');
  assert.equal(assigneeLabel(' Lan ', ''), 'Lan');
  assert.equal(assigneeShort('Phạm Trang — Trưởng phòng CSKH'), 'Phạm Trang');
  assert.equal(assigneeShort('Lan'), 'Lan');
});

test('lead-assign: danh sách người chăm sóc lấy từ Đội ngũ + tài khoản xử lý khách hàng, bỏ người đã nghỉ, không trùng', () => {
  const staff = [
    { id: 'trang', name: 'Phạm Trang', role: 'Trưởng phòng CSKH' },
    { id: 'nam', name: 'Trần Văn Nam', role: 'Marketing Director' },
    { id: 'cu', name: 'Người Cũ', role: 'Sales' }
  ];
  const hr = [{ id: 'cu', status: 'nghi-viec' }, { id: 'nam', status: 'tam-nghi' }];
  const users = [
    { name: 'Phạm Trang', role: 'sales' as const, active: true, staffId: 'trang' }, // đã gắn Đội ngũ → không thêm lần nữa
    { name: 'Lê Sales', role: 'sales' as const, active: true, staffId: '' },
    { name: 'Biên Tập', role: 'editor' as const, active: true, staffId: '' }, // không có quyền leads.write
    { name: 'Khóa', role: 'sales' as const, active: false, staffId: '' },
    { name: 'Lê Sales', role: 'admin' as const, active: true, staffId: '' } // trùng tên
  ];
  assert.deepEqual(buildLeadAssignees(staff, hr, users), [
    'Phạm Trang — Trưởng phòng CSKH',
    'Trần Văn Nam — Marketing Director',
    'Lê Sales'
  ]);
});

test('lead-assign: quy tắc trạng thái khi phân công / đổi / bỏ phân công', () => {
  // Phân công khách mới → Đã phân công
  assert.equal(nextLeadState({ status: 'new', assigned_to: '' }, { assigned_to: 'A' }).status, 'assigned');
  // Đổi người: giữ trạng thái
  assert.deepEqual(nextLeadState({ status: 'assigned', assigned_to: 'A', assigned_note: 'n' }, { assigned_to: 'B' }), { assigned_to: 'B', status: 'assigned', assigned_note: 'n' });
  // Bỏ phân công khi đang "Đã phân công" → về Mới
  assert.equal(nextLeadState({ status: 'assigned', assigned_to: 'A' }, { assigned_to: '' }).status, 'new');
  // Bỏ phân công khi đang trao đổi / hoàn tất → giữ nguyên
  assert.equal(nextLeadState({ status: 'contacted', assigned_to: 'A' }, { assigned_to: '' }).status, 'contacted');
  assert.equal(nextLeadState({ status: 'completed', assigned_to: 'A' }, { assigned_to: '' }).status, 'completed');
  // Chọn "Đã phân công" mà chưa có người → Mới; chọn "Mới" khi đã có người → Đã phân công
  assert.equal(nextLeadState({ status: 'new', assigned_to: '' }, { status: 'assigned' }).status, 'new');
  assert.equal(nextLeadState({ status: 'assigned', assigned_to: 'A' }, { status: 'new' }).status, 'assigned');
  // Chỉ sửa ghi chú: giữ người và trạng thái
  assert.deepEqual(nextLeadState({ status: 'contacted', assigned_to: 'A', assigned_note: '' }, { assigned_note: 'gọi lại' }), { assigned_to: 'A', status: 'contacted', assigned_note: 'gọi lại' });
});

test('lead-assign: loại thay đổi và kiểm tra người chăm sóc gửi lên', () => {
  assert.equal(assignChange('', 'A'), 'assign');
  assert.equal(assignChange('A', 'B'), 'reassign');
  assert.equal(assignChange('A', ''), 'unassign');
  assert.equal(assignChange('A', 'A'), 'none');
  const allowed = ['A — x', 'B'];
  assert.equal(assigneeError('', 'A — x', allowed), '');
  assert.equal(assigneeError('B', '', allowed), '');
  assert.equal(assigneeError('Cũ — y', 'Cũ — y', allowed), '', 'giữ nguyên người cũ (dữ liệu trước đây) vẫn lưu được');
  assert.match(assigneeError('Người lạ', '', allowed), /không có trong danh sách/);
});

test('lead-assign: lưu thật vào database — phân công, đổi người, bỏ phân công', async () => {
  const id = await saveLead({
    name: 'Khách Thử Phân Công', phone: '0977' + Math.floor(100000 + Math.random() * 900000), email: '',
    business_type: 'Phòng Gym', service: 'Tư vấn chung', source: '/lien-he/', message: ''
  });
  const a = await saveLeadAssignment(id, { assigned_to: 'Phạm Trang — Trưởng phòng CSKH' });
  assert.equal(a?.before.status, 'new');
  assert.equal(a?.after.status, 'assigned');
  assert.equal(await getLeadAssignee(id), 'Phạm Trang — Trưởng phòng CSKH');

  const b = await saveLeadAssignment(id, { assigned_to: 'Trần Văn Nam — Marketing Director' });
  assert.equal(b?.after.status, 'assigned');
  assert.equal(b?.before.assigned_to, 'Phạm Trang — Trưởng phòng CSKH');

  const c = await saveLeadAssignment(id, { assigned_to: '' });
  assert.equal(c?.after.status, 'new');
  assert.equal(await getLeadAssignee(id), '');

  assert.equal(await saveLeadAssignment('lead_khong_co', { assigned_to: '' }), null);
  assert.equal(await getLeadAssignee('lead_khong_co'), null);
});

test('lead-assign: API PATCH kiểm tra quyền + CSRF, ghi nhật ký, không ghi SĐT/email vào nhật ký', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'app', 'api', 'admin', 'leads', 'route.ts'), 'utf8');
  assert.ok(src.includes("requirePermission(req, 'leads.write', true)"));
  assert.ok(src.includes('logAction('));
  assert.ok(src.includes('assigneeError('), 'người chăm sóc phải được kiểm tra với danh sách nhân sự ở máy chủ');
  assert.ok(!/logAction\([^)]*(phone|email)/.test(src), 'nhật ký không được chứa SĐT / email của khách');
});
