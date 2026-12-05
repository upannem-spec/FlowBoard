# Database

Supabase PostgreSQL is the only database used by this project.

| File | Purpose |
|------|---------|
| `schema.sql` | Creates every table, enum, index, trigger, helper function and RLS policy. Idempotent - safe to re-run. |
| `seed.sql` | Optional demo board / lists / cards for a user that already exists. |

## How to apply

1. Create a project at <https://supabase.com/dashboard>.
2. Open **SQL Editor -> New query**, paste the whole of `schema.sql`, press **Run**.
3. Confirm six tables exist: `profiles`, `boards`, `board_members`, `lists`, `cards`, `card_comments`.
4. Copy **Project URL** and the **anon public** key from *Project Settings -> API* into
   `backend/.env` and `frontend/.env`.

## Entity relationship

```
auth.users 1---1 profiles
auth.users 1---N boards            (boards.owner_id)
boards     1---N board_members N---1 auth.users      <- role lives here
boards     1---N lists
lists      1---N cards
cards      1---N card_comments
auth.users 1---N cards             (cards.assignee_id, nullable)
```

## Roles

`board_role` enum: `owner`, `admin`, `member`, `viewer`.

| Capability | owner | admin | member | viewer |
|---|---|---|---|---|
| View board, lists, cards, comments | yes | yes | yes | yes |
| Create / edit / delete lists and cards, comment | yes | yes | yes | no |
| Edit board, invite / remove members, change roles | yes | yes | no | no |
| Delete board, transfer ownership | yes | no | no | no |

The creator of a board is inserted as `owner` by the `boards_add_owner` trigger, so the
role is never granted by the client.
