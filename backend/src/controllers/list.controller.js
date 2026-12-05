import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertBoardRole, assertListAccess, EDIT_ROLES } from '../services/boardAccess.js';
import { nextPosition, renumber } from '../utils/positions.js';

/** POST /api/boards/:id/lists */
export const createList = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, EDIT_ROLES);

  const { title } = req.validated.body;
  const position = await nextPosition(req.db, 'lists', 'board_id', boardId);

  const { data, error } = await req.db
    .from('lists')
    .insert({ board_id: boardId, title, position })
    .select('id, board_id, title, position, created_at')
    .single();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(201).json({ message: 'List created.', list: data });
});

/** PATCH /api/lists/:id */
export const updateList = asyncHandler(async (req, res) => {
  const { list } = await assertListAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { title } = req.validated.body;

  const { data, error } = await req.db
    .from('lists')
    .update({ title })
    .eq('id', list.id)
    .select('id, board_id, title, position, updated_at')
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not update that list.');
  if (!data) throw ApiError.notFound('That list no longer exists.');
  res.json({ message: 'List updated.', list: data });
});

/** DELETE /api/lists/:id - cards in the list cascade. */
export const deleteList = asyncHandler(async (req, res) => {
  const { list } = await assertListAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { error } = await req.db.from('lists').delete().eq('id', list.id);
  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(204).send();
});

/** PATCH /api/boards/:id/lists/reorder  body: { orderedIds: [uuid, ...] } */
export const reorderLists = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, EDIT_ROLES);

  const { orderedIds } = req.validated.body;

  const { data: existing, error } = await req.db.from('lists').select('id').eq('board_id', boardId);
  if (error) throw new ApiError(500, 'DB_ERROR', error.message);

  const validIds = new Set((existing ?? []).map((row) => row.id));
  const unknown = orderedIds.filter((id) => !validIds.has(id));
  if (unknown.length) {
    throw ApiError.badRequest('orderedIds contains ids that do not belong to this board.', { unknown });
  }

  // A partial list would leave two columns sharing a position.
  const missing = [...validIds].filter((id) => !orderedIds.includes(id));
  if (missing.length) {
    throw ApiError.badRequest('orderedIds must include every list on the board.', { missing });
  }

  await renumber(req.db, 'lists', orderedIds);
  res.json({ message: 'Lists reordered.', orderedIds });
});
