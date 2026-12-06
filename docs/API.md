# FlowBoard API Reference

Base URL: `http://localhost:5000/api`
Content type: `application/json`
Authentication: `Authorization: Bearer <accessToken>` on every endpoint marked 🔒.

Every error response uses the same shape:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [{ "field": "email", "message": "Enter a valid e-mail address." }]
  }
}
```

| Status | Meaning |
|---|---|
| 200 / 201 | Success (body returned) |
| 204 | Success, no body (delete / logout) |
| 400 | Validation failed |
| 401 | Missing, invalid or expired token |
| 403 | Authenticated but the role is not allowed |
| 404 | Not found, or not a member (existence not disclosed) |
| 409 | Conflict (duplicate e-mail, duplicate member) |
| 429 | Rate limited |
| 500 | Unexpected server or database error |

---

## Health

### GET /health
No auth. Returns service status and database reachability.

```json
{
  "status": "ok",
  "service": "kanban-board-api",
  "version": "1.0.0",
  "environment": "development",
  "database": "connected",
  "timestamp": "2026-12-05T10:00:00.000Z"
}
```

---

## Authentication

### POST /auth/register
No auth. Creates a Supabase Auth user; a `profiles` row is created by a database trigger.

```json
{ "fullName": "Uday Pannem", "email": "uday@example.com", "password": "secret123" }
```

`201`

```json
{
  "message": "Registration successful.",
  "needsEmailConfirmation": false,
  "user": { "id": "uuid", "email": "uday@example.com", "fullName": "Uday Pannem" },
  "session": {
    "accessToken": "eyJhbGciOi...",
    "refreshToken": "v1.Mr7...",
    "tokenType": "bearer",
    "expiresIn": 3600,
    "expiresAt": 1796000000
  }
}
```

`409` if the e-mail already exists. If *Confirm email* is enabled in Supabase, `session` is `null`
and `needsEmailConfirmation` is `true`.

### POST /auth/login
No auth.

```json
{ "email": "uday@example.com", "password": "secret123" }
```

`200` → `{ message, user, session }`. `401 INVALID_CREDENTIALS` on a wrong password.
`403 EMAIL_NOT_CONFIRMED` when the address is unverified.

### POST /auth/refresh
No auth. Exchanges a refresh token for a new session.

```json
{ "refreshToken": "v1.Mr7..." }
```

`200` → `{ message, session }`. `401 INVALID_REFRESH_TOKEN` when it is expired or revoked.

### POST /auth/forgot-password

Public. Rate limited to **3 requests per 15 minutes per IP**.

```json
{ "email": "user@example.com" }
```

Always returns `200` with the same body, whether or not the address exists — the endpoint cannot be
used to discover accounts.

```json
{ "message": "If that email is registered, a reset link has been sent." }
```

Supabase sends the mail. The link points at `${APP_URL}/reset-password`, which must be listed under
**Authentication → URL Configuration → Redirect URLs**. In development the response also carries
`dev_hint` naming that URL.

---

### POST /auth/reset-password

Public. Rate limited to **10 requests per 15 minutes per IP**.

```json
{ "accessToken": "<recovery token from the email link>", "password": "newpassword1" }
```

`accessToken` is the recovery JWT Supabase appends to the redirect
(`#access_token=...&type=recovery`). The password must be 8+ characters with a letter and a number.

`200` → `{ "message": "Password updated successfully." }`

`400 INVALID_RESET_TOKEN` when the link is expired, already used or forged. On success every refresh
token for the account is revoked, so the same link cannot be replayed.

---

### POST /auth/logout 🔒
Revokes the current session. `204` with no body.

### GET /auth/me 🔒
```json
{ "user": { "id": "uuid", "email": "...", "full_name": "...", "job_title": null, "avatar_url": null, "created_at": "..." } }
```

---

## Users

### GET /users/me 🔒
`200` → `{ profile }`

### PATCH /users/me 🔒
Any subset of `fullName`, `jobTitle`, `avatarUrl` (at least one required).

```json
{ "fullName": "Uday P", "jobTitle": "Full Stack Developer" }
```

`200` → `{ message: "Profile updated.", profile }`

### GET /users?search=term 🔒
Finds registered users to invite. `search` needs 2+ characters.

`200` → `{ users: [{ id, email, full_name, avatar_url }] }`

---

## Boards

### GET /boards 🔒
Boards the caller belongs to, newest activity first.

```json
{
  "count": 1,
  "boards": [
    {
      "id": "uuid", "title": "Capstone Sprint", "description": "…", "background": "ocean",
      "owner_id": "uuid", "is_archived": false,
      "created_at": "…", "updated_at": "…", "role": "owner"
    }
  ]
}
```

### POST /boards 🔒
```json
{ "title": "Capstone Sprint", "description": "Final year project", "background": "grape" }
```

`background` ∈ `ocean | sunset | forest | grape | slate | candy`. `201` → `{ message, board }`.
Three default lists (`To Do`, `In Progress`, `Done`) are created automatically.

### GET /boards/:id 🔒 (any member)
Full board payload used by the Kanban screen.

