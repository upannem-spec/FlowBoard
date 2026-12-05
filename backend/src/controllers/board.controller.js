import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dbError } from '../utils/dbError.js';
import { assertBoardRole, MANAGE_ROLES, EDIT_ROLES } from '../services/boardAccess.js';

const BOARD_FIELDS = 'id, title, description, background, owner_id, is_archived, created_at, updated_at';

// Logged once per process rather than on every board request.
let warnedOptionalTables = false;

/** GET /api/boards - boards the caller belongs to, with their role. */
export const listBoards = asyncHandler(async (req, res) => {
  const [boardsResult, membershipsResult] = await Promise.all([
    req.db.from('boards').select(BOARD_FIELDS).order('updated_at', { ascending: false }),
    req.db.from('board_members').select('board_id, role').eq('user_id', req.user.id),
  ]);

  if (boardsResult.error) throw new ApiError(500, 'DB_ERROR', boardsResult.error.message);
  if (membershipsResult.error) throw new ApiError(500, 'DB_ERROR', membershipsResult.error.message);

  const roleByBoard = new Map(
    (membershipsResult.data ?? []).map((row) => [row.board_id, row.role])
  );

  // Member count per board, for the dashboard card.
  const boardIds = (boardsResult.data ?? []).map((board) => board.id);
  const { data: memberRows } = boardIds.length
    ? await req.db.from('board_members').select('board_id').in('board_id', boardIds)
    : { data: [] };

  const countByBoard = new Map();
  (memberRows ?? []).forEach((row) => {
    countByBoard.set(row.board_id, (countByBoard.get(row.board_id) ?? 0) + 1);
  });

  const boards = (boardsResult.data ?? []).map((board) => ({
    ...board,
    role: roleByBoard.get(board.id) ?? (board.owner_id === req.user.id ? 'owner' : null),
    memberCount: countByBoard.get(board.id) ?? 1,
  }));

  res.json({ count: boards.length, boards });
});

/** POST /api/boards */
export const createBoard = asyncHandler(async (req, res) => {
  const { title, description, background } = req.validated.body;

  const { data, error } = await req.db
    .from('boards')
    .insert({
      title,
      description: description || null,
      ...(background ? { background } : {}),
      owner_id: req.user.id,
    })
    .select(BOARD_FIELDS)
    .single();

  if (error) throw dbError(error);

  // Give every new board a sensible starting point.
  const { error: listsError } = await req.db.from('lists').insert([
    { board_id: data.id, title: 'To Do', position: 1000 },
    { board_id: data.id, title: 'In Progress', position: 2000 },
    { board_id: data.id, title: 'Done', position: 3000 },
  ]);

  if (listsError) console.error('[boards] default lists not created:', listsError.message);

  res.status(201).json({
    message: listsError
      ? 'Board created, but the default lists could not be added. Add a list manually.'
      : 'Board created.',
    defaultListsCreated: !listsError,
    board: { ...data, role: 'owner' },
  });
});

