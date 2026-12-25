import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBlocks, serializeBlocks } from '../lib/article.ts';
import { buildChatgptPrompt, markdownToBlocks, matchTopic, parseChatgptArticle, readSource } from '../lib/post-chatgpt.ts';

const topics = [
  { id: 'van-hanh-phong-tap', name: 'Vận hành doanh nghiệp', description: 'Quy trình, biểu mẫu' },
  { id: 'marketing-truyen-thong', name: 'Marketing & Truyền thông' },
  { id: 'website', name: 'Website & SEO' }
];

const sample = `TIÊU ĐỀ: Workshop vận hành phòng tập cùng DANAVA tại Đà Nẵng
TÓM TẮT: Tóm tắt buổi workshop. Câu thứ hai.
TIÊU ĐỀ SEO: Workshop vận hành phòng tập Đà Nẵng
MÔ TẢ SEO: Nhìn lại workshop vận hành phòng tập do DANAVA tổ chức tại Đà Nẵng, các nội dung chính và tài liệu.
TỪ KHOÁ CHÍNH: workshop vận hành phòng tập
THẺ: Quy trình SOP, #Sự kiện doanh nghiệp, quy trình sop
DANH MỤC: vận hành DOANH NGHIỆP
NGUỒN: Danang FantastiCity | https://www.facebook.com/danangfantasticity/posts/123
---NỘI DUNG---
Đoạn mở đầu có **workshop vận hành phòng tập** và [cần xác minh: số người tham dự].

## Nội dung chính

### Phần một
- Ý một
- Ý hai

1. Bước một
2. Bước hai

---

## Câu hỏi thường gặp

### Workshop có thu phí không?
Không, theo bài đăng.

### Có tài liệu không?
Có.
- Slide
- Biểu mẫu

## Đăng ký buổi tiếp theo
Nhắn tin cho [DANAVA](/lien-he/) để giữ chỗ.
---GỢI Ý ẢNH---
- Sau đoạn mở đầu: ảnh toàn cảnh hội trường | Alt: workshop vận hành phòng tập
- Sau mục "Nội dung chính": ảnh diễn giả | Alt: diễn giả DANAVA`;

test('parseChatgptArticle: đọc đủ các phần của mẫu chuẩn', () => {
  const r = parseChatgptArticle(sample, topics);
  assert.ok(r.ok);
  const a = r.article;
  assert.equal(a.title, 'Workshop vận hành phòng tập cùng DANAVA tại Đà Nẵng');
  assert.equal(a.excerpt, 'Tóm tắt buổi workshop. Câu thứ hai.');
  assert.equal(a.seoTitle, 'Workshop vận hành phòng tập Đà Nẵng');
  assert.match(a.seoDescription, /^Nhìn lại workshop/);
  assert.equal(a.keyword, 'workshop vận hành phòng tập');
  assert.deepEqual(a.tags, ['Quy trình SOP', 'Sự kiện doanh nghiệp']);
  assert.equal(a.category, 'vận hành DOANH NGHIỆP');
  assert.equal(a.topicId, 'van-hanh-phong-tap');
  assert.equal(a.sourceName, 'Danang FantastiCity');
  assert.equal(a.sourceUrl, 'https://www.facebook.com/danangfantasticity/posts/123');
  assert.deepEqual(a.images, ['Sau đoạn mở đầu: ảnh toàn cảnh hội trường | Alt: workshop vận hành phòng tập', 'Sau mục "Nội dung chính": ảnh diễn giả | Alt: diễn giả DANAVA']);
  assert.deepEqual(a.blocks.map(b => b.t), ['p', 'h', 'h', 'ul', 'ol', 'h', 'faq', 'h', 'p']);
  assert.match((a.blocks[0] as { text: string }).text, /\[cần xác minh: số người tham dự\]/);
  const faq = a.blocks[6];
  assert.ok(faq.t === 'faq');
  assert.deepEqual(faq.items, [{ q: 'Workshop có thu phí không?', a: 'Không, theo bài đăng.' }, { q: 'Có tài liệu không?', a: 'Có.\n- Slide\n- Biểu mẫu' }]);
  // Lưu rồi đọc lại vẫn y nguyên (đúng định dạng khối của trình soạn)
  assert.deepEqual(parseBlocks(serializeBlocks(a.blocks)), a.blocks);
});

test('parseChatgptArticle: chịu được khối ```, nhãn in đậm, dòng trống thừa, nhãn chữ thường', () => {
  const fenced = 'Dưới đây là bài viết:\n\n```markdown\n**TIÊU ĐỀ:** Bài thử\n\n**tóm tắt**: Một câu.\n\n**Danh mục:** website & seo\n\n**---NỘI DUNG---**\n\n# Bài thử\n\nMở bài __đậm__.\n\n## Phần A\nChữ.\n\n**---GỢI Ý ẢNH---**\n\n* Sau phần A: ảnh màn hình\n```\n\nBạn cần chỉnh gì thêm không?';
  const r = parseChatgptArticle(fenced, topics);
  assert.ok(r.ok);
  assert.equal(r.article.title, 'Bài thử');
  assert.equal(r.article.excerpt, 'Một câu.');
  assert.equal(r.article.topicId, 'website');
  assert.deepEqual([r.article.sourceName, r.article.sourceUrl], ['', '']);
  // "# Bài thử" trùng tiêu đề bị bỏ; __đậm__ thành **đậm**
  assert.deepEqual(r.article.blocks, [{ t: 'p', text: 'Mở bài **đậm**.' }, { t: 'h', level: 2, text: 'Phần A' }, { t: 'p', text: 'Chữ.' }]);
  assert.deepEqual(r.article.images, ['Sau phần A: ảnh màn hình']);
});

