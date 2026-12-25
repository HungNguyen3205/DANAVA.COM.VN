import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

// Database riêng cho file test này (không đụng .data của máy)
const dir = mkdtempSync(path.join(tmpdir(), 'danava-lead-edit-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const E = await import('../lib/lead-edit.ts');
const D = await import('../lib/database.ts');
const P = await import('../lib/admin-push.ts');
const { can } = await import('../lib/permissions.ts');
after(async () => { await D.closeDb(); rmSync(dir, { recursive: true, force: true }); });

const good = { name: '  Nguyễn   Văn An ', phone: '0935 917 677', email: 'An@Example.com', business_type: 'Phòng Gym', service: 'Phần mềm quản lý', message: 'Gọi lại giúp' };

test('lead-edit: kiểm tra thông tin khách giống form công khai', () => {
  const ok = E.cleanLeadInfo(good);
  assert.ok(typeof ok !== 'string');
  assert.equal(ok.name, 'Nguyễn Văn An');
  assert.equal(ok.email, 'an@example.com');
  assert.equal(ok.phone, '0935 917 677');
  assert.equal(typeof E.cleanLeadInfo({ ...good, message: '' }), 'object', 'nhập tay: lời nhắn không bắt buộc');
  assert.match(E.cleanLeadInfo({ ...good, name: 'A' }) as string, /Họ và tên/);
  assert.match(E.cleanLeadInfo({ ...good, phone: '' }) as string, /điện thoại/);
  assert.match(E.cleanLeadInfo({ ...good, phone: '12345' }) as string, /điện thoại/);
  assert.match(E.cleanLeadInfo({ ...good, phone: 'abc 123 456 789' }) as string, /điện thoại/);
  assert.equal(typeof E.cleanLeadInfo({ ...good, phone: '+84 935 917 677' }), 'object');
  assert.match(E.cleanLeadInfo({ ...good, email: 'sai-email' }) as string, /email/);
  assert.match(E.cleanLeadInfo({ ...good, message: 'x'.repeat(5001) }) as string, /5\.000/);
  assert.match(E.cleanLeadInfo({ ...good, service: 'x'.repeat(201) }) as string, /200/);
  assert.equal(E.cleanLeadInfo({ ...good, name: 123 }), 'Dữ liệu không hợp lệ.');
});

test('lead-edit: mã Thùng rác nhớ trạng thái cũ, vừa cột VARCHAR(32)', () => {
  const s = E.trashStatus('completed', 1798000000000);
  assert.equal(s, 'trash:completed:1798000000000');
  assert.ok(s.length <= 32);
  assert.deepEqual(E.parseTrash(s), { prev: 'completed', at: 1798000000000 });
  assert.equal(E.parseTrash('contacted'), null);
  assert.equal(E.trashStatus('lạ', 1).startsWith('trash:new:'), true);
  assert.ok(E.isTrashed(s) && !E.isTrashed('new') && !E.isTrashed(null));
});

test('lead-edit: nhật ký chỉ có tên trường, không có giá trị (SĐT / email)', () => {
  const before = { name: 'Nguyễn Văn An', phone: '0900000000', email: 'cu@example.com', business_type: '', service: '', message: '' };
  const after = E.cleanLeadInfo({ ...before, phone: '0935917677', email: 'moi@example.com' });
  assert.ok(typeof after !== 'string');
  const changed = E.changedFields(before, after);
  assert.deepEqual(changed, ['phone', 'email']);
  const detail = E.editLogDetail(changed);
  assert.equal(detail, 'sửa: điện thoại, email');
  assert.ok(!detail.includes('0935917677') && !detail.includes('@'));

  const src = fs.readFileSync(path.join(process.cwd(), 'app', 'api', 'admin', 'leads', 'route.ts'), 'utf8');
  for (const m of src.matchAll(/logAction\(([^;]*)\);/g)) {
    assert.ok(!/info\.|clean\.|\.phone|\.email|\.name\b|\.message/.test(m[1]), `nhật ký không được chứa thông tin khách: ${m[1]}`);
  }
  for (const code of ['them-khach-hang', 'sua-khach-hang', 'xoa-khach-hang', 'khoi-phuc-khach-hang', 'xoa-vinh-vien-khach-hang']) {
    assert.ok(src.includes(`'${code}'`), `API ghi nhật ký ${code}`);
    assert.ok(fs.readFileSync(path.join(process.cwd(), 'components', 'admin', 'SystemScreens.tsx'), 'utf8').includes(`'${code}':`), `nhãn tiếng Việt cho ${code}`);
  }
});

test('lead-edit: thêm nhập tay → sửa → xóa mềm (ẩn khỏi danh sách / số đếm / thông báo) → khôi phục → xóa vĩnh viễn', async () => {
  const info = E.cleanLeadInfo(good);
  assert.ok(typeof info !== 'string');
  const baseNew = await P.newLeadCount();

  // Thêm nhập tay, có người chăm sóc → "Đã phân công"
  const assigned = await D.createLeadManual(info, E.LEAD_MANUAL_SOURCE, 'Phạm Trang — CSKH');
  assert.equal(assigned.status, 'assigned');
  const lead = await D.createLeadManual({ ...info, phone: '0905111222' }, E.LEAD_MANUAL_SOURCE);
  assert.equal(lead.status, 'new');
  assert.equal(await P.newLeadCount(), baseNew + 1);
  assert.ok((await D.getLeads(100)).some(l => l.id === lead.id && l.source === E.LEAD_MANUAL_SOURCE));
  // Nhập tay không hiện thành thông báo "khách mới"
  assert.ok(!(await P.latestItems('u_test')).some(i => i.tag === `lead-${lead.id}` || i.tag === `lead-${assigned.id}`));

  // Sửa: chỉ đổi trường khác, trả về tên trường
  const edited = await D.updateLeadInfo(lead.id, { ...info, phone: '0905111222', service: 'Website' });
  assert.deepEqual(edited?.changed, ['service']);
  assert.equal((await D.getLead(lead.id))?.service, 'Website');
  assert.deepEqual((await D.updateLeadInfo(lead.id, { ...info, phone: '0905111222', service: 'Website' }))?.changed, []);

  // Đặt trạng thái để kiểm tra khôi phục đúng trạng thái cũ
  await D.saveLeadAssignment(lead.id, { status: 'contacted' });

  // Xóa mềm
  assert.equal(await D.trashLead(lead.id, 1798000000000), true);
  assert.equal(await D.trashLead(lead.id), false, 'đã ở Thùng rác thì không xóa lần nữa');
  assert.ok(!(await D.getLeads(100)).some(l => l.id === lead.id), 'ẩn khỏi danh sách thường');
  assert.equal(await D.getLead(lead.id), null);
  const inTrash = (await D.getLeads(100, { trash: true })).find(l => l.id === lead.id);
  assert.equal(inTrash?.status, 'contacted');
  assert.equal(inTrash?.deleted_at, 1798000000000);
  assert.ok(!(await D.getLeads(100, { trash: true })).some(l => l.id === assigned.id));
  // Trong Thùng rác: không sửa / phân công được, không bị đếm, không chặn khách gửi lại
  assert.equal(await D.updateLeadInfo(lead.id, info), null);
  assert.equal(await D.saveLeadAssignment(lead.id, { assigned_to: '' }), null);
  assert.equal(await D.getLeadAssignee(lead.id), null);
  assert.equal(await D.checkRecentDuplicateLead('0905111222'), false);

  // Xóa vĩnh viễn chỉ áp dụng cho yêu cầu đang ở Thùng rác
  assert.equal(await D.purgeLead(assigned.id), false, 'yêu cầu đang hoạt động không xóa vĩnh viễn được');
  assert.ok((await D.getLeads(100)).some(l => l.id === assigned.id));

  // Khôi phục về trạng thái cũ
  assert.equal(await D.restoreLead(lead.id), 'contacted');
  assert.equal(await D.restoreLead(lead.id), null);
  assert.equal((await D.getLead(lead.id))?.status, 'contacted');

  // Xóa vĩnh viễn: phải vào Thùng rác trước
  await D.trashLead(lead.id);
  assert.equal(await D.purgeLead(lead.id), true);
  assert.equal(await D.restoreLead(lead.id), null);
  assert.ok(!(await D.getLeads(100, { trash: true })).some(l => l.id === lead.id));
});

test('lead-edit: quyền — sửa / thêm / xóa mềm cần leads.write, xóa vĩnh viễn cần system.manage', () => {
  const src = fs.readFileSync(path.join(process.cwd(), 'app', 'api', 'admin', 'leads', 'route.ts'), 'utf8');
  assert.ok(src.includes("const PURGE_PERMISSION = 'system.manage'"));
  assert.ok(src.includes('requirePermission(req, PURGE_PERMISSION, true)'));
  for (const fn of ['POST', 'PATCH', 'DELETE']) {
    const body = src.split(`export async function ${fn}(`)[1] || '';
    assert.ok(body.slice(0, 200).includes("requirePermission(req, 'leads.write', true)"), `${fn} kiểm tra leads.write + CSRF`);
  }
  assert.ok(src.includes('MAX_BODY'), 'giới hạn kích thước dữ liệu gửi lên');
  // Kinh doanh: xử lý khách được nhưng không xóa vĩnh viễn được; Quản trị: được
  assert.ok(can('sales', 'leads.write') && !can('sales', 'system.manage'));
  assert.ok(can('admin', 'system.manage') && can('admin', 'leads.write'));
  assert.ok(!can('editor', 'leads.write'));
});

test('lead-edit: mọi câu SQL đọc bảng leads đều bỏ yêu cầu trong Thùng rác', () => {
  const files = ['lib/admin-push.ts', 'app/api/admin/campaigns/dashboard/route.ts'];
  for (const f of files) {
    const src = fs.readFileSync(path.join(process.cwd(), f), 'utf8');
    for (const m of src.matchAll(/FROM leads WHERE[^\n]*/g)) {
      assert.ok(/LEAD_ALIVE_SQL|status='new'/.test(m[0]), `${f}: ${m[0]}`);
    }
  }
});
