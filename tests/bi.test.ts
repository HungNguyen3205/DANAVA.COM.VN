import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluate, evaluateSet, formulaToText, parseFormula, FORMULA_MAX_LENGTH } from '../lib/bi-formula.ts';
import * as B from '../lib/bi.ts';

test('mô phỏng KPI: giả định mặc định ra đúng số kế hoạch', () => {
  const { values: v, errors } = B.simulate(B.DEFAULT_INPUTS);
  assert.deepEqual(errors, {});
  assert.equal(v.leads, 160);
  assert.equal(v.attendees, 112);
  assert.equal(v.trials, 56);
  assert.equal(v.contracts, 14);
  assert.equal(v.revenue, 140_000_000);
  assert.equal(v.cpl, 62_500);
  assert.equal(Math.round(v.costPerCustomer!), 714_286);
  assert.equal(v.conversion, 8.75);
  assert.equal(v.roas, 14);
});

test('mô phỏng: ngân sách 0 / không lead → chia 0 trả null, không lỗi', () => {
  const { values: v } = B.simulate({ ...B.DEFAULT_INPUTS, sessions: 0, budget: 0 });
  assert.equal(v.leads, 0);
  assert.equal(v.cpl, null);
  assert.equal(v.costPerCustomer, null);
  assert.equal(v.conversion, null);
  assert.equal(v.roas, null);
});

test('công thức: thứ tự phép tính, dấu âm, ngoặc, hàm', () => {
  const ev = (s: string, env: Record<string, number> = {}) => { const r = evaluate(s, env); assert.ok(r.ok, s); return r.value; };
  assert.equal(ev('2 + 3 * 4'), 14);
  assert.equal(ev('(2 + 3) * 4'), 20);
  assert.equal(ev('10 - 4 - 3'), 3);
  assert.equal(ev('100 / 10 / 2'), 5);
  assert.equal(ev('-2 * 3'), -6);
  assert.equal(ev('2 * -3'), -6);
  assert.equal(ev('--4'), 4);
  assert.equal(ev('max(1, a, 3) + min(5, 2)', { a: 7 }), 9);
  assert.equal(ev('round(2.5) + ceil(1.1) + floor(1.9)'), 6);
  assert.equal(ev('1 / 0'), null);
  assert.equal(ev('a / (b - b)', { a: 1, b: 2 }), null);
});

test('công thức: từ chối mọi thứ ngoài ngữ pháp cho phép', () => {
  const vars = ['a', 'b'];
  const bad = (s: string, code?: string) => { const p = parseFormula(s, vars); assert.equal(p.ok, false, s); if (code && !p.ok) assert.equal(p.error.code, code, s); };
  bad('constructor', 'unknown-var');
  bad('process', 'unknown-var');
  bad('__proto__', 'unknown-var');
  bad('a.b', 'bad-char');
  bad('a[0]', 'bad-char');
  bad('[1]', 'bad-char');
  bad('"x"', 'bad-char');
  bad("'x'", 'bad-char');
  bad('`x`', 'bad-char');
  bad('a = 1', 'bad-char');
  bad('a; b', 'bad-char');
  bad('constructor(1)', 'unknown-fn');
  bad('eval(1)', 'unknown-fn');
  bad('Function(1)', 'unknown-fn');
  bad('1.', 'bad-number');
  bad('1e5', 'bad-number');
  bad('', 'empty');
  bad('a +', 'syntax');
  bad('(a', 'syntax');
  bad('a b', 'syntax');
  bad('round(1, 2)', 'arity');
  bad('max()', 'arity');
  bad('min', 'syntax');
  bad('1+'.repeat(200) + '1', 'too-long');
  bad('a'.repeat(FORMULA_MAX_LENGTH + 1), 'too-long');
  bad('('.repeat(60) + '1' + ')'.repeat(60), 'too-deep');
  // Biến tên giống thuộc tính prototype không lọt qua môi trường
  const r = evaluate('toString + 1', { a: 1 });
  assert.equal(r.ok, false);
});

test('bộ công thức: phát hiện tham chiếu vòng', () => {
  const r = evaluateSet({ x: 'y + 1', y: 'x * 2', z: 'a * 2' }, { a: 3 });
  assert.equal(r.errors.x?.code, 'cycle');
  assert.equal(r.errors.y?.code, 'cycle');
  assert.equal(r.values.z, 6);
  assert.equal(r.values.x, null);
  assert.match(B.checkFormulas({ ...B.DEFAULT_FORMULAS, leads: 'attendees * 2' }) || '', /vòng/);
  assert.match(B.checkFormulas({ ...B.DEFAULT_FORMULAS, leads: 'sessions * process' }) || '', /process/);
  assert.equal(B.checkFormulas(B.DEFAULT_FORMULAS), null);
});

test('diễn giải công thức bằng lời', () => {
  const p = parseFormula('contracts / leads * 100', ['contracts', 'leads']);
  assert.ok(p.ok);
  assert.equal(formulaToText(p.ast, B.varLabel), 'Hợp đồng ký ÷ Lead (người đăng ký) × 100');
  const q = parseFormula('a / (b * c) - (d - e)', ['a', 'b', 'c', 'd', 'e']);
  assert.ok(q.ok);
  assert.equal(formulaToText(q.ast, x => x), 'a ÷ (b × c) − (d − e)');
});

