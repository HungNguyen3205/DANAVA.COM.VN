import test from 'node:test';
import assert from 'node:assert/strict';
import { addMonths, cleanCustomer, daysTo, dueText, emptyCustomer, emptyItem, itemState, renewEnd, stampNotes, summarize, today, type CrmItem } from '../lib/crm.ts';

// 16/12/2026 10:00 giờ Việt Nam
const NOW = Date.parse('2026-12-16T10:00:00+07:00');
const item = (p: Partial<CrmItem>): CrmItem => ({ ...emptyItem(), name: 'DANAVA Studio', start: '2026-01-01', ...p });

test('addMonths: cộng tháng, giữ ngày cuối tháng hợp lệ', () => {
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(addMonths('2028-01-31', 1), '2028-02-29');
  assert.equal(addMonths('2026-12-16', 12), '2027-12-16');
  assert.equal(addMonths('2026-11-30', 3), '2027-02-28');
});

test('daysTo / dueText theo giờ Việt Nam', () => {
  assert.equal(today(NOW), '2026-12-16');
  assert.equal(daysTo('2026-12-16', NOW), 0);
  assert.equal(daysTo('2026-12-17', NOW), 1);
  assert.equal(daysTo('2026-12-15', NOW), -1);
  assert.equal(dueText('2026-12-16', NOW), 'Hết hạn hôm nay');
  assert.equal(dueText('2027-01-15', NOW), 'Còn 30 ngày');
  assert.equal(dueText('2026-12-10', NOW), 'Quá hạn 6 ngày');
  assert.equal(dueText('', NOW), 'Không thời hạn');
});

test('itemState: đang dùng / sắp hết hạn (≤ 30 ngày) / hết hạn / không thời hạn / đã ngừng', () => {
  assert.equal(itemState(item({ end: '2027-06-01' }), NOW), 'active');
  assert.equal(itemState(item({ end: '2027-01-15' }), NOW), 'soon');
  assert.equal(itemState(item({ end: '2026-12-16' }), NOW), 'soon');
  assert.equal(itemState(item({ end: '2026-12-15' }), NOW), 'expired');
  assert.equal(itemState(item({ end: '' }), NOW), 'forever');
  assert.equal(itemState(item({ end: '2026-12-15', stopped: true }), NOW), 'stopped');
});

test('renewEnd: gia hạn đúng một chu kỳ tính từ ngày hết hạn cũ', () => {
  assert.equal(renewEnd(item({ end: '2026-12-20', cycle: 'year' })), '2027-12-20');
  assert.equal(renewEnd(item({ end: '2026-12-20', cycle: 'month' })), '2027-01-20');
  assert.equal(renewEnd(item({ end: '2026-12-20', cycle: 'quarter' })), '2027-03-20');
});

test('summarize: trạng thái khách, hạn gần nhất, giá trị và công nợ hợp đồng', () => {
  const s = summarize({
    items: [item({ name: 'Website', end: '2027-08-01' }), item({ name: 'Tên miền', end: '2027-01-05' }), item({ name: 'Hosting', end: '2026-10-01', stopped: true })],
    contracts: [
      { id: 'hd_aaaaaaaa', number: '01', title: '', status: 'signed', signed: '', start: '', end: '', value: 20_000_000, paid: 15_000_000, link: '', files: [], note: '' },
      { id: 'hd_bbbbbbbb', number: '02', title: '', status: 'drafting', signed: '', start: '', end: '', value: 9_000_000, paid: 0, link: '', files: [], note: '' }
    ]
  }, NOW);
  assert.equal(s.state, 'soon');
  assert.equal(s.next?.name, 'Tên miền');
  assert.deepEqual(s.using.map(i => i.name), ['Website', 'Tên miền']);
  assert.equal(s.contractValue, 20_000_000); // hợp đồng đang soạn không tính
  assert.equal(s.owed, 5_000_000);
  assert.equal(summarize({ items: [item({ end: '2026-12-01' }), item({ end: '2027-01-01' })], contracts: [] }, NOW).state, 'expired');
  assert.equal(summarize({ items: [], contracts: [] }, NOW).state, 'none');
  assert.equal(summarize({ items: [item({ stopped: true })], contracts: [] }, NOW).state, 'stopped');
});

