import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-blog-comments-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb } = await import('../lib/database.ts');
const C = await import('../lib/blog-comments.ts');
const D = await import('../lib/blog-comments-db.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

test('kiểm tra bình luận khách gửi', () => {
  const ok = C.parseCommentInput({ slug: 'bai-mot', name: '  Nguyễn   Văn A ', email: ' A@Mail.COM ', body: 'Bài hay\r\n\r\n\r\n\r\nquá\u0007!' });
  assert.deepEqual(ok, { slug: 'bai-mot', name: 'Nguyễn Văn A', email: 'a@mail.com', body: 'Bài hay\n\nquá!' });
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'A', body: 'Nội dung' }), 'string', 'tên quá ngắn');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'x'.repeat(81), body: 'Nội dung' }), 'string', 'tên quá dài');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'An', body: 'ab' }), 'string', 'nội dung quá ngắn');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'An', body: 'a'.repeat(2001) }), 'string', 'nội dung quá dài');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'An', email: 'khong-phai-email', body: 'Nội dung' }), 'string');
  assert.equal(typeof C.parseCommentInput({ slug: '../x', name: 'An', body: 'Nội dung' }), 'string');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'An', body: 'Nội dung' }), 'object', 'email không bắt buộc');
  const spam = C.parseCommentInput({ slug: 'bai-mot', name: 'An', body: 'xem http://a.io http://b.io www.c.com d.vn' });
  assert.match(String(spam), /quá nhiều đường link/);
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'An', body: 'xem http://a.io và www.b.com' }), 'object', 'ít link vẫn được');
  assert.equal(typeof C.parseCommentInput({ slug: 'bai-mot', name: 'mua.com', body: 'Nội dung' }), 'string', 'tên không chứa link');
  assert.deepEqual(C.parseStaffBody('  '), { error: 'Nội dung tối thiểu 3 ký tự.' });
});

test('mã bài: chỉ bài đã đăng, không lưu trữ', () => {
  const posts = [{ id: 'p1', slug: 'a', published: true }, { id: 'p2', slug: 'b', published: false }, { id: 'p3', slug: 'c', published: true, archived: true }];
  assert.equal(C.commentPostId(posts, 'a'), 'p1');
  assert.equal(C.commentPostId(posts, 'b'), '');
  assert.equal(C.commentPostId(posts, 'c'), '');
  assert.equal(C.commentPostId(posts, 'A B'), '');
});

test('luồng chờ duyệt → duyệt → ẩn, công khai không lộ email / bình luận chưa duyệt', async () => {
  const id = await D.addComment('p1', { name: 'Khách Một', email: 'mot@example.com', body: 'Câu hỏi đầu' }, 1000);
  const id2 = await D.addComment('p1', { name: 'Khách Hai', email: '', body: 'Chờ mãi' }, 2000);
  await D.addComment('p2', { name: 'Bài khác', email: '', body: 'Không lẫn' }, 3000);
  assert.match(id, C.COMMENT_ID);
  assert.equal((await D.getComment(id))?.status, 'pending');
  assert.deepEqual(await D.publicComments('p1'), [], 'chưa duyệt thì chưa hiện');
  assert.equal(await D.approvedCount('p1'), 0);
  assert.equal(await D.pendingCount(), 3);

  const ok = await D.setCommentStatus(id, 'approved', 'Biên tập A', 5000);
  assert.equal(ok?.status, 'approved');
  assert.equal(ok?.approvedBy, 'Biên tập A');
  const pub = await D.publicComments('p1');
  assert.equal(pub.length, 1);
  assert.deepEqual(Object.keys(pub[0]).sort(), ['body', 'createdAt', 'id', 'isStaff', 'name', 'replies']);
  assert.ok(!JSON.stringify(pub).includes('mot@example.com'), 'không lộ email');
  assert.ok(!JSON.stringify(pub).includes('Chờ mãi'), 'không lộ bình luận chờ duyệt');
  assert.equal(await D.approvedCount('p1'), 1);

  const edited = await D.editComment(id, 'Câu hỏi đầu (đã sửa)', 6000);
  assert.equal(edited?.body, 'Câu hỏi đầu (đã sửa)');
  assert.equal(edited?.status, 'approved', 'sửa không đổi trạng thái');

  await D.setCommentStatus(id, 'hidden', 'Biên tập A');
  assert.deepEqual(await D.publicComments('p1'), [], 'ẩn thì không hiện');

  const list = await D.listComments({ status: 'pending' });
  assert.deepEqual(list.comments.map(c => c.id).includes(id2), true);
  assert.deepEqual(list.counts, { pending: 2, approved: 0, hidden: 1, all: 3 });
  assert.equal((await D.listComments({ search: 'mot@example' })).comments.length, 1, 'tìm theo email (admin)');
  assert.equal((await D.listComments({ search: '100%' })).comments.length, 0, 'ký tự đặc biệt trong tìm kiếm');
  assert.equal((await D.listComments({ postId: 'p2' })).counts.all, 1);
});

