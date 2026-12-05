-- =====================================================================
--  OPTIONAL demo data.
--  Run this AFTER you have registered at least one user through the app
--  (or created one in Authentication -> Users).
--
--  Replace the e-mail below with a real user from your project, then run.
-- =====================================================================
do $$
declare
  v_user_id uuid;
  v_board_id uuid;
  v_todo uuid;
  v_doing uuid;
  v_done uuid;
begin
  select id into v_user_id from public.profiles where email = 'demo@example.com';

  if v_user_id is null then
    raise notice 'No profile found for demo@example.com - register that user first.';
    return;
  end if;

  insert into public.boards (title, description, background, owner_id)
  values ('Capstone Sprint Board', 'Demo board created by seed.sql', 'ocean', v_user_id)
  returning id into v_board_id;

  insert into public.lists (board_id, title, position) values (v_board_id, 'To Do', 1000) returning id into v_todo;
  insert into public.lists (board_id, title, position) values (v_board_id, 'In Progress', 2000) returning id into v_doing;
  insert into public.lists (board_id, title, position) values (v_board_id, 'Done', 3000) returning id into v_done;

  insert into public.cards (list_id, title, description, position, priority, created_by, due_date)
  values
    (v_todo,  'Design database schema',  'profiles, boards, board_members, lists, cards, card_comments', 1000, 'high',   v_user_id, current_date + 3),
    (v_todo,  'Write Postman collection', 'Cover every REST endpoint with assertions',                  2000, 'medium', v_user_id, current_date + 5),
    (v_doing, 'Build REST API',          'Express + supabase-js, JWT auth, zod validation',             1000, 'urgent', v_user_id, current_date + 2),
    (v_done,  'Set up Supabase project', 'Online PostgreSQL provisioned',                               1000, 'low',    v_user_id, current_date - 1);
end $$;