```json
{
  "board": { "id": "…", "title": "…", "role": "owner" },
  "lists": [{ "id": "…", "title": "To Do", "position": 1000 }],
  "cards": [{ "id": "…", "list_id": "…", "title": "…", "priority": "high", "position": 1000, "due_date": null, "assignee_id": null, "is_done": false }],
  "members": [{ "userId": "…", "role": "owner", "fullName": "…", "email": "…" }],
  "permissions": { "canEdit": true, "canManage": true, "canDelete": true }
}
```

`404` when the caller is not a member.

### PATCH /boards/:id 🔒 (admin/owner)
Any subset of `title`, `description`, `background`, `isArchived`. `200` → `{ message, board }`.

### DELETE /boards/:id 🔒 (owner)
Deletes the board and cascades to lists, cards and comments. `204`.

### GET /boards/:id/members 🔒 (any member)
`200` → `{ members: [{ userId, role, joinedAt, fullName, email, avatarUrl }] }`

### POST /boards/:id/members 🔒 (admin/owner)
```json
{ "email": "teammate@example.com", "role": "member" }
```
`role` ∈ `admin | member | viewer`. `201` → `{ message, member }`.
`404` when no registered user has that e-mail; `409` when already a member.

### PATCH /boards/:id/members/:userId 🔒 (admin/owner)
```json
{ "role": "viewer" }
```
`403` when the target is the owner.

### DELETE /boards/:id/members/:userId 🔒 (admin/owner)
`204`. `403` when the target is the owner.

---

## Lists

### POST /boards/:id/lists 🔒 (editor)
```json
{ "title": "Review" }
```
`201` → `{ message, list }`. The new list is appended to the end.

### PATCH /boards/:id/lists/reorder 🔒 (editor)
```json
{ "orderedIds": ["uuid-1", "uuid-2", "uuid-3"] }
```
Renumbers the lists 1000, 2000, 3000 … `400` if an id does not belong to the board.

### PATCH /lists/:id 🔒 (editor)
```json
{ "title": "In Review" }
```

### DELETE /lists/:id 🔒 (editor)
`204`. Cards in the list are deleted by cascade.

---

## Cards

### POST /lists/:id/cards 🔒 (editor)
```json
{
  "title": "Write the README",
  "description": "All 20 sections",
  "priority": "high",
  "dueDate": "2026-12-20",
  "assigneeId": "uuid-of-a-board-member"
}
```
`priority` ∈ `low | medium | high | urgent`; `dueDate` is `YYYY-MM-DD`.
`201` → `{ message, card }`.

### GET /cards/:id 🔒 (any member)
`200` → `{ card }`

### PATCH /cards/:id 🔒 (editor)
Any subset of `title`, `description`, `priority`, `dueDate`, `assigneeId`, `isDone`.

### DELETE /cards/:id 🔒 (editor)
`204`.

### PATCH /cards/:id/move 🔒 (editor)
Drag and drop: destination list plus the zero-based index in that list.

```json
{ "listId": "uuid", "position": 2 }
```

`200` → `{ message, card, orderedIds }`. The destination list is renumbered so positions stay
consistent.

---

## Comments

### GET /cards/:id/comments 🔒 (any member)
`200` → `{ comments: [{ id, cardId, userId, body, createdAt, authorName, authorEmail }] }`

### POST /cards/:id/comments 🔒 (editor)
```json
{ "body": "Moved this to review." }
```
`201` → `{ message, comment }`

### DELETE /comments/:id 🔒 (author, or admin/owner)
`204`. `403` for any other member.

---

## Rate limits

| Scope | Limit |
|---|---|
| `/api/auth/*` | 30 requests / 15 minutes / IP |
| `/api/*` | 600 requests / 15 minutes / IP |

Exceeding a limit returns `429 TOO_MANY_REQUESTS`.

---

## Checklists

### POST /cards/:id/checklists 🔒 (editor)
```json
{ "title": "Acceptance criteria" }
```
`201` → `{ message, checklist: { id, card_id, title, position, created_at, items: [] } }`

### DELETE /checklists/:id 🔒 (editor)
`204`. Items cascade.

### POST /checklists/:id/items 🔒 (editor)
```json
{ "text": "Deployed and reachable" }
```
`201` → `{ message, item: { id, checklist_id, text, is_completed, position, created_at } }`

### PATCH /checklists/:id/items/:itemId 🔒 (editor)
Any of `isCompleted` (boolean) or `text`. `200` → `{ message, item }`.

### DELETE /checklists/:id/items/:itemId 🔒 (editor)
`204`.

---

## Labels

### GET /boards/:id/labels 🔒 (any member)
`200` → `{ labels: [{ id, board_id, name, color, created_at }] }`

### POST /boards/:id/labels 🔒 (editor)
```json
{ "name": "Bug", "color": "red" }
```
`color` ∈ `red | orange | yellow | green | blue | purple`. `201` → `{ message, label }`.
`409` when the board already has a label with that name.

### PUT /boards/:id/labels/:labelId 🔒 (editor)
Any of `name`, `color`. `200` → `{ message, label }`.

### DELETE /boards/:id/labels/:labelId 🔒 (editor)
`204`. Card links cascade.

### POST /cards/:id/labels/:labelId 🔒 (editor)
Attaches a label to a card. `400` if the label belongs to a different board. `201`.

### DELETE /cards/:id/labels/:labelId 🔒 (editor)
`204`.
