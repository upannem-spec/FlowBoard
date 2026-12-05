import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertBoardRole, assertCardAccess, EDIT_ROLES } from '../services/boardAccess.js';

const LABEL_FIELDS = 'id, board_id, name, color, created_at';

/** GET /api/boards/:id/labels */
export const listLabels = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, ['owner', 'admin', 'member', 'viewer']);

  const { data, error } = await req.db
    .from('labels')
    .select(LABEL_FIELDS)
    .eq('board_id', boardId)
    .order('created_at', { ascending: true });

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not load labels.');
  res.json({ labels: data ?? [] });
});

/** POST /api/boards/:id/labels */
export const createLabel = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, EDIT_ROLES);

  const { name, color } = req.validated.body;

  const { data, error } = await req.db
    .from('labels')
    .insert({ board_id: boardId, name, color })
    .select(LABEL_FIELDS)
    .single();

  if (error) {
    if (error.code === '23505') throw ApiError.conflict('This board already has a label with that name.');
    throw new ApiError(500, 'DB_ERROR', 'Could not create that label.');
  }

  res.status(201).json({ message: 'Label created.', label: data });
});

/** PUT /api/boards/:id/labels/:labelId */
export const updateLabel = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, EDIT_ROLES);

  const { name, color } = req.validated.body;
  const patch = {};
  if (name !== undefined) patch.name = name;
  if (color !== undefined) patch.color = color;

  const { data, error } = await req.db
    .from('labels')
    .update(patch)
    .eq('id', req.params.labelId)
    .eq('board_id', boardId)
    .select(LABEL_FIELDS)
    .maybeSingle();

  if (error) {
    if (error.code === '23505') throw ApiError.conflict('This board already has a label with that name.');
    throw new ApiError(500, 'DB_ERROR', 'Could not update that label.');
  }
  if (!data) throw ApiError.notFound('That label does not exist on this board.');

  res.json({ message: 'Label updated.', label: data });
});

/** DELETE /api/boards/:id/labels/:labelId */
export const deleteLabel = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, EDIT_ROLES);

  const { error } = await req.db
    .from('labels')
    .delete()
    .eq('id', req.params.labelId)
    .eq('board_id', boardId);

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not delete that label.');
  res.status(204).send();
});

/** POST /api/cards/:id/labels/:labelId */
export const addLabelToCard = asyncHandler(async (req, res) => {
  const { card, boardId } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { labelId } = req.params;

  // The label must belong to the same board as the card.
  const { data: label, error: labelError } = await req.db
    .from('labels')
    .select('id, board_id')
    .eq('id', labelId)
    .maybeSingle();

  if (labelError) throw new ApiError(500, 'DB_ERROR', 'Could not read that label.');
  if (!label || label.board_id !== boardId) {
    throw ApiError.badRequest('That label does not belong to this board.');
  }

  const { error } = await req.db
    .from('card_labels')
    .insert({ card_id: card.id, label_id: labelId });

  if (error && error.code === '23505') {
    return res.status(200).json({ message: 'Label already attached.', cardId: card.id, labelId });
  }
  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not attach that label.');

  return res.status(201).json({ message: 'Label attached.', cardId: card.id, labelId });
});

/** DELETE /api/cards/:id/labels/:labelId */
export const removeLabelFromCard = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { error } = await req.db
    .from('card_labels')
    .delete()
    .eq('card_id', card.id)
    .eq('label_id', req.params.labelId);

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not remove that label.');
  res.status(204).send();
});