/** GET /api/boards/:id - full board payload (board + lists + cards + members). */
export const getBoard = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  const role = await assertBoardRole(req.db, boardId, req.user.id, [
    'owner',
    'admin',
    'member',
    'viewer',
  ]);

  const { data: board, error: boardError } = await req.db
    .from('boards')
    .select(BOARD_FIELDS)
    .eq('id', boardId)
    .maybeSingle();

  if (boardError) throw dbError(boardError);
  if (!board) throw ApiError.notFound('Board not found.');

  const { data: lists, error: listsError } = await req.db
    .from('lists')
    .select('id, board_id, title, position, created_at')
    .eq('board_id', boardId)
    .order('position', { ascending: true });

  if (listsError) throw dbError(listsError);

  const listIds = (lists ?? []).map((list) => list.id);

  const { data: cards, error: cardsError } = listIds.length
    ? await req.db
        .from('cards')
        .select('id, list_id, title, description, position, priority, due_date, assignee_id, created_by, is_done, created_at, updated_at')
        .in('list_id', listIds)
        .order('position', { ascending: true })
    : { data: [], error: null };

  if (cardsError) throw dbError(cardsError);

  const { data: members, error: membersError } = await req.db
    .from('board_members')
    .select('user_id, role, created_at')
    .eq('board_id', boardId)
    .order('created_at', { ascending: true });

  if (membersError) throw dbError(membersError);

  const memberIds = (members ?? []).map((member) => member.user_id);
  const { data: profiles } = memberIds.length
    ? await req.db.from('profiles').select('id, full_name, email, avatar_url').in('id', memberIds)
    : { data: [] };

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));

  // Labels for the board, the card <-> label links, and every checklist with its items.
  const cardIds = (cards ?? []).map((card) => card.id);

  const [labelsResult, cardLabelsResult, checklistsResult] = await Promise.all([
    req.db.from('labels').select('id, board_id, name, color').eq('board_id', boardId).order('created_at'),
    cardIds.length
      ? req.db.from('card_labels').select('card_id, label_id').in('card_id', cardIds)
      : Promise.resolve({ data: [], error: null }),
    cardIds.length
      ? req.db
          .from('checklists')
          .select('id, card_id, title, position')
          .in('card_id', cardIds)
          .order('position', { ascending: true })
      : Promise.resolve({ data: [], error: null }),
  ]);

  // Labels and checklists are optional extras: if their migration has not been
  // applied yet the board must still load, so a missing table degrades to empty
  // instead of failing the whole request.
  const tolerate = (result) => {
    if (!result) return [];
    if (result.error) {
      if (result.error.code === '42P01') {
        if (!warnedOptionalTables) {
          warnedOptionalTables = true;
          console.warn('[boards] optional tables missing - run: npx supabase db push --yes --remote');
        }
        return [];
      }
      throw new ApiError(500, 'DB_ERROR', 'Could not load labels or checklists.');
    }
    return result.data ?? [];
  };

  const labels = tolerate(labelsResult);
  const cardLabelLinks = tolerate(cardLabelsResult);
  const checklistRows = tolerate(checklistsResult);

  const checklistIds = checklistRows.map((row) => row.id);
  const checklistItems = checklistIds.length
    ? tolerate(
        await req.db
          .from('checklist_items')
          .select('id, checklist_id, text, is_completed, position')
          .in('checklist_id', checklistIds)
          .order('position', { ascending: true })
      )
    : [];

  const itemsByChecklist = new Map();
  (checklistItems ?? []).forEach((item) => {
    if (!itemsByChecklist.has(item.checklist_id)) itemsByChecklist.set(item.checklist_id, []);
    itemsByChecklist.get(item.checklist_id).push(item);
  });

  res.json({
    board: { ...board, role },
    lists: lists ?? [],
    cards: cards ?? [],
    labels,
    cardLabels: cardLabelLinks,
    checklists: checklistRows.map((checklist) => ({
      ...checklist,
      items: itemsByChecklist.get(checklist.id) ?? [],
    })),
    members: (members ?? []).map((member) => ({
      userId: member.user_id,
      role: member.role,
      joinedAt: member.created_at,
      fullName: profileById.get(member.user_id)?.full_name ?? '',
      email: profileById.get(member.user_id)?.email ?? '',
      avatarUrl: profileById.get(member.user_id)?.avatar_url ?? null,
    })),
    permissions: {
      canEdit: EDIT_ROLES.includes(role),
      canManage: MANAGE_ROLES.includes(role),
      canDelete: role === 'owner',
    },
  });
});

/** PATCH /api/boards/:id */
export const updateBoard = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, MANAGE_ROLES);

  const { title, description, background, isArchived } = req.validated.body;

  const patch = {};
  if (title !== undefined) patch.title = title;
  if (description !== undefined) patch.description = description || null;
  if (background !== undefined) patch.background = background;
  if (isArchived !== undefined) patch.is_archived = isArchived;

  const { data, error } = await req.db
    .from('boards')
    .update(patch)
    .eq('id', boardId)
    .select(BOARD_FIELDS)
    .maybeSingle();

  if (error) throw dbError(error);
  if (!data) throw ApiError.notFound('Board not found.');

  res.json({ message: 'Board updated.', board: data });
});

