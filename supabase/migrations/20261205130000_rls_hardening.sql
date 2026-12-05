-- =====================================================================
--  RLS hardening
--
--  Closes two privilege-escalation paths that exist at the PostgREST
--  layer (i.e. anyone holding the publishable key plus a user JWT, which
--  bypasses the Express API entirely):
--
--   1. An admin could promote themselves to owner, or demote/overwrite
--      the owner's row, because the UPDATE policy was row-scoped only.
--      An admin could also delete their own member row and re-insert it
--      as 'owner', so the INSERT policy needs the same guard.
--
--   2. An admin could PATCH boards.owner_id to their own id and then
--      satisfy boards_delete_owner, deleting the board and everything
--      cascading from it. The board UPDATE policy cannot see the old row,
--      so this is enforced with a BEFORE UPDATE trigger.
--
--  Idempotent: safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. board_members: the owner row is untouchable through the API
-- ---------------------------------------------------------------------

-- Nobody may insert an 'owner' row directly. The owner row is created by
-- the boards_add_owner trigger, which is SECURITY DEFINER and therefore
-- not subject to RLS.
drop policy if exists "members_insert_manager" on public.board_members;
create policy "members_insert_manager"
  on public.board_members for insert
  to authenticated
  with check (
    public.can_manage_board(board_id)
    and role <> 'owner'
  );

-- Nobody may update the owner row, and nobody may set role = 'owner'.
-- can_manage_board() is STABLE and reads the pre-update snapshot, so the
-- WITH CHECK is what stops an admin from writing 'owner' into their own row.
drop policy if exists "members_update_manager" on public.board_members;
create policy "members_update_manager"
  on public.board_members for update
  to authenticated
  using (
    public.can_manage_board(board_id)
    and role <> 'owner'
  )
  with check (
    public.can_manage_board(board_id)
    and role <> 'owner'
  );

-- ---------------------------------------------------------------------
-- 2. boards.owner_id is immutable after creation
-- ---------------------------------------------------------------------
create or replace function public.guard_board_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.owner_id is distinct from old.owner_id then
    raise exception 'owner_id cannot be changed on an existing board'
      using errcode = '42501',
            hint = 'Ownership transfer is not supported. Create a new board instead.';
  end if;
  return new;
end;
$$;

drop trigger if exists boards_guard_owner on public.boards;
create trigger boards_guard_owner
  before update on public.boards
  for each row execute function public.guard_board_owner();

-- ---------------------------------------------------------------------
-- 3. profiles: users may edit their own details, but not their email
--    (the email is the identity key used by the invite flow)
-- ---------------------------------------------------------------------
revoke update on public.profiles from authenticated;
grant update (full_name, job_title, avatar_url) on public.profiles to authenticated;

-- =====================================================================
-- Verify after applying:
--   select polname, pg_get_expr(polqual, polrelid) as using_expr
--   from pg_policy where polrelid = 'public.board_members'::regclass;
-- =====================================================================
