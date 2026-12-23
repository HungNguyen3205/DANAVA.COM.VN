import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../lib/bi-costs.ts';
import { actualCells, spendSourceLabel, type MonthActual } from '../lib/bi.ts';

const NOW = Date.UTC(2026, 11, 24, 3); // 24/12/2026
const opts = { now: NOW, campaignIds: new Set(['cmp_a']) };
const e = (id: string, date: string, channel: C.CostChannel, amount: number, campaignId = ''): C.CostEntry => ({ id: `c_${id.padStart(16, '0')}`, date, channel, campaignId, amount, note: '', at: 1, by: 'A' });

test('kiểm tra khoản chi: hợp lệ → làm sạch', () => {
  const r = C.cleanCostInput({ date: '2026-12-05', channel: 'facebook', campaignId: 'cmp_a', amount: 1_500_000, note: '  quảng cáo\nwebinar  ' }, opts);
  assert.deepEqual(r, { date: '2026-12-05', channel: 'facebook', campaignId: 'cmp_a', amount: 1_500_000, note: 'quảng cáo webinar' });
  assert.equal(typeof C.cleanCostInput({ date: '2026-11', channel: 'other', amount: '200000' }, opts), 'object');
});

test('kiểm tra khoản chi: từ chối dữ liệu sai', () => {
  const bad = (v: Record<string, unknown>) => assert.equal(typeof C.cleanCostInput({ date: '2026-12-01', channel: 'zalo', amount: 1, ...v }, opts), 'string');
  bad({ date: '2026-02-30' });
  bad({ date: '2026-13' });
  bad({ date: '2019-12-01' });
  bad({ date: '2028-01-01' }); // quá 12 tháng tới
  bad({ channel: 'instagram' });
  bad({ amount: -1 });
  bad({ amount: 1.5 });
  bad({ amount: 'abc' });
  bad({ amount: C.COST_LIMITS.amountMax + 1 });
  bad({ campaignId: 'cmp_khong_co' });
  bad({ note: 'x'.repeat(C.COST_LIMITS.note + 1) });
  assert.equal(C.validCostDate('2028-02-29'), true);
  assert.equal(C.validCostDate('2027-02-29'), false);
});

test('lưu theo tháng: giới hạn số khoản và dung lượng; đọc bỏ qua khoản hỏng', () => {
  const many = Array.from({ length: C.COST_LIMITS.perMonth + 1 }, (_, i) => e(String(i + 1), '2026-12-01', 'google', 1));
  assert.equal(typeof C.serializeCostMonth(many), 'object');
  const fat = Array.from({ length: 150 }, (_, i) => ({ ...e(String(i + 1), '2026-12-01', 'google', 1), note: 'ữ'.repeat(200) }));
  assert.equal(typeof C.serializeCostMonth(fat), 'object');
  const ok = C.serializeCostMonth([e('1', '2026-12-01', 'google', 5), e('2', '2026-12-03', 'zalo', 7)]);
  assert.equal(typeof ok, 'string');
  const back = C.parseCostMonth(ok as string, '2026-12');
  assert.deepEqual(back.map(x => x.date), ['2026-12-03', '2026-12-01']);
  const raw = JSON.stringify({ entries: [e('1', '2026-12-01', 'google', 5), { ...e('2', '2026-11-01', 'google', 5) }, { ...e('3', '2026-12-01', 'google', 5), amount: -3 }, e('1', '2026-12-02', 'zalo', 1)] });
  assert.deepEqual(C.parseCostMonth(raw, '2026-12').map(x => x.id), [e('1', '', 'google', 0).id]);
  assert.deepEqual(C.parseCostMonth('{hỏng', '2026-12'), []);
});

