-- =====================================================================
--  Checklists and labels
--  Adds four tables with RLS, matching the board-role model already used
--  by lists, cards and comments. Idempotent: safe to re-run.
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
