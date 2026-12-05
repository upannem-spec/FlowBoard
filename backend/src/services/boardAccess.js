import { ApiError } from '../utils/ApiError.js';

export const EDIT_ROLES = ['owner', 'admin', 'member'];
export const MANAGE_ROLES = ['owner', 'admin'];

/**
 * Reads the caller's role from board_members.
 * Returns null when the user is not a member (RLS also hides the row).
 */
export async function getBoardRole(db, boardId, userId) {
  const { data, error } = await db
    .from('board_members')
    .select('role')
    .eq('board_id', boardId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  return data?.role ?? null;
}

/**
 * Authorization guard used by every board-scoped endpoint.
 * Not a member -> 404 (the board's existence is not disclosed).
 * Member with insufficient role -> 403.
 */
export async function assertBoardRole(db, boardId, userId, allowedRoles) {
  const role = await getBoardRole(db, boardId, userId);

  if (!role) {
    throw ApiError.notFound('Board not found, or you are not a member of it.');
  }
  if (!allowedRoles.includes(role)) {
    throw ApiError.forbidden(
      `Your role on this board ("${role}") cannot perform this action. Required: ${allowedRoles.join(', ')}.`
    );
  }
  return role;
}

/** Resolves the board that owns a list, then authorizes. */
export async function assertListAccess(db, listId, userId, allowedRoles) {
  const { data, error } = await db.from('lists').select('id, board_id').eq('id', listId).maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  if (!data) throw ApiError.notFound('List not found, or you are not a member of its board.');

  const role = await assertBoardRole(db, data.board_id, userId, allowedRoles);
  return { list: data, role };
}

/** A card may only be assigned to someone who is on the board. */
export async function assertAssigneeIsMember(db, boardId, assigneeId) {
  if (!assigneeId) return;

  const { data, error } = await db
    .from('board_members')
    .select('user_id')
    .eq('board_id', boardId)
    .eq('user_id', assigneeId)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not check that assignee.');
  if (!data) throw ApiError.badRequest('assigneeId must be a member of this board.');
}

/** Resolves the board that owns a card, then authorizes. */
export async function assertCardAccess(db, cardId, userId, allowedRoles) {
  const { data, error } = await db
    .from('cards')
    .select('id, list_id, created_by, lists(board_id)')
    .eq('id', cardId)
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  if (!data) throw ApiError.notFound('Card not found, or you are not a member of its board.');

  const boardId = data.lists?.board_id;
  if (!boardId) throw ApiError.notFound('Card not found, or you are not a member of its board.');

  const role = await assertBoardRole(db, boardId, userId, allowedRoles);
  return { card: data, boardId, role };
}
