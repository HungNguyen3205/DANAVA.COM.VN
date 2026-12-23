import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDashboard, buckets, campaignOfPath, campaignOfSource, phoneKey, rangeStart, rate, utmCampaign, vnDay, type DashboardInput } from '../lib/campaign-dashboard.ts';

const NOW = Date.parse('2026-12-24T05:00:00Z'); // 12h giờ Việt Nam
const D = 86_400_000;
const utm = (slug: string) => JSON.stringify({ campaign: slug, source: 'facebook' });

const base = (): DashboardInput => ({
  campaigns: [
    { id: 'cp_a', slug: 'webinar-a', name: 'Webinar A', status: 'active', publishedAt: NOW - 20 * D },
    { id: 'cp_b', slug: 'tu-van-b', name: 'Tư vấn B', status: 'paused', publishedAt: NOW - 40 * D },
    { id: 'cp_c', slug: 'nhap-c', name: 'Nháp C', status: 'draft', publishedAt: null }
  ],
  visits: [
    { path: '/campaign/webinar-a/', started: NOW - 1 * D },
    { path: '/campaign/webinar-a/?utm_source=fb', started: NOW - 1 * D },
    { path: '/campaign/webinar-a', started: NOW - 2 * D },
    { path: '/campaign/tu-van-b/', started: NOW - 3 * D },
    { path: '/campaign/da-xoa/', started: NOW - 3 * D }, // chiến dịch không còn: bỏ qua
    { path: '/campaign/webinar-ab/', started: NOW - 3 * D }, // khác slug
    { path: '/campaign/webinar-a/', started: NOW - 45 * D } // ngoài 30 ngày
  ],
  regs: [
    { createdAt: NOW - 1 * D, status: 'attended', utm: utm('webinar-a'), crmId: 'c1', phone: '0905 111 222' },
    { createdAt: NOW - 1 * D, status: 'registered', utm: utm('webinar-a'), crmId: null, phone: '+84905111222' }, // cùng người, buổi khác
    { createdAt: NOW - 2 * D, status: 'no_show', utm: utm('webinar-a'), crmId: 'c2', phone: '0912000333' },
    { createdAt: NOW - 2 * D, status: 'registered', utm: null, crmId: null, phone: '0999000999' }, // không từ chiến dịch
    { createdAt: NOW - 50 * D, status: 'attended', utm: utm('webinar-a'), crmId: null, phone: '0988777666' } // ngoài khoảng
  ],
  leads: [
    { source: 'campaign:tu-van-b', phone: '0933444555', createdAt: NOW - 3 * D },
    { source: 'campaign:tu-van-b', phone: '0933 444 555', createdAt: NOW - 2 * D }, // gửi lại
    { source: 'campaign:webinar-a', phone: '0912000333', createdAt: NOW - 2 * D }, // đã đăng ký webinar
    { source: 'lp:khac', phone: '0911', createdAt: NOW - 2 * D }
  ],
  crm: [
    { id: 'c1', phone: '0905111222', stage: 'chot' },
    { id: 'c2', phone: '0912000333', stage: 'moi' },
    { id: 'c3', phone: '0933444555', stage: 'tu-van' }
  ],
  from: rangeStart('30', NOW),
  now: NOW,
  range: '30'
});

test('hàm phụ: số điện thoại, utm, đường dẫn, nguồn lead, tỷ lệ', () => {
  assert.equal(phoneKey('0905 111 222'), phoneKey('+84 905 111 222'));
  assert.equal(phoneKey(''), '');
  assert.equal(utmCampaign(utm('x-y')), 'x-y');
  assert.equal(utmCampaign('{hỏng'), '');
  assert.equal(campaignOfPath('/campaign/abc/'), 'abc');
  assert.equal(campaignOfPath('/campaign/abc?x=1'), 'abc');
  assert.equal(campaignOfPath('/campaigns/abc/'), '');
  assert.equal(campaignOfSource('campaign:abc'), 'abc');
  assert.equal(campaignOfSource('lp:abc'), '');
  assert.equal(rate(1, 0), null);
  assert.equal(rate(null, 4), null);
  assert.equal(rate(1, 4), 0.25);
});

