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