test('cleanCustomer: bắt buộc tên, kiểm tra SĐT / email / MST, ngày hết hạn sau ngày bắt đầu', () => {
  assert.equal(cleanCustomer({ name: '  ' }), 'Nhập tên khách hàng.');
  assert.equal(cleanCustomer({ name: 'A', phone: 'abc' }), 'Số điện thoại chưa đúng.');
  assert.equal(cleanCustomer({ name: 'A', email: 'x@' }), 'Email chưa đúng.');
  assert.equal(cleanCustomer({ name: 'A', taxCode: '12' }), 'Mã số thuế gồm 10 hoặc 13 chữ số.');
  assert.match(String(cleanCustomer({ name: 'A', items: [{ name: 'Web', start: '2027-01-01', end: '2026-01-01' }] })), /ngày hết hạn trước ngày bắt đầu/);
  assert.equal(cleanCustomer({ name: 'A', items: [{ name: '' }] }), 'Nhập tên sản phẩm / dịch vụ.');
  assert.equal(cleanCustomer({ name: 'A', contracts: [{}] }), 'Hợp đồng cần số hợp đồng hoặc tên hợp đồng.');
});

test('cleanCustomer: làm sạch, bỏ liên kết hợp đồng không tồn tại, file và link sai bị từ chối', () => {
  const v = cleanCustomer({
    name: ' Công ty ABC ', kind: 'company', email: 'Info@ABC.vn', phone: '0905 123 456', price: 'x',
    contracts: [{ id: 'hd_aaaaaaaa', number: '01/2026', value: 1000.4, paid: -5, status: 'lạ' }],
    items: [
      { id: 'it_aaaaaaaa', name: 'Website', contractId: 'hd_aaaaaaaa', cycle: 'year', end: '2027-02-30x' },
      { id: 'it_aaaaaaaa', name: 'Hosting', contractId: 'hd_khong_co', cycle: 'tuần' }
    ],
    notes: [{ text: '  ' }, { id: 'nt_aaaaaaaa', text: 'Đã gọi', by: 'A', at: 5 }]
  });
  assert.ok(typeof v !== 'string');
  assert.equal(v.name, 'Công ty ABC');
  assert.equal(v.email, 'info@abc.vn');
  assert.equal(v.contracts[0].value, 1000);
  assert.equal(v.contracts[0].paid, 0);
  assert.equal(v.contracts[0].status, 'signed');
  assert.equal(v.items[0].contractId, 'hd_aaaaaaaa');
  assert.equal(v.items[0].end, '');
  assert.notEqual(v.items[1].id, v.items[0].id, 'mã trùng được đổi');
  assert.equal(v.items[1].contractId, '');
  assert.equal(v.items[1].cycle, 'year');
  assert.equal(v.notes.length, 1);
  assert.equal(cleanCustomer({ name: 'A', contracts: [{ number: '1', files: [{ id: '../../etc/passwd', name: 'x' }] }] }), 'File đính kèm không hợp lệ.');
  assert.equal(cleanCustomer({ name: 'A', contracts: [{ number: '1', link: 'javascript:alert(1)' }] }), 'Link hợp đồng chưa đúng.');
});

test('stampNotes: ghi chú mới mang tên người lưu; ghi chú cũ không bị sửa trộm', () => {
  const before = [{ id: 'nt_old00001', at: 100, by: 'Lan', text: 'Gốc' }];
  const next = stampNotes([
    { id: 'nt_new00001', at: 1, by: 'Giả mạo', text: 'Mới' },
    { id: 'nt_old00001', at: 999, by: 'Giả mạo', text: 'Sửa trộm' }
  ], before, 'Hưng', NOW);
  assert.deepEqual(next[0], { id: 'nt_new00001', at: NOW, by: 'Hưng', text: 'Mới' });
  assert.deepEqual(next[1], before[0]);
});

