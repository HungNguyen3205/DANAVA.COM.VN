import test from 'node:test';
import assert from 'node:assert/strict';
import { NEWS, newsError, newsRows } from '../lib/news-dock.ts';
import { block, savedBlock, withBlock } from '../lib/blocks.ts';
import { contentError, initial, validateContent } from '../lib/content.ts';

const item = { kind: 'su-kien', title: 'Workshop Yoga', text: 'Thứ 7 này', image: '', href: '/blogs/', visible: true };

test('DANAVA NEWS: mặc định hợp lệ, chưa lưu gì, chưa có tin thì lấy bài Blogs mới nhất', () => {
  assert.equal(newsError(NEWS), '');
  const data = structuredClone(initial);
  assert.equal(savedBlock(data, 'news'), undefined);
  const news = block(data, 'news');
  assert.equal(news.enabled, true);
  const rows = newsRows(news, data);
  assert.ok(rows.length <= 3);
  for (const r of rows) assert.match(r.href, /^\/blogs\/.+\/$/);
});

test('DANAVA NEWS: tin tự nhập thay bài Blogs, tin ẩn không hiện', () => {
  const data = withBlock(structuredClone(initial), 'news', { ...NEWS, items: [item, { ...item, title: 'Ẩn', visible: false }, { ...item, kind: 'uu-dai', href: 'https://danava.vn/' }] });
  assert.equal(validateContent(data), true);
  const rows = newsRows(block(data, 'news'), data);
  assert.deepEqual(rows.map(r => r.kind), ['su-kien', 'uu-dai']);
});

test('DANAVA NEWS: chặn link nguy hiểm, ảnh ngoài thư viện, loại lạ, khóa lạ', () => {
  const bad = (news: unknown) => withBlock(structuredClone(initial), 'news', news);
  const js = bad({ ...NEWS, items: [{ ...item, href: 'javascript:alert(1)' }] });
  assert.equal(validateContent(js), false);
  assert.match(contentError(js) || '', /DANAVA NEWS/);
  assert.equal(validateContent(bad({ ...NEWS, items: [{ ...item, image: 'https://evil.example/x.png' }] })), false);
  assert.equal(validateContent(bad({ ...NEWS, items: [{ ...item, kind: 'khac' }] })), false);
  assert.equal(validateContent(bad({ ...NEWS, items: [{ ...item, title: ' ' }] })), false);
  assert.equal(validateContent(bad({ ...NEWS, allHref: '//evil.example' })), false);
  assert.equal(validateContent(bad({ ...NEWS, extra: 1 })), false);
  assert.equal(validateContent(bad({ ...NEWS, items: Array(9).fill(item) })), false);
});