test('trả lời của DANAVA: lồng dưới bình luận gốc, duyệt luôn gốc đang chờ, xoá gốc xoá cả trả lời', async () => {
  const root = await D.addComment('p9', { name: 'Khách', email: 'k@example.com', body: 'Giá bao nhiêu?' }, 10_000);
  const r = await D.replyComment(root, 'Chào anh, DANAVA sẽ liên hệ.', 'Quản trị B', 11_000);
  assert.ok(r);
  assert.equal(r.approvedParent, true);
  assert.equal(r.parent.status, 'approved');
  assert.equal(r.reply.isStaff, true);
  assert.equal(r.reply.parentId, root);
  // Trả lời một câu trả lời → gắn vào bình luận gốc
  const r2 = await D.replyComment(r.reply.id, 'Bổ sung thêm.', 'Quản trị B', 12_000);
  assert.equal(r2?.reply.parentId, root);
  assert.equal(r2?.approvedParent, false);

  const pub = await D.publicComments('p9');
  assert.equal(pub.length, 1);
  assert.equal(pub[0].replies.length, 2);
  assert.equal(pub[0].replies[0].name, C.STAFF_NAME);
  assert.equal(pub[0].replies[0].isStaff, true);
  assert.equal(C.publicCount(pub), 3);
  assert.equal(await D.approvedCount('p9'), 3);

  // Ẩn bình luận gốc → trả lời cũng không hiện, không tính vào số đếm
  await D.setCommentStatus(root, 'hidden', 'Quản trị B');
  assert.deepEqual(await D.publicComments('p9'), []);
  assert.equal(await D.approvedCount('p9'), 0);

  assert.equal(await D.deleteComment(root), 3);
  assert.equal(await D.getComment(r.reply.id), null);
  assert.equal(await D.replyComment('c_khongco_0000', 'abc', 'x'), null);
});

test('toPublicThreads: bỏ trả lời mồ côi, sắp cũ → mới', () => {
  const base = { postId: 'p', email: 'x@y.z', isStaff: false, updatedAt: 0, approvedBy: '' };
  const rows: import('../lib/blog-comments.ts').CommentRecord[] = [
    { ...base, id: 'b', parentId: null, name: 'B', body: 'b', status: 'approved', createdAt: 2 },
    { ...base, id: 'a', parentId: null, name: 'A', body: 'a', status: 'approved', createdAt: 1 },
    { ...base, id: 'r1', parentId: 'x', name: 'R', body: 'mồ côi', status: 'approved', createdAt: 3 },
    { ...base, id: 'r2', parentId: 'a', name: 'S', body: 'staff', status: 'approved', createdAt: 4, isStaff: true },
    { ...base, id: 'p', parentId: null, name: 'P', body: 'pending', status: 'pending', createdAt: 0 }
  ];
  const t = C.toPublicThreads(rows);
  assert.deepEqual(t.map(x => x.id), ['a', 'b']);
  assert.equal(t[0].replies[0].name, 'DANAVA');
  assert.ok(!JSON.stringify(t).includes('x@y.z'));
});
