import test from 'node:test';
import assert from 'node:assert/strict';
import { groupByList, moveCardInList, checklistProgress, STEP } from '../src/lib/boardOrder.js';

const lists = [{ id: 'L1' }, { id: 'L2' }];

const cards = [
  { id: 'a', list_id: 'L1', position: 1000 },
  { id: 'b', list_id: 'L1', position: 2000 },
  { id: 'c', list_id: 'L1', position: 3000 },
  { id: 'd', list_id: 'L2', position: 1000 },
];

test('groupByList sorts by position and includes empty lists', () => {
  const map = groupByList(cards, [...lists, { id: 'L3' }]);
  assert.deepEqual(map.get('L1').map((c) => c.id), ['a', 'b', 'c']);
  assert.deepEqual(map.get('L2').map((c) => c.id), ['d']);
  assert.deepEqual(map.get('L3'), []);
});

test('reorder inside the same list', () => {
  const next = moveCardInList(cards, 'c', 'L1', 0);
  const order = next.filter((c) => c.list_id === 'L1').sort((x, y) => x.position - y.position);
  assert.deepEqual(order.map((c) => c.id), ['c', 'a', 'b']);
  assert.equal(order[0].position, STEP);
});

test('move to another list appends and renumbers both lists', () => {
  const next = moveCardInList(cards, 'a', 'L2', 1);
  const l1 = next.filter((c) => c.list_id === 'L1').sort((x, y) => x.position - y.position);
  const l2 = next.filter((c) => c.list_id === 'L2').sort((x, y) => x.position - y.position);
  assert.deepEqual(l1.map((c) => c.id), ['b', 'c']);
  assert.deepEqual(l2.map((c) => c.id), ['d', 'a']);
  assert.equal(l1[0].position, STEP);
  assert.equal(l2[1].position, 2 * STEP);
});

test('an out-of-range index is clamped', () => {
  const next = moveCardInList(cards, 'a', 'L2', 99);
  const l2 = next.filter((c) => c.list_id === 'L2').sort((x, y) => x.position - y.position);
  assert.deepEqual(l2.map((c) => c.id), ['d', 'a']);
});

test('an unknown card id is a no-op', () => {
  assert.equal(moveCardInList(cards, 'zzz', 'L2', 0), cards);
});

test('the input array is never mutated', () => {
  const snapshot = JSON.stringify(cards);
  moveCardInList(cards, 'a', 'L2', 0);
  assert.equal(JSON.stringify(cards), snapshot);
});

test('checklistProgress counts completed items', () => {
  const checklists = [
    { card_id: 'a', items: [{ is_completed: true }, { is_completed: false }] },
    { card_id: 'b', items: [{ is_completed: true }] },
  ];
  assert.deepEqual(checklistProgress(checklists, 'a'), { done: 1, total: 2 });
  assert.deepEqual(checklistProgress(checklists, 'nope'), { done: 0, total: 0 });
});
