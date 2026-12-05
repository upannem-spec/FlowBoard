# API Testing with Postman

Two files, both in this folder:

| File | Purpose |
|---|---|
| `postman/FlowBoard.postman_collection.json` | 47 requests in 11 folders, covering all 41 endpoints |
| `postman/FlowBoard.postman_environment.json` | `base_url` plus every variable the run fills in |

## 1. Import

1. Open Postman → **Import**
2. Drag in **both** JSON files (or Import → Folder → select this folder)
3. Top-right environment dropdown → select **FlowBoard Environment**

## 2. Nothing to fill in

Every id is captured by the test scripts as the run goes:

```
login            -> token, refresh_token
GET /auth/me     -> user_id
POST /boards     -> board_id
GET /boards/:id  -> list_id, second_list_id, ordered_ids
POST /lists      -> new_list_id
POST /cards      -> card_id
POST /comments   -> comment_id
POST /checklists -> checklist_id
POST /items      -> checklist_item_id
POST /labels     -> label_id
POST /members    -> member_user_id
```

The only values you might change are the three account variables, and only if you want different
ones: `test_email`, `test_password`, `test_name` (plus `member_email` / `member_password` for the
second account the Members folder creates).

## 3. Run

Collection Runner → **FlowBoard API** → **Run**. Folders execute top to bottom, which matters: the
last folder deletes what the run created.

| Folder | Requests | What it proves |
|---|---|---|
| 01 Health | 1 | Service up, database reachable |
| 02 Auth | 8 | Register, login, token verify, refresh, logout, and two 401 rejections |
| 03 Users | 3 | Profile read/update, user search returns no emails |
| 04 Boards | 4 | List, create (+3 default lists), read, rename |
| 05 Members | 5 | Second account, invite, role change, removal |
| 06 Lists | 4 | Create, rename, re-read (so ordered_ids is complete), reorder |
| 07 Cards | 4 | Create, read, update, move between lists |
| 08 Comments | 2 | Add, list |
| 09 Checklists | 6 | Create, two items, tick, delete item, delete checklist |
| 10 Labels | 5 | List, create, update, attach, detach |
| 11 Cleanup | 5 | Delete comment, card, list, label, board |

## 4. Command line (Newman)

```bash
npm install -g newman

newman run docs/postman/FlowBoard.postman_collection.json \
  -e docs/postman/FlowBoard.postman_environment.json \
  --reporters cli,json --reporter-json-export newman-report.json
```

Run a single folder:

```bash
newman run docs/postman/FlowBoard.postman_collection.json \
  -e docs/postman/FlowBoard.postman_environment.json \
  --folder "02 Auth"
```

## 5. Expected result

**47/47 passing** on a fresh run, roughly 25 seconds plus whatever Render's cold start costs (the
first request can take up to a minute if the free instance was asleep).

Two requests tolerate a second run:

- **Register test user** accepts `201` (first run) or `409` (account exists) — login does the rest
- **Invite the second user** accepts `201` or `409` (already a member)

## 6. If something fails

| Failure | Cause |
|---|---|
| `register: 400 Email address is invalid` | Supabase rejects the domain. Change `test_email` to a real address such as `yourname+postman@gmail.com` |
| `register: 429` | Supabase's built-in mailer is throttled. Turn **Confirm email** off in Authentication → Providers → Email |
| Every authenticated request 401 | The Login request failed, so `token` is empty — fix Login first, then rerun from the top |
| `404` on `/boards/{{board_id}}` | `board_id` is stale from an older run — rerun the whole collection in order |
| First request times out | Render free tier was asleep. Open `/api/health` in a browser, then rerun |
