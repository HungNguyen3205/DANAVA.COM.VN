import test from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../lib/bi.ts';
import * as X from '../lib/bi-export.ts';

const parseLine = (line: string) => {
  const out: string[] = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out;
};

test('csvCell: số để nguyên, chữ bọc ngoặc khi cần, chặn công thức Excel', () => {
  assert.equal(X.csvCell(140000000), '140000000');
  assert.equal(X.csvCell(0.123456789), '0.1235');
  assert.equal(X.csvCell(null), '');
  assert.equal(X.csvCell(NaN), '');
  assert.equal(X.csvCell('Đăng ký'), 'Đăng ký');
  assert.equal(X.csvCell('a, b'), '"a, b"');
  assert.equal(X.csvCell('nói "có"'), '"nói ""có"""');
  assert.equal(X.csvCell('dòng 1\ndòng 2'), '"dòng 1\ndòng 2"');
  assert.equal(X.csvCell('=HYPERLINK("x")'), `"'=HYPERLINK(""x"")"`);
  assert.equal(X.csvCell('-1+2'), "'-1+2");
  assert.equal(X.csvCell('@SUM'), "'@SUM");
});

test('toCsv: có BOM, phân cách dấu phẩy, xuống dòng CRLF', () => {
  const csv = X.toCsv({ title: 't', columns: [{ label: 'A', kind: 'text' }, { label: 'B', kind: 'num' }], rows: [{ cells: ['x', 1] }, { cells: ['y', null] }] });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.equal(csv.slice(1), 'A,B\r\nx,1\r\ny,\r\n');
});

test('exportFileName theo ngày địa phương', () => {
  const d = new Date(2026, 0, 5, 23, 59);
  assert.equal(X.exportFileName('kpi', 'csv', d), 'danava-kpi-2026-01-05.csv');
  assert.equal(X.exportFileName('ke-hoach', 'csv', d), 'danava-ke-hoach-2026-01-05.csv');
});

test('simulatorTable: giả định + kết quả, số thô, lỗi công thức ghi rõ', () => {
  const t = X.simulatorTable('Cơ sở', B.DEFAULT_INPUTS, B.DEFAULT_FORMULAS);
  assert.equal(t.rows.length, B.INPUT_KEYS.length + B.OUTPUT_KEYS.length);
  const rev = t.rows.find(r => r.cells[1] === B.BI_OUTPUTS.revenue.label)!;
  assert.deepEqual(rev.cells, ['Kết quả', B.BI_OUTPUTS.revenue.label, 140_000_000, 'đ', 'contracts * revenuePerContract']);
  const csv = X.toCsv(t).slice(1).split('\r\n');
  assert.deepEqual(parseLine(csv[0]), ['Nhóm', 'Chỉ số', 'Giá trị', 'Đơn vị', 'Công thức']);
  assert.ok(csv.includes(`Kết quả,${B.BI_OUTPUTS.leads.label},160,người,sessions * seats`));

  const bad = X.simulatorTable('x', B.DEFAULT_INPUTS, { ...B.DEFAULT_FORMULAS, cpl: 'budget / (' });
  const cpl = bad.rows.find(r => r.cells[1] === B.BI_OUTPUTS.cpl.label)!;
  assert.equal(cpl.cells[2], null);
  assert.match(String(cpl.cells[4]), /^Lỗi công thức/);
});