test('tổng hợp theo tháng, kênh, chiến dịch', () => {
  const list = [e('1', '2026-11-02', 'facebook', 1000, 'cmp_a'), e('2', '2026-11', 'google', 500), e('3', '2026-12-01', 'facebook', 200, 'cmp_a'), e('4', '2026-12-09', 'tiktok', 0)];
  assert.deepEqual(C.monthlyCostTotals(list), { '2026-11': 1500, '2026-12': 200 });
  const s = C.summarizeCosts(list, new Set(['2026-11']));
  assert.equal(s.total, 1500);
  assert.equal(s.count, 2);
  assert.equal(s.byChannel.facebook, 1000);
  assert.equal(s.byChannel.google, 500);
  assert.equal(s.byChannel.zalo, 0);
  assert.deepEqual(s.byCampaign, { cmp_a: 1000, '': 500 });
  const by = C.costsByMonth(list);
  assert.deepEqual(by.map(x => [x.month, x.total, x.count]), [['2026-11', 1500, 2], ['2026-12', 200, 2]]);
  assert.equal(C.summarizeCosts(list).total, 1700);
});

test('chi phí QC thực tế: sổ chi phí ưu tiên, ô nhập tay là dự phòng', () => {
  const m = (month: string): MonthActual => ({ month, views: null, leads: 10, attendees: null, trials: null, contracts: null, revenue: null });
  const rows = C.withLedgerSpend([m('2026-11'), m('2026-12')], { '2026-11': 1500, '2026-12': 0 });
  assert.equal(rows[0].spend, 1500);
  const a = actualCells(rows[0], { spend: 999 });
  assert.deepEqual(a.spend, { value: 1500, from: 'ledger' });
  assert.equal(spendSourceLabel(a.spend), 'sổ chi phí');
  assert.deepEqual(actualCells(rows[1], {}).spend, { value: 0, from: 'ledger' }); // có khoản 0đ vẫn là số trong sổ
  const none = C.withLedgerSpend([m('2026-10')], { '2026-11': 1 })[0];
  assert.equal(none.spend, null);
  const b = actualCells(none, { spend: 999 });
  assert.deepEqual(b.spend, { value: 999, from: 'manual' });
  assert.equal(spendSourceLabel(b.spend), 'nhập tay');
  assert.equal(actualCells(m('2026-10'), {}).spend, undefined);
  assert.equal(spendSourceLabel(undefined), null);
  assert.deepEqual(actualCells(m('2026-10'), {}).leads, { value: 10, from: 'data' });
});

test('tỷ lệ: chỉ tính khi mẫu số là số thật khác 0', () => {
  const r = C.costRatios(1_000_000, { leads: 20, attendees: 0, trials: null, contracts: 4, revenue: 40_000_000 });
  assert.equal(r.cpl, 50_000);
  assert.equal(r.perAttendee, null);
  assert.equal(r.perTrial, null);
  assert.equal(r.cpa, 250_000);
  assert.equal(r.roas, 40);
  assert.equal(C.costRatios(0, { revenue: 5 }).roas, null);
  assert.equal(C.costRatios(null, { leads: 5 }).cpl, null);
  const rows = [{ month: '2026-11', leads: 5, attendees: null }, { month: '2026-12', leads: 7, attendees: 3 }];
  assert.equal(C.sumActual(rows, 'leads', ['2026-11', '2026-12']), 12);
  assert.equal(C.sumActual(rows, 'attendees', ['2026-11', '2026-12']), null);
  assert.equal(C.sumActual(rows, 'leads', ['2026-10', '2026-11']), null);
  assert.equal(C.sumActual(rows, 'leads', []), null);
});

test('tháng gần nhất theo giờ Việt Nam', () => {
  assert.deepEqual(C.lastMonths(NOW, 3), ['2026-10', '2026-11', '2026-12']);
  assert.equal(C.vnMonth(Date.UTC(2026, 11, 31, 18)), '2027-01');
  assert.equal(C.addMonths('2026-12', 1), '2027-01');
  assert.equal(C.addMonths('2026-01', -1), '2025-12');
});