test('khách gửi form: so khớp số điện thoại mọi kiểu viết, ghi chú nhật ký gọn', async () => {
  const { phoneKey, leadNote } = await import('../lib/crm.ts');
  assert.equal(phoneKey('0905 111 222'), '0905111222');
  assert.equal(phoneKey('+84 905.111.222'), '0905111222');
  assert.equal(phoneKey('84905111222'), '0905111222');
  const n = leadNote({ service: 'DANAVA Studio', source: '/giai-phap/danava-studio/', message: 'Tôi cần báo giá ' + 'x'.repeat(3000) });
  assert.match(n, /^Khách gửi yêu cầu trên website · Dịch vụ: DANAVA Studio · Trang: \/giai-phap\/danava-studio\/\nTôi cần báo giá/);
  assert.ok(n.length < 2000 && n.endsWith('…'));
});

test('nhắc gia hạn: mốc 30 / 7 / 1 ngày, mỗi mốc một lần, gia hạn xong tính lại', async () => {
  const { remindStage, dueReminders } = await import('../lib/crm.ts');
  const at = (end: string, reminded = '') => item({ end, reminded });
  assert.equal(remindStage(at('2027-02-20'), NOW), null, 'còn 65 ngày: chưa nhắc');
  assert.equal(remindStage(at('2027-01-15'), NOW), 30);
  assert.equal(remindStage(at('2027-01-15', '2027-01-15|30'), NOW), null, 'đã nhắc mốc 30');
  assert.equal(remindStage(at('2026-12-21', '2026-12-21|30'), NOW), 7, 'tới mốc 7');
  assert.equal(remindStage(at('2026-12-20'), NOW), 7, 'chạy trễ: chỉ gửi mốc gấp nhất, không gửi dồn');
  assert.equal(remindStage(at('2026-12-17', '2026-12-17|7'), NOW), 1);
  assert.equal(remindStage(at('2026-12-16', '2026-12-16|1'), NOW), null);
  assert.equal(remindStage(at('2026-12-15'), NOW), null, 'đã quá hạn: không tự nhắc');
  assert.equal(remindStage(at('2027-01-10', '2026-01-10|1'), NOW), 30, 'đã gia hạn (ngày hết hạn đổi) → tính lại');
  assert.equal(remindStage(item({ end: '2027-01-10', stopped: true }), NOW), null);
  const c = (p: object) => ({ ...emptyCustomer(), id: 'crm_0000000000000001', createdAt: 0, updatedAt: 0, updatedBy: '', name: 'A', email: 'a@b.vn', ...p });
  const list = [c({ items: [at('2027-01-10')] }), c({ noRemind: true, items: [at('2027-01-10')] }), c({ items: [at('2027-06-10')] })];
  assert.equal(dueReminders(list as never, NOW).length, 1, 'bỏ khách tắt nhắc và khách còn xa hạn');
});

test('email nhắc gia hạn: tiêu đề, ngày, phí gia hạn, liên hệ chính thức, chống chèn HTML', async () => {
  const { composeReminder } = await import('../lib/crm-remind.ts');
  const m = composeReminder({ name: 'Công ty <b>ABC</b>', email: 'a@b.vn', kind: 'company', owner: 'Hưng' },
    [item({ name: 'Tên miền', plan: 'abc.vn', price: 450000, cycle: 'year', end: '2026-12-23' })], NOW);
  assert.equal(m.subject, '[DANAVA] Nhắc gia hạn: Tên miền (abc.vn) hết hạn ngày 23/12/2026');
  assert.match(m.text, /Kính gửi Quý khách Công ty <b>ABC<\/b>,/);
  assert.match(m.text, /hết hạn ngày 23\/12\/2026 \(còn 7 ngày\)\. Phí gia hạn: 450\.000 đ\/năm\./);
  assert.match(m.text, /Người phụ trách: Hưng/);
  assert.match(m.text, /Hotline: 0935 91 76 77/);
  assert.ok(!m.html.includes('<b>ABC</b>') && m.html.includes('&lt;b&gt;ABC&lt;/b&gt;'));
  const two = composeReminder({ name: 'B', email: 'b@b.vn', kind: 'person', owner: '' }, [item({ end: '2026-12-10' }), item({ name: 'Hosting', end: '2026-12-01' })], NOW);
  assert.equal(two.subject, '[DANAVA] Nhắc gia hạn: 2 dịch vụ đã hết hạn');
  assert.match(two.text, /đã hết hạn từ ngày 10\/12\/2026/);
});
