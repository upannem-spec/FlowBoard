-- =====================================================================
--  Kanban Board (Trello Clone) - Supabase PostgreSQL Schema
--  Run this file in: Supabase Dashboard -> SQL Editor -> New query
--  It is idempotent: safe to re-run.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Extensions
-- ---------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. Enumerated types
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_type where typname = 'board_role') then
    create type board_role as enum ('owner', 'admin', 'member', 'viewer');
  end if;
  if not exists (select 1 from pg_type where typname = 'card_priority') then
    create type card_priority as enum ('low', 'medium', 'high', 'urgent');
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 2. Shared trigger: keep updated_at current
-- ---------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. profiles  (1:1 mirror of auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  avatar_url  text,
  job_title   text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists profiles_email_idx on public.profiles (lower(email));

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-create a profile row for every new Supabase Auth user
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 4. boards
-- ---------------------------------------------------------------------
create table if not exists public.boards (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (char_length(trim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 2000),
  background  text not null default 'ocean',
  owner_id    uuid not null references auth.users (id) on delete cascade,
  is_archived boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists boards_owner_idx on public.boards (owner_id);

drop trigger if exists boards_set_updated_at on public.boards;
create trigger boards_set_updated_at
  before update on public.boards
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 5. board_members  (the RBAC table)
-- ---------------------------------------------------------------------
create table if not exists public.board_members (
  id         uuid primary key default gen_random_uuid(),
  board_id   uuid not null references public.boards (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  role       board_role not null default 'member',
  created_at timestamptz not null default now(),
  constraint board_members_unique unique (board_id, user_id)
);

create index if not exists board_members_user_idx on public.board_members (user_id);

-- When a board is created the creator is inserted as 'owner' automatically
create or replace function public.add_board_owner()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.board_members (board_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict (board_id, user_id) do update set role = 'owner';
  return new;
end;
$$;

drop trigger if exists boards_add_owner on public.boards;
create trigger boards_add_owner
  after insert on public.boards
  for each row execute function public.add_board_owner();

-- ---------------------------------------------------------------------
-- 6. lists
-- ---------------------------------------------------------------------
create table if not exists public.lists (
  id         uuid primary key default gen_random_uuid(),
  board_id   uuid not null references public.boards (id) on delete cascade,
  title      text not null check (char_length(trim(title)) between 1 and 80),
  position   numeric(20, 10) not null default 1000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lists_board_idx on public.lists (board_id, position);

drop trigger if exists lists_set_updated_at on public.lists;
create trigger lists_set_updated_at
  before update on public.lists
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 7. cards
-- ---------------------------------------------------------------------
create table if not exists public.cards (
  id          uuid primary key default gen_random_uuid(),
  list_id     uuid not null references public.lists (id) on delete cascade,
  title       text not null check (char_length(trim(title)) between 1 and 200),
  description text check (description is null or char_length(description) <= 5000),
  position    numeric(20, 10) not null default 1000,
  priority    card_priority not null default 'medium',
  due_date    date,
  assignee_id uuid references auth.users (id) on delete set null,
  created_by  uuid not null references auth.users (id) on delete cascade,
  is_done     boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists cards_list_idx on public.cards (list_id, position);
create index if not exists cards_assignee_idx on public.cards (assignee_id);

drop trigger if exists cards_set_updated_at on public.cards;
create trigger cards_set_updated_at
  before update on public.cards
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 8. card_comments
-- ---------------------------------------------------------------------
create table if not exists public.card_comments (
  id         uuid primary key default gen_random_uuid(),
  card_id    uuid not null references public.cards (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  body       text not null check (char_length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists card_comments_card_idx on public.card_comments (card_id, created_at);

drop trigger if exists card_comments_set_updated_at on public.card_comments;
create trigger card_comments_set_updated_at
  before update on public.card_comments
  for each row execute function public.set_updated_at();

-- =====================================================================
-- 9. Row Level Security
-- =====================================================================
alter table public.profiles      enable row level security;
alter table public.boards        enable row level security;
alter table public.board_members enable row level security;
alter table public.lists         enable row level security;
alter table public.cards         enable row level security;
alter table public.card_comments enable row level security;

-- Helper: the caller's role on a board (null when not a member).
-- security definer so the lookup itself is not blocked by board_members RLS.
create or replace function public.board_role_for(p_board_id uuid, p_user_id uuid)
returns board_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.board_members
  where board_id = p_board_id and user_id = p_user_id
  limit 1;
$$;

create or replace function public.is_board_member(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.board_members
    where board_id = p_board_id and user_id = auth.uid()
  );
$$;

create or replace function public.can_edit_board(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.board_role_for(p_board_id, auth.uid()) in ('owner', 'admin', 'member'),
    false
  );
$$;

create or replace function public.can_manage_board(p_board_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    public.board_role_for(p_board_id, auth.uid()) in ('owner', 'admin'),
    false
  );
$$;

-- Convenience: board id that owns a list / card
create or replace function public.board_of_list(p_list_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select board_id from public.lists where id = p_list_id;
$$;

create or replace function public.board_of_card(p_card_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select l.board_id
  from public.cards c
  join public.lists l on l.id = c.list_id
  where c.id = p_card_id;
$$;

-- ---------- profiles -------------------------------------------------
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

drop policy if exists "profiles_update_self" on public.profiles;
create policy "profiles_update_self"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ---------- boards ---------------------------------------------------
drop policy if exists "boards_select_member" on public.boards;
create policy "boards_select_member"
  on public.boards for select
  to authenticated
  using (owner_id = auth.uid() or public.is_board_member(id));

drop policy if exists "boards_insert_self" on public.boards;
create policy "boards_insert_self"
  on public.boards for insert
  to authenticated
  with check (owner_id = auth.uid());

drop policy if exists "boards_update_manager" on public.boards;
create policy "boards_update_manager"
  on public.boards for update
  to authenticated
  using (public.can_manage_board(id))
  with check (public.can_manage_board(id));

drop policy if exists "boards_delete_owner" on public.boards;
create policy "boards_delete_owner"
  on public.boards for delete
  to authenticated
  using (owner_id = auth.uid());

-- ---------- board_members -------------------------------------------
drop policy if exists "members_select_member" on public.board_members;
create policy "members_select_member"
  on public.board_members for select
  to authenticated
  using (public.is_board_member(board_id) or user_id = auth.uid());

drop policy if exists "members_insert_manager" on public.board_members;
create policy "members_insert_manager"
  on public.board_members for insert
  to authenticated
  with check (public.can_manage_board(board_id));

drop policy if exists "members_update_manager" on public.board_members;
create policy "members_update_manager"
  on public.board_members for update
  to authenticated
  using (public.can_manage_board(board_id))
  with check (public.can_manage_board(board_id));

drop policy if exists "members_delete_manager" on public.board_members;
create policy "members_delete_manager"
  on public.board_members for delete
  to authenticated
  using (public.can_manage_board(board_id) and role <> 'owner');

-- ---------- lists ----------------------------------------------------
drop policy if exists "lists_select_member" on public.lists;
create policy "lists_select_member"
  on public.lists for select
  to authenticated
  using (public.is_board_member(board_id));

drop policy if exists "lists_insert_editor" on public.lists;
create policy "lists_insert_editor"
  on public.lists for insert
  to authenticated
  with check (public.can_edit_board(board_id));

drop policy if exists "lists_update_editor" on public.lists;
create policy "lists_update_editor"
  on public.lists for update
  to authenticated
  using (public.can_edit_board(board_id))
  with check (public.can_edit_board(board_id));

drop policy if exists "lists_delete_editor" on public.lists;
create policy "lists_delete_editor"
  on public.lists for delete
  to authenticated
  using (public.can_edit_board(board_id));

-- ---------- cards ----------------------------------------------------
drop policy if exists "cards_select_member" on public.cards;
create policy "cards_select_member"
  on public.cards for select
  to authenticated
  using (public.is_board_member(public.board_of_list(list_id)));

drop policy if exists "cards_insert_editor" on public.cards;
create policy "cards_insert_editor"
  on public.cards for insert
  to authenticated
  with check (
    created_by = auth.uid()
    and public.can_edit_board(public.board_of_list(list_id))
  );

drop policy if exists "cards_update_editor" on public.cards;
create policy "cards_update_editor"
  on public.cards for update
  to authenticated
  using (public.can_edit_board(public.board_of_list(list_id)))
  with check (public.can_edit_board(public.board_of_list(list_id)));

drop policy if exists "cards_delete_editor" on public.cards;
create policy "cards_delete_editor"
  on public.cards for delete
  to authenticated
  using (public.can_edit_board(public.board_of_list(list_id)));

-- ---------- card_comments -------------------------------------------
drop policy if exists "comments_select_member" on public.card_comments;
create policy "comments_select_member"
  on public.card_comments for select
  to authenticated
  using (public.is_board_member(public.board_of_card(card_id)));

drop policy if exists "comments_insert_editor" on public.card_comments;
create policy "comments_insert_editor"
  on public.card_comments for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and public.can_edit_board(public.board_of_card(card_id))
  );

drop policy if exists "comments_delete_own_or_manager" on public.card_comments;
create policy "comments_delete_own_or_manager"
  on public.card_comments for delete
  to authenticated
  using (
    user_id = auth.uid()
    or public.can_manage_board(public.board_of_card(card_id))
  );


-- =====================================================================
-- 9b. RLS hardening (mirrors supabase/migrations/20261205130000_rls_hardening.sql)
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
-- 9c. Checklists and labels
--     (mirrors supabase/migrations/20261205140000_checklists_labels.sql)
-- =====================================================================

-- ------------------------------ checklists ---------------------------
create table if not exists public.checklists (
  id         uuid primary key default gen_random_uuid(),
  card_id    uuid not null references public.cards (id) on delete cascade,
  title      text not null default 'Checklist'
             check (char_length(trim(title)) between 1 and 120),
  position   numeric(20, 10) not null default 1000,
  created_at timestamptz not null default now()
);

create index if not exists checklists_card_idx on public.checklists (card_id, position);

create table if not exists public.checklist_items (
  id             uuid primary key default gen_random_uuid(),
  checklist_id   uuid not null references public.checklists (id) on delete cascade,
  text           text not null check (char_length(trim(text)) between 1 and 300),
  is_completed   boolean not null default false,
  position       numeric(20, 10) not null default 1000,
  created_at     timestamptz not null default now()
);

create index if not exists checklist_items_checklist_idx
  on public.checklist_items (checklist_id, position);

-- -------------------------------- labels -----------------------------
create table if not exists public.labels (
  id         uuid primary key default gen_random_uuid(),
  board_id   uuid not null references public.boards (id) on delete cascade,
  name       text not null check (char_length(trim(name)) between 1 and 40),
  color      text not null default 'blue'
             check (color in ('red', 'orange', 'yellow', 'green', 'blue', 'purple')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists labels_board_name_unique
  on public.labels (board_id, lower(name));

drop trigger if exists labels_set_updated_at on public.labels;
create trigger labels_set_updated_at
  before update on public.labels
  for each row execute function public.set_updated_at();

create table if not exists public.card_labels (
  card_id    uuid not null references public.cards (id) on delete cascade,
  label_id   uuid not null references public.labels (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (card_id, label_id)
);

-- ------------------------- board resolution helpers ------------------
create or replace function public.board_of_checklist(p_checklist_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.board_of_card(c.card_id)
  from public.checklists c
  where c.id = p_checklist_id;
$$;

create or replace function public.board_of_checklist_item(p_item_id uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select public.board_of_checklist(i.checklist_id)
  from public.checklist_items i
  where i.id = p_item_id;
$$;

-- -------------------------------- RLS --------------------------------
alter table public.checklists      enable row level security;
alter table public.checklist_items enable row level security;
alter table public.labels          enable row level security;
alter table public.card_labels     enable row level security;

-- checklists
drop policy if exists "checklists_select_member" on public.checklists;
create policy "checklists_select_member"
  on public.checklists for select to authenticated
  using (public.is_board_member(public.board_of_card(card_id)));

drop policy if exists "checklists_insert_editor" on public.checklists;
create policy "checklists_insert_editor"
  on public.checklists for insert to authenticated
  with check (public.can_edit_board(public.board_of_card(card_id)));

drop policy if exists "checklists_update_editor" on public.checklists;
create policy "checklists_update_editor"
  on public.checklists for update to authenticated
  using (public.can_edit_board(public.board_of_card(card_id)))
  with check (public.can_edit_board(public.board_of_card(card_id)));

drop policy if exists "checklists_delete_editor" on public.checklists;
create policy "checklists_delete_editor"
  on public.checklists for delete to authenticated
  using (public.can_edit_board(public.board_of_card(card_id)));

-- checklist items
drop policy if exists "checklist_items_select_member" on public.checklist_items;
create policy "checklist_items_select_member"
  on public.checklist_items for select to authenticated
  using (public.is_board_member(public.board_of_checklist(checklist_id)));

drop policy if exists "checklist_items_insert_editor" on public.checklist_items;
create policy "checklist_items_insert_editor"
  on public.checklist_items for insert to authenticated
  with check (public.can_edit_board(public.board_of_checklist(checklist_id)));

drop policy if exists "checklist_items_update_editor" on public.checklist_items;
create policy "checklist_items_update_editor"
  on public.checklist_items for update to authenticated
  using (public.can_edit_board(public.board_of_checklist(checklist_id)))
  with check (public.can_edit_board(public.board_of_checklist(checklist_id)));

drop policy if exists "checklist_items_delete_editor" on public.checklist_items;
create policy "checklist_items_delete_editor"
  on public.checklist_items for delete to authenticated
  using (public.can_edit_board(public.board_of_checklist(checklist_id)));

-- labels
drop policy if exists "labels_select_member" on public.labels;
create policy "labels_select_member"
  on public.labels for select to authenticated
  using (public.is_board_member(board_id));

drop policy if exists "labels_insert_editor" on public.labels;
create policy "labels_insert_editor"
  on public.labels for insert to authenticated
  with check (public.can_edit_board(board_id));

drop policy if exists "labels_update_editor" on public.labels;
create policy "labels_update_editor"
  on public.labels for update to authenticated
  using (public.can_edit_board(board_id))
  with check (public.can_edit_board(board_id));

drop policy if exists "labels_delete_editor" on public.labels;
create policy "labels_delete_editor"
  on public.labels for delete to authenticated
  using (public.can_edit_board(board_id));

-- card <-> label
drop policy if exists "card_labels_select_member" on public.card_labels;
create policy "card_labels_select_member"
  on public.card_labels for select to authenticated
  using (public.is_board_member(public.board_of_card(card_id)));

drop policy if exists "card_labels_insert_editor" on public.card_labels;
create policy "card_labels_insert_editor"
  on public.card_labels for insert to authenticated
  with check (public.can_edit_board(public.board_of_card(card_id)));

drop policy if exists "card_labels_delete_editor" on public.card_labels;
create policy "card_labels_delete_editor"
  on public.card_labels for delete to authenticated
  using (public.can_edit_board(public.board_of_card(card_id)));

grant select, insert, update, delete on public.checklists, public.checklist_items,
  public.labels, public.card_labels to authenticated;

-- =====================================================================
-- 10. Grants (Supabase defaults, restated for clarity)
-- =====================================================================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant execute on all functions in schema public to authenticated;

-- =====================================================================
-- Done. Verify with:
--   select table_name from information_schema.tables
--   where table_schema = 'public' order by 1;
-- =====================================================================
