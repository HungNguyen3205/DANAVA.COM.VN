import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanLadi, daysLeft, parsePasted, shareText } from '../lib/ladi-sites.ts';

test('dán đoạn chat: ghép link thứ n với mật khẩu thứ n, bỏ trùng', () => {
  const chat = [
    'https://danava23fc1e49e4.ladi.site/', 'https://danava23fc1e49e4.ladi.site/', 'danava23fc1e49e4.ladi.site',
    '500447', '843714', 'Lê Tấn Thành', '843714', 'https://danava8e16ab1ffe.ladi.site/', '15:26'
  ].join('\n');
  assert.deepEqual(parsePasted(chat), [
    { url: 'https://danava23fc1e49e4.ladi.site/', password: '500447', name: 'danava23fc1e49e4' },
    { url: 'https://danava8e16ab1ffe.ladi.site/', password: '843714', name: 'danava8e16ab1ffe' }
  ]);
  assert.deepEqual(parsePasted('link: abc.ladi.site mk: 123456'), [{ url: 'https://abc.ladi.site/', password: '123456', name: 'abc' }]);
});

test('kiểm tra dữ liệu landing', () => {
  assert.equal(typeof cleanLadi({ url: 'javascript:alert(1)' }), 'string');
  assert.equal(typeof cleanLadi({ url: '' }), 'string');
  const ok = cleanLadi({ url: 'abc.ladi.site', password: ' 500447 ', status: 'xxx', expires: 'bad' });
  assert.ok(typeof ok !== 'string');
  assert.equal(ok.url, 'https://abc.ladi.site/');
  assert.equal(ok.name, 'abc');
  assert.equal(ok.password, '500447');
  assert.equal(ok.status, 'live');
  assert.equal(ok.expires, '');
  assert.equal(shareText({ name: 'A', url: 'https://a.ladi.site/', password: '1' }), 'A\nLink: https://a.ladi.site/\nMật khẩu: 1');
  assert.equal(daysLeft(''), null);
  assert.ok((daysLeft('2000-01-01') ?? 0) < 0);
});

test('báo giá & hợp đồng: làm sạch dữ liệu, dòng cũ đủ trường', async () => {
  const { withDocs } = await import('../lib/ladi-sites.ts');
  const ok = cleanLadi({
    url: 'a.ladi.site',
    quote: { status: 'approved', amount: 12500000.4, date: '2026-12-01', link: 'drive.google.com/x', files: [{ id: 'a'.repeat(32) + '.pdf', name: ' Bao gia.pdf ', size: 1000, at: 1 }] },
    contract: { status: 'signed', number: ' 012/HĐ ', value: -5, date: 'x' }
  });
  assert.ok(typeof ok !== 'string');
  assert.deepEqual(ok.quote, { status: 'approved', amount: 12500000, date: '2026-12-01', link: 'https://drive.google.com/x', files: [{ id: 'a'.repeat(32) + '.pdf', name: 'Bao gia.pdf', size: 1000, at: 1 }] });
  assert.deepEqual(ok.contract, { status: 'signed', number: '012/HĐ', value: 0, date: '', link: '', files: [] });
  assert.equal(typeof cleanLadi({ url: 'a.ladi.site', quote: { files: [{ id: '../../etc/passwd', name: 'x' }] } }), 'string');
  assert.equal(typeof cleanLadi({ url: 'a.ladi.site', contract: { link: 'javascript:alert(1)' } }), 'string');
  const old = withDocs({ name: 'x' });
  assert.equal(old.quote.status, 'none');
  assert.deepEqual(old.contract.files, []);
});