test('khoảng thời gian và mốc biểu đồ theo giờ Việt Nam', () => {
  assert.equal(vnDay(rangeStart('7', NOW)), '2026-12-18');
  assert.equal(rangeStart('all', NOW), 0);
  assert.equal(buckets(rangeStart('7', NOW), NOW, 'day').length, 7);
  assert.equal(buckets(rangeStart('30', NOW), NOW, 'day').length, 30);
  assert.deepEqual(buckets(Date.parse('2026-10-15T00:00:00Z'), NOW, 'month').map(b => b.key), ['2026-10', '2026-11', '2026-12']);
});

test('gộp số từng chiến dịch: lượt xem, đăng ký (người khác nhau), tham dự, lead, CRM, tỷ lệ', () => {
  const d = buildDashboard(base());
  const a = d.campaigns.find(c => c.slug === 'webinar-a')!;
  assert.equal(a.views, 3);
  assert.equal(a.registrations, 2);
  assert.equal(a.attended, 1);
  assert.equal(a.leads, 1);
  assert.equal(a.contacts, 2); // lead trùng người đã đăng ký
  assert.deepEqual(a.crm, { linked: 2, contacted: 1, won: 1 });
  assert.equal(a.conversion, 2 / 3);
  assert.equal(a.attendRate, 0.5);
  assert.equal(a.winRate, 0.5);

  const b = d.campaigns.find(c => c.slug === 'tu-van-b')!;
  assert.equal(b.views, 1);
  assert.equal(b.registrations, 0);
  assert.equal(b.attended, null); // chưa điểm danh ai → chưa có dữ liệu
  assert.equal(b.attendRate, null);
  assert.equal(b.leads, 1);
  assert.deepEqual(b.crm, { linked: 1, contacted: 1, won: 0 });

  const c = d.campaigns.find(x => x.slug === 'nhap-c')!;
  assert.equal(c.views, 0);
  assert.equal(c.conversion, null); // mẫu số 0
  assert.equal(c.crm, null);

  assert.deepEqual(d.campaigns.map(x => x.slug), ['webinar-a', 'tu-van-b', 'nhap-c']); // xếp theo đăng ký
  assert.equal(d.totals.campaigns, 3);
  assert.equal(d.totals.active, 1);
  assert.equal(d.totals.views, 4);
  assert.equal(d.totals.registrations, 2);
  assert.equal(d.totals.contacts, 3);
  assert.equal(JSON.stringify(d).includes('0905'), false, 'không trả số điện thoại');
});

test('biểu đồ theo ngày cộng đúng lượt xem và đăng ký', () => {
  const d = buildDashboard(base());
  assert.equal(d.bucket, 'day');
  assert.equal(d.series.length, 30);
  const sum = (k: 'views' | 'registrations') => d.series.reduce((s, p) => s + (p[k] || 0), 0);
  assert.equal(sum('views'), 4);
  assert.equal(sum('registrations'), 2);
  const y = d.series.find(p => p.key === vnDay(NOW - D))!;
  assert.equal(y.views, 2);
  assert.equal(y.registrations, 1);
});

test('toàn bộ: gộp theo tháng từ dữ liệu sớm nhất', () => {
  const x = base();
  const d = buildDashboard({ ...x, range: 'all', from: 0 });
  assert.equal(d.bucket, 'month');
  assert.equal(d.series[0].key, '2026-11');
  assert.equal(d.campaigns.find(c => c.slug === 'webinar-a')!.registrations, 3);
});

test('bảng không đọc được → null (chưa có dữ liệu), không phải 0', () => {
  const d = buildDashboard({ ...base(), visits: null, regs: null, leads: null, crm: null });
  const a = d.campaigns[0];
  assert.equal(a.views, null);
  assert.equal(a.registrations, null);
  assert.equal(a.leads, null);
  assert.equal(a.contacts, null);
  assert.equal(a.crm, null);
  assert.equal(d.totals.views, null);
  assert.ok(d.series.every(p => p.views === null && p.registrations === null));
  assert.ok(d.notes.length >= 4);
});