test('parseChatgptArticle: báo lỗi rõ khi thiếu phần', () => {
  const none = parseChatgptArticle('Xin chào, đây là một đoạn văn bất kỳ.', topics);
  assert.equal(none.ok, false);
  assert.match((none as { error: string }).error, /Không nhận ra bài từ ChatGPT/);
  const noBody = parseChatgptArticle('TIÊU ĐỀ: Bài\nTÓM TẮT: x', topics);
  assert.equal(noBody.ok, false);
  assert.match((noBody as { error: string }).error, /---NỘI DUNG---/);
  const noTitle = parseChatgptArticle('TÓM TẮT: x\n---NỘI DUNG---\nĐoạn.', topics);
  assert.equal(noTitle.ok, false);
  assert.match((noTitle as { error: string }).error, /TIÊU ĐỀ/);
  const empty = parseChatgptArticle('TIÊU ĐỀ: Bài\n---NỘI DUNG---\n\n---GỢI Ý ẢNH---\n- ảnh', topics);
  assert.equal(empty.ok, false);
  assert.match((empty as { error: string }).error, /trống/);
});

test('matchTopic: khớp không phân biệt hoa thường và dấu, không khớp thì để trống', () => {
  assert.equal(matchTopic('MARKETING & TRUYỀN THÔNG', topics), 'marketing-truyen-thong');
  assert.equal(matchTopic('marketing va truyen thong', topics), '');
  assert.equal(matchTopic('Marketing truyen thong', topics), 'marketing-truyen-thong');
  assert.equal(matchTopic('Van hanh doanh nghiep.', topics), 'van-hanh-phong-tap');
  assert.equal(matchTopic('Danh mục: Website & SEO', topics), 'website');
  assert.equal(matchTopic('Ẩm thực', topics), '');
  assert.equal(matchTopic('', topics), '');
});

test('markdownToBlocks: câu hỏi in đậm trong mục hỏi đáp, bỏ đường kẻ ngang', () => {
  const b = markdownToBlocks('Mở bài.\n\n***\n\n## FAQ\n\n**Có mất phí không?**\nKhông.\n\n**Học ở đâu?**\n\nĐà Nẵng.');
  assert.deepEqual(b, [{ t: 'p', text: 'Mở bài.' }, { t: 'h', level: 2, text: 'FAQ' }, { t: 'faq', items: [{ q: 'Có mất phí không?', a: 'Không.' }, { q: 'Học ở đâu?', a: 'Đà Nẵng.' }] }]);
});

test('buildChatgptPrompt: có danh mục thật, thẻ đã dùng và khuôn trả lời', () => {
  const p = buildChatgptPrompt({ topics, tags: ['CRM', 'Gym'], keyword: 'phần mềm quản lý phòng gym' });
  for (const s of ['- Vận hành doanh nghiệp: Quy trình, biểu mẫu', '- Website & SEO', 'CRM, Gym', 'TIÊU ĐỀ:', '---NỘI DUNG---', '---GỢI Ý ẢNH---', '[cần xác minh:', 'Từ khoá chính mong muốn: phần mềm quản lý phòng gym']) assert.ok(p.includes(s), s);
  // Prompt mẫu cũng đọc được bằng chính bộ đọc (khuôn trong prompt đúng nhãn)
  const echo = parseChatgptArticle(p.slice(p.indexOf('TIÊU ĐỀ:')), topics);
  assert.ok(echo.ok);
});

test('readSource: nguồn dạng "tên | link", Markdown, chỉ tên, để trống, link không an toàn', () => {
  assert.deepEqual(readSource('Danang FantastiCity | https://facebook.com/dnfc'), { sourceName: 'Danang FantastiCity', sourceUrl: 'https://facebook.com/dnfc' });
  assert.deepEqual(readSource('[Danang FantastiCity](https://facebook.com/dnfc)'), { sourceName: 'Danang FantastiCity', sourceUrl: 'https://facebook.com/dnfc' });
  assert.deepEqual(readSource('Báo Đà Nẵng'), { sourceName: 'Báo Đà Nẵng', sourceUrl: '' });
  assert.deepEqual(readSource('https://www.danang.gov.vn/tin/1'), { sourceName: 'danang.gov.vn', sourceUrl: 'https://www.danang.gov.vn/tin/1' });
  assert.deepEqual(readSource('(để trống)'), { sourceName: '', sourceUrl: '' });
  assert.deepEqual(readSource('Trang lạ | javascript:alert(1)'), { sourceName: 'Trang lạ | javascript:alert(1)', sourceUrl: '' });
});
