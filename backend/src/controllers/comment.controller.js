import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { assertCardAccess, EDIT_ROLES, MANAGE_ROLES } from '../services/boardAccess.js';

/** GET /api/cards/:id/comments */
export const listComments = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, [
    'owner',
    'admin',
    'member',
    'viewer',
  ]);

  const { data: comments, error } = await req.db
    .from('card_comments')
    .select('id, card_id, user_id, body, created_at')
    .eq('card_id', card.id)
    .order('created_at', { ascending: true });

  if (error) throw new ApiError(500, 'DB_ERROR', error.message);

  const userIds = [...new Set((comments ?? []).map((c) => c.user_id))];
  const { data: profiles } = userIds.length
    ? await req.db.from('profiles').select('id, full_name, email').in('id', userIds)
    : { data: [] };

  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));

  res.json({
    comments: (comments ?? []).map((c) => ({
      id: c.id,
      cardId: c.card_id,
      userId: c.user_id,
      body: c.body,
      createdAt: c.created_at,
      authorName: byId.get(c.user_id)?.full_name ?? '',
      authorEmail: byId.get(c.user_id)?.email ?? '',
    })),
  });
});

/** POST /api/cards/:id/comments */
export const createComment = asyncHandler(async (req, res) => {
  const { card } = await assertCardAccess(req.db, req.params.id, req.user.id, EDIT_ROLES);
  const { body } = req.validated.body;

  const { data, error } = await req.db
    .from('card_comments')
    .insert({ card_id: card.id, user_id: req.user.id, body })
    .select('id, card_id, user_id, body, created_at')
    .single();

  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(201).json({ message: 'Comment added.', comment: data });
});

/** DELETE /api/comments/:id - author, or a board admin/owner. */
export const deleteComment = asyncHandler(async (req, res) => {
  const { data: comment, error: findError } = await req.db
    .from('card_comments')
    .select('id, user_id, card_id')
    .eq('id', req.params.id)
    .maybeSingle();

  if (findError) throw new ApiError(500, 'DB_ERROR', findError.message);
  if (!comment) throw ApiError.notFound('Comment not found.');

  // A viewer may delete their own comment, so authorize any board role here and
  // let the author / manager test below decide.
  const { role } = await assertCardAccess(req.db, comment.card_id, req.user.id, [
    ...EDIT_ROLES,
    'viewer',
  ]);

  const isAuthor = comment.user_id === req.user.id;
  const isManager = MANAGE_ROLES.includes(role);

  if (!isAuthor && !isManager) {
    throw ApiError.forbidden('Only the comment author or a board admin can delete this comment.');
  }

  const { error } = await req.db.from('card_comments').delete().eq('id', comment.id);
  if (error) throw new ApiError(500, 'DB_ERROR', error.message, error);
  res.status(204).send();
});