test('kịch bản: làm sạch, giới hạn, nhân bản', () => {
  assert.equal(typeof B.cleanScenarios([]), 'string');
  assert.equal(typeof B.cleanScenarios([{ id: 'Bad Id', name: 'x', inputs: {} }]), 'string');
  assert.equal(typeof B.cleanScenarios([{ id: 'a', name: '', inputs: {} }]), 'string');
  assert.equal(typeof B.cleanScenarios([{ id: 'a', name: 'A' }, { id: 'a', name: 'B' }]), 'string');
  assert.equal(typeof B.cleanScenarios(Array.from({ length: 11 }, (_, i) => ({ id: `s${i}`, name: 'x' }))), 'string');
  const s = B.cleanScenarios([{ id: 'co-so', name: '  Cơ sở\u0000 ', inputs: { sessions: 9999, attendRate: 150, closeRate: -5, budget: '2000000', seats: 'abc', extra: 1 } }]);
  assert.ok(Array.isArray(s));
  assert.equal(s[0].name, 'Cơ sở');
  assert.equal(s[0].inputs.sessions, 1000);
  assert.equal(s[0].inputs.attendRate, 100);
  assert.equal(s[0].inputs.closeRate, 0);
  assert.equal(s[0].inputs.budget, 2_000_000);
  assert.equal(s[0].inputs.seats, 20);
  assert.ok(!('extra' in s[0].inputs));
  const d = B.duplicateScenario(s, 'co-so');
  assert.ok(Array.isArray(d));
  assert.equal(d.length, 2);
  assert.notEqual(d[1].id, 'co-so');
  assert.deepEqual(d[1].inputs, s[0].inputs);
});

test('kế hoạch: mặc định hợp lệ, công thức xấu bị chặn, tháng kiểm tra', () => {
  const def = B.defaultPlans(Date.UTC(2026, 11, 23));
  assert.equal(def.scenarios.length, 3);
  assert.deepEqual(def.scenarios.map(x => x.name), ['Thận trọng', 'Cơ sở', 'Tăng tốc']);
  assert.equal(def.months[0].month, '2026-12');
  assert.equal(def.months[1].month, '2027-01');
  const ok = B.cleanPlans(def);
  assert.equal(typeof ok, 'object');
  assert.equal(typeof B.cleanPlans({ ...def, formulas: { leads: 'sessions.constructor' } }), 'string');
  assert.equal(typeof B.cleanPlans({ ...def, formulas: { leads: 'x'.repeat(400) } }), 'string');
  assert.equal(typeof B.cleanPlans({ ...def, months: [{ month: '2026-13', scenarioId: 'co-so' }] }), 'string');
  assert.equal(typeof B.cleanPlans({ ...def, months: [{ month: '2026-01' }, { month: '2026-01' }] }), 'string');
  const p = B.cleanPlans({ ...def, months: [{ month: '2027-02', scenarioId: 'nope', manual: { spend: 5_000_000, views: -3, bogus: 1 } }], activeScenario: 'nope' });
  assert.ok(typeof p === 'object');
  assert.equal(p.months[0].scenarioId, 'than-trong');
  assert.deepEqual(p.months[0].manual, { spend: 5_000_000, views: 0 });
  assert.equal(p.activeScenario, 'than-trong');
  // Tầng lấy từ mô phỏng không nhận kế hoạch nhập tay
  const t = B.cleanPlans({ ...def, tiers: [{ key: 'leads', label: 'Lead', plan: 999 }, { key: 'views', label: '', plan: 5000 }] });
  assert.ok(typeof t === 'object');
  assert.equal(t.tiers.find(x => x.key === 'leads')!.plan, null);
  assert.equal(t.tiers.find(x => x.key === 'leads')!.label, 'Lead');
  assert.equal(t.tiers.find(x => x.key === 'views')!.plan, 5000);
  assert.equal(t.tiers.find(x => x.key === 'views')!.label, 'Lượt xem trang');
  assert.deepEqual(B.parsePlans('{hỏng').scenarios.length, 3);
});

test('phễu: kế hoạch từ mô phỏng, thực tế ưu tiên số thật, nhập tay chỉ lấp chỗ trống', () => {
  const { values } = B.simulate(B.DEFAULT_INPUTS);
  const cells = B.actualCells({ month: '2026-12', views: null, leads: 40, attendees: null, trials: null, contracts: 2, revenue: null }, { views: 900, leads: 999, renewals: 1 });
  assert.deepEqual(cells.leads, { value: 40, from: 'data' });
  assert.deepEqual(cells.views, { value: 900, from: 'manual' });
  assert.equal(cells.attendees, undefined);
  const rows = B.funnelRows(B.defaultPlans().tiers, values, cells);
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map(r => r.plan), [null, 160, 112, 56, 14, null]);
  assert.equal(rows[1].actual, 40);
  assert.equal(rows[5].actualFrom, 'manual');
  assert.equal(B.stepRate(160, 112), 0.7);
  assert.equal(B.stepRate(0, 5), null);
  assert.equal(B.completion(160, 40), 0.25);
});
