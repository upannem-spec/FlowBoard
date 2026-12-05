# API Testing with Postman

The collection in this folder exercises **every** endpoint of the FlowBoard API with assertions and
automatic variable chaining (`boardId` → `listId` → `cardId` → `commentId`).

| File | Purpose |
|---|---|
| `FlowBoard-API.postman_collection.json` | 30 requests in 6 folders, with test scripts |
| `FlowBoard-Local.postman_environment.json` | `baseUrl`, credentials and id variables |

## 1. Import

1. Postman → **Import** → drag both JSON files in.
2. Select the **FlowBoard - Local** environment in the top-right dropdown.

## 2. Configure

Edit the environment:

| Variable | Value |
|---|---|
| `baseUrl` | `http://localhost:5000/api` (or your Render URL) |
| `email` | a **new** e-mail address for the register test |
| `password` | `secret123` (must contain a letter and a number) |
| `fullName` | any display name |

> Turn **Confirm email** off in Supabase → Authentication → Providers → Email, otherwise the
> login test cannot sign in without clicking the e-mail link first.

## 3. Run in order

Run the folders top to bottom. `01 - Health & Public` needs no account; the rest needs a signed-in
user, which `02 - Authentication` creates.

| Folder | Requests | What it proves |
|---|---|---|
| 01 - Health & Public | 5 | Service is up, database reachable, protected routes return 401, validation returns 400 |
| 02 - Authentication | 6 | Register, login, `me`, refresh, logout, invalid credentials → 401 |
| 03 - Boards CRUD | 5 | Create / list / read / update / archive a board |
| 04 - Lists & Cards | 8 | List create/rename/reorder, card create/read/update/move/delete |
| 05 - Members & RBAC | 4 | Invite a member, change role, forbidden action → 403, remove member |
| 06 - Comments | 3 | Add, list and delete a comment |

## 4. Command line (Newman)

```bash
npm install -g newman

newman run postman/FlowBoard-API.postman_collection.json \
  -e postman/FlowBoard-Local.postman_environment.json \
  --reporters cli,json \
  --reporter-json-export postman/newman-report.json
```

Run a single folder:

```bash
newman run postman/FlowBoard-API.postman_collection.json \
  -e postman/FlowBoard-Local.postman_environment.json \
  --folder "01 - Health & Public"
```

## 5. RBAC checks worth showing in a demo

1. Invite a second account as `viewer`, then sign in as that account and try
   `POST /boards/:id/lists` → **403 FORBIDDEN**.
2. As `member`, try `DELETE /boards/:id` → **403**; as the `owner` it returns **204**.
3. Send any request without a token → **401 UNAUTHORIZED**.
4. Send `POST /auth/register` with `password: "abc"` → **400** with
   `details[0].field = "password"`.