test('plannerTable: kế hoạch, thực tế (hệ thống / nhập tay), % đạt, dòng Tổng', () => {
  const plans = B.defaultPlans(Date.UTC(2026, 11, 10));
  plans.months = [
    { month: '2026-12', scenarioId: 'co-so', manual: { contracts: 3, spend: 5_000_000 } },
    { month: '2027-01', scenarioId: 'co-so', manual: {} }
  ];
  const actuals: B.BiActuals = {
    months: [{ month: '2026-12', views: null, leads: 80, attendees: 56, trials: null, contracts: null, revenue: null }, { month: '2027-01', views: null, leads: 40, attendees: null, trials: null, contracts: null, revenue: null }],
    campaigns: [], notes: []
  };
  const t = X.plannerTable(plans, actuals);
  const col = (label: string) => t.columns.findIndex(c => c.label === label);
  assert.equal(t.rows.length, 3);
  const [dec, jan, total] = t.rows;
  assert.equal(dec.cells[0], 'Tháng 12/2026');
  assert.equal(dec.cells[1], 'Cơ sở');
  assert.equal(dec.cells[col('Đăng ký – kế hoạch')], 160);
  assert.equal(dec.cells[col('Đăng ký – thực tế')], 80);
  assert.equal(dec.cells[col('Đăng ký – nguồn thực tế')], X.SOURCE_DATA);
  assert.equal(dec.cells[col('Đăng ký – % đạt')], 50);
  assert.equal(dec.cells[col('Hợp đồng – thực tế')], 3);
  assert.equal(dec.cells[col('Hợp đồng – nguồn thực tế')], X.SOURCE_MANUAL);
  assert.equal(dec.tags?.[col('Hợp đồng – thực tế')], X.TAG_MANUAL);
  assert.equal(dec.cells[col('Dùng thử – thực tế')], null, 'chưa có dữ liệu → trống, không phải 0');
  assert.equal(dec.cells[col('Dùng thử – % đạt')], null);
  assert.equal(dec.cells[col('Chi phí quảng cáo (đ) – thực tế')], 5_000_000);
  assert.equal(dec.cells[col('Chi phí quảng cáo – nguồn')], X.SOURCE_MANUAL);
  assert.equal(dec.tags?.[col('Chi phí quảng cáo (đ) – thực tế')], X.TAG_MANUAL);
  assert.equal(jan.cells[col('Chi phí quảng cáo (đ) – thực tế')], null);
  assert.equal(total.total, true);
  assert.equal(total.cells[0], 'Tổng');
  assert.equal(total.cells[col('Đăng ký – kế hoạch')], 320);
  assert.equal(total.cells[col('Đăng ký – thực tế')], 120);
  assert.equal(total.cells[col('Đăng ký – % đạt')], 37.5);
  assert.equal(total.cells[col('Hợp đồng – nguồn thực tế')], X.SOURCE_MANUAL);
  assert.equal(total.cells[col('Tham dự – thực tế')], 56);
  assert.equal(total.cells[col('Đăng ký – nguồn thực tế')], X.SOURCE_DATA);
  assert.equal(total.cells[col('Chi phí quảng cáo (đ) – thực tế')], 5_000_000);

  const csv = X.toCsv(t).slice(1).split('\r\n').filter(Boolean);
  assert.equal(csv.length, 4);
  for (const line of csv) assert.equal(parseLine(line).length, t.columns.length);
});

test('sourceLabel: số sổ chi phí là thực tế, không gắn nhập tay', () => {
  assert.equal(X.sourceLabel('ledger'), X.SOURCE_LEDGER);
  assert.equal(X.sourceLabel('data'), X.SOURCE_DATA);
  assert.equal(X.sourceLabel('manual'), X.SOURCE_MANUAL);
});

test('plannerTable: không có tháng → không có dòng Tổng', () => {
  const plans = B.defaultPlans(); plans.months = [];
  assert.equal(X.plannerTable(plans, { months: [], campaigns: [], notes: [] }).rows.length, 0);
});

test('toPrintHtml: thoát HTML, không script, ẩn cột chỉ dành cho CSV, gắn nhãn nhập tay', () => {
  const html = X.toPrintHtml({
    title: 'A <b>', subtitle: 'K "x"',
    columns: [{ label: 'Tên', kind: 'text' }, { label: 'Số', kind: 'num' }, { label: 'Nguồn', kind: 'text', print: false }, { label: '%', kind: 'pct' }],
    rows: [{ cells: ['<script>alert(1)</script>', 1234567, 'nhập tay', 37.5], tags: { 1: 'nhập tay' } }, { cells: ['Tổng', null, '', null], total: true }]
  }, new Date(2026, 11, 24));
  assert.ok(!/<script/i.test(html));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(html.includes('A &lt;b&gt;'));
  assert.ok(!html.includes('>Nguồn<'));
  assert.ok(html.includes('1.234.567 <small>nhập tay</small>'));
  assert.ok(html.includes('37,5%'));
  assert.ok(html.includes('<td class="n">—</td>'));
  assert.ok(html.includes('class="t"'));
  assert.ok(html.includes('24/12/2026'));
});