/** DELETE /api/boards/:id - owner only; lists, cards and members cascade. */
export const deleteBoard = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, ['owner']);

  const { error } = await req.db.from('boards').delete().eq('id', boardId);
  if (error) throw dbError(error);

  res.status(204).send();
});

/* ----------------------------- members ------------------------------- */

/** GET /api/boards/:id/members */
export const listMembers = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, ['owner', 'admin', 'member', 'viewer']);

  const { data: members, error } = await req.db
    .from('board_members')
    .select('user_id, role, created_at')
    .eq('board_id', boardId);

  if (error) throw dbError(error);

  const ids = (members ?? []).map((m) => m.user_id);
  const { data: profiles } = ids.length
    ? await req.db.from('profiles').select('id, full_name, email, avatar_url').in('id', ids)
    : { data: [] };

  const byId = new Map((profiles ?? []).map((p) => [p.id, p]));

  res.json({
    members: (members ?? []).map((m) => ({
      userId: m.user_id,
      role: m.role,
      joinedAt: m.created_at,
      fullName: byId.get(m.user_id)?.full_name ?? '',
      email: byId.get(m.user_id)?.email ?? '',
      avatarUrl: byId.get(m.user_id)?.avatar_url ?? null,
    })),
  });
});

/** POST /api/boards/:id/members - invite an existing user by e-mail. */
export const addMember = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, MANAGE_ROLES);

  const { email, role } = req.validated.body;

  const { data: profile, error: profileError } = await req.db
    .from('profiles')
    .select('id, email, full_name')
    .eq('email', email)
    .maybeSingle();

  if (profileError) throw dbError(profileError);
  if (!profile) {
    throw ApiError.notFound('No registered user has that e-mail address. They must sign up first.');
  }

  const { data, error } = await req.db
    .from('board_members')
    .insert({ board_id: boardId, user_id: profile.id, role })
    .select('user_id, role, created_at')
    .single();

  if (error) {
    if (error.code === '23505') throw ApiError.conflict('That user is already a member of this board.');
    throw dbError(error);
  }

  res.status(201).json({
    message: 'Member added.',
    member: {
      userId: data.user_id,
      role: data.role,
      fullName: profile.full_name,
      email: profile.email,
      joinedAt: data.created_at,
    },
  });
});

/** PATCH /api/boards/:id/members/:userId */
export const updateMemberRole = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, MANAGE_ROLES);

  const { role } = req.validated.body;
  const { userId } = req.params;

  const { data: target } = await req.db
    .from('board_members')
    .select('role')
    .eq('board_id', boardId)
    .eq('user_id', userId)
    .maybeSingle();

  if (!target) throw ApiError.notFound('That user is not a member of this board.');
  if (target.role === 'owner') throw ApiError.forbidden('The board owner\'s role cannot be changed.');

  const { data, error } = await req.db
    .from('board_members')
    .update({ role })
    .eq('board_id', boardId)
    .eq('user_id', userId)
    .select('user_id, role')
    .maybeSingle();

  if (error) throw new ApiError(500, 'DB_ERROR', 'Could not update that role.');
  if (!data) throw ApiError.notFound('That user is not a member of this board.');
  res.json({ message: 'Role updated.', member: data });
});

/** DELETE /api/boards/:id/members/:userId */
export const removeMember = asyncHandler(async (req, res) => {
  const boardId = req.params.id;
  await assertBoardRole(req.db, boardId, req.user.id, MANAGE_ROLES);

  const { userId } = req.params;

  const { data: target } = await req.db
    .from('board_members')
    .select('role')
    .eq('board_id', boardId)
    .eq('user_id', userId)
    .maybeSingle();

  if (!target) throw ApiError.notFound('That user is not a member of this board.');
  if (target.role === 'owner') throw ApiError.forbidden('The board owner cannot be removed.');

  const { error } = await req.db
    .from('board_members')
    .delete()
    .eq('board_id', boardId)
    .eq('user_id', userId);

  if (error) throw dbError(error);
  res.status(204).send();
});
