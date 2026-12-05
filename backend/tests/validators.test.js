import test from 'node:test';
import assert from 'node:assert/strict';
import {
  registerSchema,
  loginSchema,
  createBoardSchema,
  createCardSchema,
  moveCardSchema,
  updateCardSchema,
  reorderSchema,
} from '../src/validators/schemas.js';

const UUID = '3f1b8c1e-9a1e-4a8f-9b5e-2f7c4d6e8a01';

test('registerSchema accepts a valid payload and lower-cases the e-mail', () => {
  const result = registerSchema.safeParse({
    fullName: 'Uday Pannem',
    email: '  UDAY@Example.COM ',
    password: 'secret123',
  });
  assert.equal(result.success, true);
  assert.equal(result.data.email, 'uday@example.com');
});

test('registerSchema rejects a weak password', () => {
  const result = registerSchema.safeParse({
    fullName: 'Uday',
    email: 'uday@example.com',
    password: 'password',
  });
  assert.equal(result.success, false);
  assert.match(result.error.issues[0].message, /number/i);
});

test('registerSchema rejects an invalid e-mail', () => {
  assert.equal(
    registerSchema.safeParse({ fullName: 'A', email: 'not-an-email', password: 'secret123' }).success,
    false
  );
});

test('loginSchema requires a password', () => {
  assert.equal(loginSchema.safeParse({ email: 'a@b.com', password: '' }).success, false);
});

test('createBoardSchema rejects an empty title', () => {
  assert.equal(createBoardSchema.safeParse({ title: '   ' }).success, false);
});

test('createBoardSchema only accepts known backgrounds', () => {
  assert.equal(createBoardSchema.safeParse({ title: 'Sprint', background: 'ocean' }).success, true);
  assert.equal(createBoardSchema.safeParse({ title: 'Sprint', background: 'neon' }).success, false);
});

test('createCardSchema validates due-date format', () => {
  assert.equal(createCardSchema.safeParse({ title: 'Card', dueDate: '2026-12-31' }).success, true);
  assert.equal(createCardSchema.safeParse({ title: 'Card', dueDate: '31-12-2026' }).success, false);
});

test('updateCardSchema rejects an empty patch', () => {
  assert.equal(updateCardSchema.safeParse({}).success, false);
});

test('moveCardSchema coerces position to an integer', () => {
  const result = moveCardSchema.safeParse({ listId: UUID, position: '2' });
  assert.equal(result.success, true);
  assert.equal(result.data.position, 2);
});

test('moveCardSchema rejects a negative position', () => {
  assert.equal(moveCardSchema.safeParse({ listId: UUID, position: -1 }).success, false);
});

test('reorderSchema requires at least one id', () => {
  assert.equal(reorderSchema.safeParse({ orderedIds: [] }).success, false);
  assert.equal(reorderSchema.safeParse({ orderedIds: [UUID] }).success, true);
});
