/** Đoạn mã viết sẵn trong <head> (app/layout.tsx) phải chạy được: \/ trong chuỗi mẫu `…` bị mất dấu \ khi ghép thành mã. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('mã GA trong <head> đúng cú pháp và tắt GA ở /admin, /builder/, /s/', () => {
  const src = fs.readFileSync('app/layout.tsx', 'utf8');
  const tpl = src.match(/__html: `(window\.dataLayer[^`]*)`/)?.[1];
  assert.ok(tpl, 'tìm thấy mã GA');
  const ga4 = 'G-TEST';
  const code = (0, eval)('(ga4) => `' + tpl + '`')(ga4) as string;
  for (const [path, off] of [['/', false], ['/about/', false], ['/admin/', true], ['/builder/', true], ['/s/abc/', true], ['/su-kien/', false]] as const) {
    const win: Record<string, unknown> = {};
    const run = new Function('window', 'location', 'navigator', 'localStorage', 'dataLayer', code.replace(/window\.dataLayer=window\.dataLayer\|\|\[\];/, ''));
    run(win, { pathname: path }, { doNotTrack: '0' }, { getItem: () => null }, []);
    assert.equal(win[`ga-disable-${ga4}`] === true, off, path);
  }
});
