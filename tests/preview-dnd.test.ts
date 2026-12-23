/** Kéo thả trên khung xem trước: khe thả, đổi chỗ, tự cuộn, kiểm tra tin nhắn postMessage. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { autoScrollSpeed, dropGap, gapToIndex, moveItem, parseAction, parseReorder } from '../lib/preview-dnd.ts';

const rects = [[0, 100], [100, 300], [300, 400]] as const;

test('dropGap theo điểm giữa từng khối', () => {
  assert.equal(dropGap(rects, -10), 0);
  assert.equal(dropGap(rects, 49), 0);
  assert.equal(dropGap(rects, 51), 1);
  assert.equal(dropGap(rects, 199), 1);
  assert.equal(dropGap(rects, 201), 2);
  assert.equal(dropGap(rects, 999), 3);
  assert.equal(dropGap([], 5), 0);
});

test('gapToIndex: khe ngay quanh khối đang kéo = không đổi', () => {
  assert.equal(gapToIndex(1, 1), null);
  assert.equal(gapToIndex(1, 2), null);
  assert.equal(gapToIndex(1, 0), 0);
  assert.equal(gapToIndex(1, 3), 2);
  assert.equal(gapToIndex(0, 3), 2);
  assert.equal(gapToIndex(2, 0), 0);
});

test('moveItem giống splice, không đụng mảng gốc', () => {
  const a = ['a', 'b', 'c', 'd'];
  assert.deepEqual(moveItem(a, 0, 2), ['b', 'c', 'a', 'd']);
  assert.deepEqual(moveItem(a, 3, 0), ['d', 'a', 'b', 'c']);
  assert.deepEqual(a, ['a', 'b', 'c', 'd']);
  assert.equal(moveItem(a, 0, 9), a);
  assert.equal(moveItem(a, 1, 1), a);
  // kéo qua khe thả rồi áp dụng = đúng thứ tự mong đợi
  assert.deepEqual(moveItem(a, 0, gapToIndex(0, 4)!), ['b', 'c', 'd', 'a']);
});

test('autoScrollSpeed: chỉ trong vùng mép, nhanh dần khi sát mép', () => {
  assert.equal(autoScrollSpeed(300, 600), 0);
  assert.ok(autoScrollSpeed(10, 600) < 0);
  assert.ok(autoScrollSpeed(590, 600) > 0);
  assert.ok(Math.abs(autoScrollSpeed(0, 600)) >= Math.abs(autoScrollSpeed(40, 600)));
  assert.equal(autoScrollSpeed(-50, 600), -22);
  assert.equal(autoScrollSpeed(5, 0), 0);
});

test('parseReorder chặn tin nhắn sai / cũ', () => {
  const ids = ['x', 'y', 'z'];
  assert.deepEqual(parseReorder({ type: 'danava-lp:reorder', id: 'x', from: 0, to: 2 }, ids), { from: 0, to: 2 });
  assert.equal(parseReorder({ type: 'danava-lp:reorder', id: 'y', from: 0, to: 2 }, ids), null); // id không khớp vị trí
  assert.equal(parseReorder({ type: 'danava-lp:reorder', id: 'x', from: 0, to: 3 }, ids), null);
  assert.equal(parseReorder({ type: 'danava-lp:reorder', id: 'x', from: 0, to: 0 }, ids), null);
  assert.equal(parseReorder({ type: 'danava-lp:reorder', id: 'x', from: 0.5, to: 1 }, ids), null);
  assert.equal(parseReorder({ type: 'other', id: 'x', from: 0, to: 1 }, ids), null);
  assert.equal(parseReorder(null, ids), null);
  assert.equal(parseReorder('danava-lp:reorder', ids), null);
});

test('parseAction chỉ nhận hành động trong danh sách', () => {
  const ids = ['x'];
  assert.deepEqual(parseAction({ type: 'danava-lp:action', id: 'x', action: 'duplicate' }, ids), { id: 'x', action: 'duplicate' });
  assert.equal(parseAction({ type: 'danava-lp:action', id: 'x', action: 'eval' }, ids), null);
  assert.equal(parseAction({ type: 'danava-lp:action', id: 'q', action: 'remove' }, ids), null);
  assert.equal(parseAction({ type: 'danava-lp:action', id: 'x', action: 'toString' }, ids), null);
});
