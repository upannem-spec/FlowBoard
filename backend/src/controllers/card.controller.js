import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  assertListAccess,
  assertCardAccess,
  assertAssigneeIsMember,
  EDIT_ROLES,
} from '../services/boardAccess.js';
import { nextPosition, renumber } from '../utils/positions.js';

const CARD_FIELDS =
  'id, list_id, title, description, position, priority, due_date, assignee_id, created_by, is_done, created_at, updated_at';

/** POST /api/lists/:id/cards */
export const createCard = asyncHandler(async (req, res) => {
  const { list } = await assertListAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { title, description, priority, dueDate, assigneeId } = req.validated.body;

  await assertAssigneeIsMember(req.db, list.board_id, assigneeId);

  const position = await nextPosition(req.db, 'cards', 'list_id', list.id);

  const { data, error } = await req.db
    .from('cards')
    .insert({
      list_id: list.id,
      title,
      description: description || null,
      ...(priority ? { priority } : {}),
      ...(dueDate ? { due_date: dueDate } : {}),
      ...(assigneeId ? { assignee_id: assigneeId } : {}),
      position,
      created_by: req.user.id,
    })
    .select(CARD_FIELDS)
    .single();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(201).json({ message: 'Card created.', card: data });
});

/** GET /api/cards/:id */
export const getCard = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, [
    'owner',
    'admin',
    'member',
    'viewer',
  ]);

  const { data, error } = await req.db.from('cards').select(CARD_FIELDS).eq('id', card.id).maybeSingle();
  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  if (!data) throw ApiError.notFound('Card not found.');

  res.json({ card: data });
});

/** PATCH /api/cards/:id */
export const updateCard = asyncHandler(async (req, res) => {
  const { card, boardId } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { title, description, priority, dueDate, assigneeId, isDone } = req.validated.body;

  if (assigneeId !== undefined) await assertAssigneeIsMember(req.db, boardId, assigneeId);

  const patch = {};
  if (title !== undefined) patch.title = title;
  if (description !== undefined) patch.description = description || null;
  if (priority !== undefined) patch.priority = priority;
  if (dueDate !== undefined) patch.due_date = dueDate || null;
  if (assigneeId !== undefined) patch.assignee_id = assigneeId || null;
  if (isDone !== undefined) patch.is_done = isDone;

  const { data, error } = await req.db
    .from('cards')
    .update(patch)
    .eq('id', card.id)
    .select(CARD_FIELDS)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not update that card.');
  if (!data) throw ApiError.notFound('That card no longer exists.');
  res.json({ message: 'Card updated.', card: data });
});

/** DELETE /api/cards/:id */
export const deleteCard = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { error } = await req.db.from('cards').delete().eq('id', card.id);
  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(204).send();
});

/**
 * PATCH /api/cards/:id/move   body: { listId, position }
 * Drag-and-drop endpoint: moves a card to another list and/or index.
 * The target list's cards are re-numbered 1000, 2000, 3000 ... so positions
 * never run out of precision.
 */
export const moveCard = asyncHandler(async (req, res) => {
  const { card, boardId } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { listId, position } = req.validated.body;

  // Authorization on the destination list as well, and it must be the same board.
  const { list: targetList } = await assertListAccess(req.db, listId, req.user.id, EDIT_ROLES);
  if (targetList.board_id !== boardId) {
    throw ApiError.badRequest('listId must belong to the same board as the card.');
  }

  const { data: targetCards, error: fetchError } = await req.db
    .from('cards')
    .select('id, position')
    .eq('list_id', listId)
    .order('position', { ascending: true });

  if (fetchError) throw new ApiError(500, 'DB_ERROR', fetchError.message);

  const ordered = (targetCards ?? []).map((row) => row.id).filter((id) => id !== card.id);
  const index = Math.max(0, Math.min(position, ordered.length));
  ordered.splice(index, 0, card.id);

  const { error: moveError } = await req.db
    .from('cards')
    .update({ list_id: listId })
    .eq('id', card.id);

  if (moveError) throw new ApiError(500, 'DB_ERROR', moveError.message, moveError);

  await renumber(req.db, 'cards', ordered);

  const { data: moved, error: movedError } = await req.db
    .from('cards')
    .select(CARD_FIELDS)
    .eq('id', card.id)
    .maybeSingle();

  if (movedError) throw new ApiError(500, 'DB_ERROR', 'Card moved, but could not be re-read.');
  if (!moved) throw ApiError.notFound('That card no longer exists.');

  res.json({ message: 'Card moved.', card: moved, orderedIds: ordered });
});
