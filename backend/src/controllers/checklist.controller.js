import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertCardAccess, EDIT_ROLES } from '../services/boardAccess.js';
import { nextPosition } from '../utils/positions.js';

const CHECKLIST_FIELDS = 'id, card_id, title, position, created_at';
const ITEM_FIELDS = 'id, checklist_id, text, is_completed, position, created_at';

/** Resolves the board behind a checklist, then authorizes. */
async function assertChecklistAccess(db, checklistId, userId, roles) {
  const { data, error } = await db
    .from('checklists')
    .select('id, card_id, title')
    .eq('id', checklistId)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not read that checklist.');
  if (!data) throw ApiError.notFound('Checklist not found, or you are not a member of its board.');

  const { boardId } = await assertCardAccess(db, data.card_id, userId, roles);
  return { checklist: data, boardId };
}

/** POST /api/cards/:id/checklists */
export const createChecklist = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { title } = req.validated.body;

  const position = await nextPosition(req.db, 'checklists', 'card_id', card.id);

  const { data, error } = await req.db
    .from('checklists')
    .insert({ card_id: card.id, title: title || 'Checklist', position })
    .select(CHECKLIST_FIELDS)
    .single();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not create that checklist.');
  res.status(201).json({ message: 'Checklist created.', checklist: { ...data, items: [] } });
});

/** DELETE /api/checklists/:id */
export const deleteChecklist = asyncHandler(async (req, res) => {
  const { checklist } = await assertChecklistAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { error } = await req.db.from('checklists').delete().eq('id', checklist.id);
  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not delete that checklist.');

  res.status(204).send();
});

/** POST /api/checklists/:id/items */
export const createItem = asyncHandler(async (req, res) => {
  const { checklist } = await assertChecklistAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { text } = req.validated.body;

  const position = await nextPosition(req.db, 'checklist_items', 'checklist_id', checklist.id);

  const { data, error } = await req.db
    .from('checklist_items')
    .insert({ checklist_id: checklist.id, text, position })
    .select(ITEM_FIELDS)
    .single();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not add that item.');
  res.status(201).json({ message: 'Item added.', item: data });
});

/** PATCH /api/checklists/:id/items/:itemId  - toggle or rename */
export const updateItem = asyncHandler(async (req, res) => {
  const { checklist } = await assertChecklistAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { isCompleted, text } = req.validated.body;

  const patch = {};
  if (isCompleted !== undefined) patch.is_completed = isCompleted;
  if (text !== undefined) patch.text = text;

  const { data, error } = await req.db
    .from('checklist_items')
    .update(patch)
    .eq('id', req.params.itemId)
    .eq('checklist_id', checklist.id)
    .select(ITEM_FIELDS)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not update that item.');
  if (!data) throw ApiError.notFound('That checklist item does not exist.');

  res.json({ message: 'Item updated.', item: data });
});

/** DELETE /api/checklists/:id/items/:itemId */
export const deleteItem = asyncHandler(async (req, res) => {
  const { checklist } = await assertChecklistAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);

  const { error } = await req.db
    .from('checklist_items')
    .delete()
    .eq('id', req.params.itemId)
    .eq('checklist_id', checklist.id);

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not delete that item.');
  res.status(204).send();
});
