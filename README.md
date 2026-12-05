# FlowBoard - Kanban Project Management (Trello Clone)

**A full stack web application built with React, Node.js/Express and Supabase PostgreSQL.**

<p>
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue" />
</p>

> **Project category:** Full Stack Web-Based Project
> **Database:** Supabase PostgreSQL (online, Row Level Security enabled)
> **Live demo:** _add your Vercel URL here after deploying_

---

## Table of Contents

1. [Project Title](#1-project-title)
2. [Project Description](#2-project-description)
3. [Problem Statement](#3-problem-statement)
4. [Objectives](#4-objectives)
5. [Project Features](#5-project-features)
6. [Technology Stack](#6-technology-stack)
7. [Frontend Architecture and Technologies](#7-frontend-architecture-and-technologies)
8. [Backend Architecture and Technologies](#8-backend-architecture-and-technologies)
9. [Supabase Database Integration](#9-supabase-database-integration)
10. [Database Schema / Tables](#10-database-schema--tables)
11. [Authentication and Authorization](#11-authentication-and-authorization)
12. [API Endpoints and Documentation](#12-api-endpoints-and-documentation)
13. [AI Integration Details](#13-ai-integration-details-for-ai-based-projects)
14. [Project Folder Structure](#14-project-folder-structure)
15. [Installation and Setup Instructions](#15-installation-and-setup-instructions)
16. [Environment Variables Configuration](#16-environment-variables-configuration)
17. [Application Screenshots](#17-application-screenshots)
18. [Deployment Details](#18-deployment-details)
19. [Future Enhancements](#19-future-enhancements)
20. [References and Documentation](#20-references-and-documentation)

---

## 1. Project Title

**FlowBoard - Kanban Project Management Web Application (Trello Clone)**

## 2. Project Description

FlowBoard is a collaborative Kanban board application. A signed-in user creates boards, the board
is organised into lists (columns), and each list holds cards (tasks). Cards can be dragged between
lists, edited, assigned to a teammate, given a priority and a due date, marked as done, and
discussed through comments.

Everything is persisted in **Supabase PostgreSQL** through a **Node.js/Express REST API**. The
React single-page frontend talks to that API only - it never touches the database directly - so
every read and write passes through server-side validation, authentication and role checks, and is
additionally protected by PostgreSQL Row Level Security.

## 3. Problem Statement

Small student teams and freelancers plan work in spreadsheets, chat threads or on paper. These
tools break down because:

- Task status is not visible at a glance - nobody knows what is "in progress".
- There is no shared, always-available source of truth; a local file or a local database is tied to
  one machine.
- There is no access control: anyone who can open the sheet can edit or delete anything.
- There is no audit trail of who changed what, or who a task belongs to.

FlowBoard solves this with a shared, online, role-aware board where every change is stored in a
managed PostgreSQL database and every request is authorised on the server.

## 4. Objectives

1. Build a working, deployable full stack application - not a static prototype.
2. Provide real user registration and login with server-verified sessions.
3. Store all application data in an **online** Supabase PostgreSQL database.
4. Implement complete CRUD for boards, lists, cards and comments.
5. Implement **role-based access control** (owner, admin, member, viewer) at both the API and the
   database level.
6. Deliver a responsive interface that works on desktop and mobile.
7. Document the system so another developer can clone, configure and run it.

## 5. Project Features

**Accounts**
- Register with full name, e-mail and password (strength rules enforced on client *and* server).
- Log in, log out, silent session refresh, session restored after a page reload.
- Profile page: update display name and job title.

**Boards**
- Create, rename, recolour, archive and delete boards (deleting a board requires the owner role).
- Board dashboard with search, role badges and last-updated time.
- Every new board is created with `To Do`, `In Progress` and `Done` lists.

**Lists**
- Add, rename, reorder and delete lists.
- Position ordering is stored as a numeric column, so order survives a reload.

**Cards**
- Create, edit and delete cards; drag and drop a card to another list or position.
- Fields: title, description, priority (low/medium/high/urgent), due date, assignee, done flag.
- Priority colour coding, due-date chips and assignee avatars on the card face.

**Collaboration**
- Invite a registered user to a board by e-mail and give them a role.
- Change a member's role or remove them (owner and admins only).
- Comment on cards; delete your own comment (admins and owners can delete any comment).

**Engineering**
- Consistent JSON error contract with field-level validation messages.
- Rate limiting on authentication endpoints, security headers via Helmet, strict CORS allow-list.
- Server-side validation with Zod on every mutating endpoint.
- 11 automated unit tests (`node --test`) plus a Postman collection with assertions.

## 6. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Frontend | React | 18.3 | Component-based UI |
| Frontend | React Router | 6.26 | Client-side routing, protected routes |
| Frontend | Vite | 5.4 | Dev server and production build |
| Frontend | CSS (custom) | - | Responsive design system, no UI framework |
| Backend | Node.js | 20 LTS | Runtime |
| Backend | Express | 4.19 | REST API, routing, middleware |
| Backend | @supabase/supabase-js | 2.x | Auth + PostgREST client |
| Backend | Zod | 3.23 | Request validation |
| Backend | Helmet / CORS / express-rate-limit / Morgan | - | Security, CORS, throttling, logging |
| Database | Supabase PostgreSQL | 15 | Online relational database |
| Auth | Supabase Auth (GoTrue) | - | Password hashing, JWT issuing |
| Tooling | Postman / Newman | - | API testing |
| Tooling | Git + GitHub | - | Version control |

## 7. Frontend Architecture and Technologies

**Stack:** React 18 (function components + hooks), React Router 6, Vite, hand-written responsive CSS.

```
src/
├── main.jsx                  React root: Router + AuthProvider + ToastProvider
├── App.jsx                   Route table
├── styles.css                Design tokens, components, layout, breakpoints
├── lib/
│   ├── api.js                The ONLY place that calls fetch()
│   └── format.js             Dates, initials, priority + cover constants
├── context/AuthContext.jsx   Session state, login / register / logout
├── components/
│   ├── AppShell.jsx          Sidebar + top bar shell for signed-in pages
│   ├── Avatar.jsx  Alert.jsx  Modal.jsx  Toast.jsx  ProtectedRoute.jsx
└── pages/                    Landing, Login, Register, Dashboard, Board, Profile, NotFound
```

**Key architectural decisions**

1. **One HTTP layer.** `src/lib/api.js` wraps `fetch`, attaches the `Bearer` token, parses the
   error contract, and refreshes the session once on a `401` before replaying the request. Pages
   never build URLs themselves.
2. **Auth in a context.** `AuthContext` restores the session on a hard refresh by calling
   `GET /api/auth/me`, exposes `login / register / logout`, and lets `<ProtectedRoute>` redirect
   unauthenticated visitors to `/login` while remembering the page they wanted.
3. **Server-driven permissions.** The board payload returns `permissions: { canEdit, canManage,
   canDelete }`. The UI hides controls it cannot use, but the API and RLS remain the real
   authority - a hidden button is not a security control.
4. **Optimistic-feeling drag and drop** using the native HTML5 drag events, with a single
   `PATCH /api/cards/:id/move` call that sends the destination list and index; the server renumbers
   positions so ordering never drifts.
5. **Responsive layout.** CSS Grid for the dashboard, a horizontally scrolling flex row for the
   Kanban board (as in Trello), and breakpoints at 1000 / 860 / 620 px. Below 860 px the sidebar
   becomes a slide-over drawer; below 620 px columns become `84vw` so cards stay readable.
6. **A real design system, not ad-hoc styling.** Colour, spacing, radius and shadow tokens are
   declared once in `:root`; buttons, inputs, badges, cards, the modal, the drawer, toasts and
   skeletons are each defined once and reused. Light surface, one accent, no gradients.
7. **Defensive rendering.** Every list the UI maps over is defaulted (`data.lists ?? []`), the
   edit permission falls back to the board role if the API omits `permissions`, and an empty board
   shows an explicit "add your first column" state instead of a blank canvas.

## 8. Backend Architecture and Technologies

**Stack:** Node.js 20, Express 4 (ES modules), supabase-js, Zod, Helmet, CORS, express-rate-limit, Morgan.

```
src/
├── server.js              Boots HTTP server, graceful shutdown
├── app.js                 Express app: helmet, CORS, JSON, logging, /api/health, routers, error handler
├── config/env.js          Loads and validates environment variables (fails fast)
├── config/supabase.js     Anonymous client + per-request user-scoped client
├── middleware/auth.js     Verifies the Supabase JWT, attaches req.user / req.db
├── middleware/validate.js Zod validation middleware
├── middleware/rateLimit.js Login throttle + global API ceiling
├── middleware/errorHandler.js 404 + central error translation
├── validators/schemas.js  Every request schema in one place
├── services/boardAccess.js Role lookup and authorization guards
├── controllers/           auth, user, board, list, card, comment
├── routes/                Thin routers that compose middleware + controllers
└── utils/                 ApiError, asyncHandler, position helpers
```

**Request lifecycle**

```
HTTP request
  → Helmet / CORS / JSON body parser / Morgan
  → rate limiter
  → router
  → requireAuth ............ verifies JWT with Supabase, builds req.db
  → validate(schema) ....... Zod parse; 400 with field-level details on failure
  → controller ............. assertBoardRole() authorization guard
  → supabase-js query ...... executed as the calling user (RLS applies)
  → JSON response
  → errorHandler ........... ApiError / PostgREST code → consistent JSON
```

**Design notes**

- **No service-role key.** The API forwards the caller's JWT to PostgREST, so PostgreSQL evaluates
  every policy against the real user. Authorization is defence in depth: an explicit role check in
  the controller *and* an RLS policy in the database.
- **Layered authorization helpers** (`assertBoardRole`, `assertListAccess`, `assertCardAccess`)
  resolve "which board does this list/card belong to?" and then apply the role rule in one place.
- **Uniform error contract:** every failure returns
  `{ "error": { "code", "message", "details"? } }`, and PostgREST codes (`PGRST116`, `23505`,
  `42501`, ...) are translated into readable HTTP statuses.
- **Positions, not indexes.** `lists.position` and `cards.position` are `numeric`, so a card can be
  inserted between two others and the API renumbers the affected column when a card moves.

## 9. Supabase Database Integration

Supabase provides three things this project uses:

| Supabase service | Used for |
|---|---|
| **PostgreSQL** (database) | All application tables, indexes, triggers and RLS policies |
| **Auth (GoTrue)** | Password hashing, sign-up, sign-in, JWT access + refresh tokens |
| **PostgREST** (auto REST layer) | The API's data access, called through `supabase-js` with the user's JWT |

**How the application connects**

1. `backend/.env` holds `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
2. `src/config/supabase.js` builds two clients: an **anonymous** one for sign-up / sign-in /
   token verification, and a **user-scoped** one created per request with
   `global.headers.Authorization = Bearer <user access token>`.
3. Every query therefore runs with the caller's identity, and the RLS policies in
   `database/schema.sql` decide which rows are visible or writable.
4. `database/schema.sql` is applied once in the Supabase SQL Editor; `GET /api/health` reports
   `database: "connected"` when the API can reach the project.

**Why this satisfies "online database"**: there is no SQLite file, no local MySQL/PostgreSQL and no
`localStorage` persistence of application data. Boards, lists, cards, comments and profiles exist
only in the hosted Supabase PostgreSQL instance.

## 10. Database Schema / Tables

Six tables in the `public` schema (full DDL in [`database/schema.sql`](database/schema.sql)).

| Table | Columns | Notes |
|---|---|---|
| `profiles` | `id` (PK → auth.users), `email`, `full_name`, `avatar_url`, `job_title`, `created_at`, `updated_at` | Created automatically by the `on_auth_user_created` trigger |
| `boards` | `id`, `title`, `description`, `background`, `owner_id` (→ auth.users), `is_archived`, timestamps | Owner inserted as a member by the `boards_add_owner` trigger |
| `board_members` | `id`, `board_id`, `user_id`, `role` (`owner`/`admin`/`member`/`viewer`), `created_at` | Unique on (`board_id`,`user_id`) - the RBAC table |
| `lists` | `id`, `board_id`, `title`, `position` (numeric), timestamps | Ordered by `position` |
| `cards` | `id`, `list_id`, `title`, `description`, `position`, `priority`, `due_date`, `assignee_id`, `created_by`, `is_done`, timestamps | Cascades from `lists` |
| `card_comments` | `id`, `card_id`, `user_id`, `body`, timestamps | Cascades from `cards` |

**Relationships**

```
auth.users 1---1 profiles
auth.users 1---N boards              (boards.owner_id)
boards     1---N board_members N---1 auth.users     ← role lives here
boards     1---N lists
lists      1---N cards
cards      1---N card_comments
auth.users 1---N cards               (cards.assignee_id, nullable)
```

**Enums:** `board_role ('owner','admin','member','viewer')`,
`card_priority ('low','medium','high','urgent')`.

**Integrity and automation**

- `check` constraints on every title (`char_length(trim(...)) between 1 and N`) and body length.
- `on delete cascade` from `boards` → `lists` → `cards` → `card_comments`, so deleting a board
  leaves no orphans.
- `set_updated_at()` trigger on every table keeps `updated_at` truthful.
- Indexes on `boards.owner_id`, `board_members.user_id`, `lists(board_id, position)`,
  `cards(list_id, position)`, `cards.assignee_id`, `card_comments(card_id, created_at)`.

**Row Level Security** is enabled on all six tables, with helper functions
`board_role_for()`, `is_board_member()`, `can_edit_board()`, `can_manage_board()`,
`board_of_list()` and `board_of_card()` (all `security definer`, so the lookup itself is never
blocked by a policy). Example policies:

```sql
create policy "boards_select_member" on public.boards for select to authenticated
  using (owner_id = auth.uid() or public.is_board_member(id));

create policy "cards_insert_editor" on public.cards for insert to authenticated
  with check (created_by = auth.uid()
              and public.can_edit_board(public.board_of_list(list_id)));
```

## 11. Authentication and Authorization

**Authentication (who you are)**

- Supabase Auth stores passwords (bcrypt) and issues a **JWT access token** (1 hour) plus a
  **refresh token**.
- `POST /api/auth/register` → `POST /api/auth/login` return
  `{ user, session: { accessToken, refreshToken, expiresIn } }`.
- The SPA keeps the access token and refresh token in `localStorage` and sends
  `Authorization: Bearer <accessToken>` on every request.
- `requireAuth` verifies the token with Supabase on **every** protected request
  (`auth.getUser(token)`), so a revoked or expired token stops working immediately.
- **Session management:** on `401` the client calls `POST /api/auth/refresh` once, stores the new
  pair and replays the original request; if the refresh also fails the session is cleared and the
  user is sent to `/login`. A hard refresh restores the session via `GET /api/auth/me`.
- `POST /api/auth/logout` revokes the session server-side and clears local storage.

**Authorization (what you may do)**

| Action | owner | admin | member | viewer |
|---|---|---|---|---|
| Read board, lists, cards, comments | ✅ | ✅ | ✅ | ✅ |
| Create / edit / delete lists and cards, comment | ✅ | ✅ | ✅ | ❌ |
| Edit board, invite / change / remove members | ✅ | ✅ | ❌ | ❌ |
| Delete board | ✅ | ❌ | ❌ | ❌ |

Enforced in three places: the UI hides unusable controls; `assertBoardRole()` in the controller
returns **403** (or **404** for non-members, so board existence is not leaked); and the RLS policies
in PostgreSQL reject the query even if the API were bypassed.

## 12. API Endpoints and Documentation

Base URL: `http://localhost:5000/api` (production: `https://<your-api-host>/api`)
Full reference with request/response bodies: [`docs/API.md`](docs/API.md).
Importable collection: [`postman/`](postman/).

| # | Method | Endpoint | Auth | Description |
|---|---|---|---|---|
| 1 | GET | `/health` | – | Liveness + database reachability |
| 2 | POST | `/auth/register` | – | Create an account |
| 3 | POST | `/auth/login` | – | Sign in, returns JWT pair |
| 4 | POST | `/auth/refresh` | – | Exchange refresh token for a new session |
| 5 | POST | `/auth/logout` | ✅ | Revoke the current session |
| 6 | GET | `/auth/me` | ✅ | Current profile |
| 7 | GET | `/users/me` | ✅ | Read own profile |
| 8 | PATCH | `/users/me` | ✅ | Update name / job title / avatar |
| 9 | GET | `/users?search=` | ✅ | Find a registered user to invite |
| 10 | GET | `/boards` | ✅ | Boards you belong to, with your role |
| 11 | POST | `/boards` | ✅ | Create a board (+3 default lists) |
| 12 | GET | `/boards/:id` | ✅ member | Board + lists + cards + members + permissions |
| 13 | PATCH | `/boards/:id` | ✅ admin/owner | Rename, recolour, archive |
| 14 | DELETE | `/boards/:id` | ✅ owner | Delete board and everything in it |
| 15 | GET | `/boards/:id/members` | ✅ member | Member list with roles |
| 16 | POST | `/boards/:id/members` | ✅ admin/owner | Invite by e-mail |
| 17 | PATCH | `/boards/:id/members/:userId` | ✅ admin/owner | Change a member's role |
| 18 | DELETE | `/boards/:id/members/:userId` | ✅ admin/owner | Remove a member |
| 19 | POST | `/boards/:id/lists` | ✅ editor | Create a list |
| 20 | PATCH | `/boards/:id/lists/reorder` | ✅ editor | Persist list order |
| 21 | PATCH | `/lists/:id` | ✅ editor | Rename a list |
| 22 | DELETE | `/lists/:id` | ✅ editor | Delete a list and its cards |
| 23 | POST | `/lists/:id/cards` | ✅ editor | Create a card |
| 24 | GET | `/cards/:id` | ✅ member | Single card |
| 25 | PATCH | `/cards/:id` | ✅ editor | Update any card field |
| 26 | DELETE | `/cards/:id` | ✅ editor | Delete a card |
| 27 | PATCH | `/cards/:id/move` | ✅ editor | Drag-and-drop: move list + index |
| 28 | GET | `/cards/:id/comments` | ✅ member | Comments on a card |
| 29 | POST | `/cards/:id/comments` | ✅ editor | Add a comment |
| 30 | DELETE | `/comments/:id` | ✅ author/manager | Delete a comment |

"editor" = owner, admin or member.

**Success shapes:** `200` / `201` with a JSON body; `204` with no body on delete.
**Error shape:** `{ "error": { "code": "VALIDATION_ERROR", "message": "...", "details": [{ "field", "message" }] } }`
with `400` validation, `401` unauthenticated, `403` wrong role, `404` missing/not a member,
`409` conflict, `429` throttled, `500` unexpected.

## 13. AI Integration Details (for AI-based projects)

**Not applicable.** FlowBoard is submitted under the **Full Stack Web-Based Project** category and
contains no AI model, no LLM API and no inference layer. No AI documentation is required for this
submission.

## 14. Project Folder Structure

```
trello-clone-capstone/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js
│   │   │   └── supabase.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── board.controller.js
│   │   │   ├── card.controller.js
│   │   │   ├── comment.controller.js
│   │   │   ├── list.controller.js
│   │   │   └── user.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   ├── rateLimit.js
│   │   │   └── validate.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── board.routes.js
│   │   │   ├── card.routes.js
│   │   │   ├── comment.routes.js
│   │   │   ├── index.js
│   │   │   ├── list.routes.js
│   │   │   └── user.routes.js
│   │   ├── services/
│   │   │   └── boardAccess.js
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   ├── asyncHandler.js
│   │   │   └── positions.js
│   │   ├── validators/
│   │   │   └── schemas.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   └── validators.test.js
│   ├── .env.example
│   ├── package-lock.json
│   └── package.json
├── database/
│   ├── README.md
│   ├── schema.sql
│   └── seed.sql
├── docs/
│   ├── screenshots/
│   │   └── README.md
│   ├── API.md
│   └── POSTMAN_TESTING.md
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Alert.jsx
│   │   │   ├── AppShell.jsx
│   │   │   ├── Avatar.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Toast.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── lib/
│   │   │   ├── api.js
│   │   │   └── format.js
│   │   ├── pages/
│   │   │   ├── Board.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Profile.jsx
│   │   │   └── Register.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env.example
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── postman/
│   ├── FlowBoard-API.postman_collection.json
│   └── FlowBoard-Local.postman_environment.json
├── .editorconfig
├── .gitignore
├── LICENSE
├── README.md
├── START-HERE.md
├── package-lock.json
└── package.json
```

**Where each requirement lives**

| Requirement | Location |
|---|---|
| User interface | `frontend/src/pages/`, `frontend/src/components/` |
| Responsive design | `frontend/src/styles.css` (breakpoints at 860 px / 620 px) |
| Login + registration pages | `frontend/src/pages/Login.jsx`, `Register.jsx` |
| Backend / server-side logic | `backend/src/` (controllers, services, middleware) |
| Frontend ↔ backend communication | `frontend/src/lib/api.js` |
| Authentication + authorization | `backend/src/middleware/auth.js`, `backend/src/services/boardAccess.js`, RLS in `database/schema.sql` |
| CRUD operations | `backend/src/controllers/{board,list,card,comment}.controller.js` |
| Online database integration | `backend/src/config/supabase.js` + `database/schema.sql` |
| API tests | `postman/`, `backend/tests/` |

## 15. Installation and Setup Instructions

**Prerequisites:** Node.js 18+ (20 LTS recommended), npm 9+, a free Supabase account, Git.

### Step 1 - Clone

```bash
git clone https://github.com/<your-username>/trello-clone-capstone.git
cd trello-clone-capstone
```

### Step 2 - Create the Supabase project

1. Go to <https://supabase.com/dashboard> → **New project**. Save the database password.
2. Wait for provisioning, then open **SQL Editor → New query**.
3. Paste the entire contents of `database/schema.sql` and click **Run**. It is idempotent.
4. Open **Project Settings → API** and copy:
   - **Project URL** → `SUPABASE_URL`
   - **anon public** key → `SUPABASE_ANON_KEY`
5. **Authentication → Providers → Email**: for an instant demo, turn *Confirm email* off. If you
   leave it on, a new user must click the link in the confirmation e-mail before signing in.

### Step 3 - Backend

```bash
cd backend
cp .env.example .env          # then edit .env with your Supabase URL and anon key
npm install
npm run dev                   # http://localhost:5000
```

Check it: `curl http://localhost:5000/api/health` → `{"status":"ok","database":"connected",...}`

### Step 4 - Frontend

```bash
cd frontend
cp .env.example .env          # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                   # http://localhost:5173
```

### Step 5 - Use the app

1. Open <http://localhost:5173> → **Create account**.
2. You land on the dashboard → **+ New board**.
3. Add cards, drag them between columns, open a card to edit it and comment.
4. To test roles: register a second account in a private window, then on the board click
   **Members → Invite a registered user** with that e-mail.

### Step 6 - Run the tests

```bash
cd backend && npm test                        # 11 unit tests (Zod schemas)
npx newman run ../postman/FlowBoard-API.postman_collection.json \
    -e ../postman/FlowBoard-Local.postman_environment.json
```

## 16. Environment Variables Configuration

**`backend/.env`** (never commit this file - it is in `.gitignore`)

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `SUPABASE_URL` | yes | `https://abcdxyz.supabase.co` | Supabase project URL |
| `SUPABASE_ANON_KEY` | yes | `eyJhbGciOi...` | Public anon key (RLS protects the data) |
| `PORT` | no | `5000` | HTTP port |
| `CORS_ORIGIN` | no | `http://localhost:5173` | Comma-separated allowed browser origins |
| `NODE_ENV` | no | `development` | `production` hides stack traces |

**`frontend/.env`**

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | yes | `http://localhost:5000/api` | Base URL of the Express API |

> **Security:** the Supabase **service-role** key is *not* used anywhere in this project and must
> never be placed in the frontend. The anon key is designed to be public; Row Level Security is what
> protects the data. `.env` files are git-ignored - only `.env.example` files are committed.

## 17. Application Screenshots

Screenshots are stored in [`docs/screenshots/`](docs/screenshots/) (see the README in that folder
for the exact list). Add the PNG files, then uncomment the block below.

| # | Screen | File |
|---|---|---|
| 1 | Landing page | `docs/screenshots/01-landing.png` |
| 2 | Registration page | `docs/screenshots/02-register.png` |
| 3 | Login page | `docs/screenshots/03-login.png` |
| 4 | Boards dashboard | `docs/screenshots/04-dashboard.png` |
| 5 | Kanban board with lists and cards | `docs/screenshots/05-board.png` |
| 6 | Card detail with comments | `docs/screenshots/06-card-modal.png` |
| 7 | Members and roles dialog | `docs/screenshots/07-members.png` |
| 8 | Mobile view (390 px wide) | `docs/screenshots/08-mobile.png` |
| 9 | Supabase table editor showing rows | `docs/screenshots/09-supabase-tables.png` |
| 10 | Postman collection run | `docs/screenshots/10-postman.png` |

<!-- Uncomment once the images are added:

| Login | Dashboard |
|---|---|
| ![Login](docs/screenshots/03-login.png) | ![Dashboard](docs/screenshots/04-dashboard.png) |

| Board | Card detail |
|---|---|
| ![Board](docs/screenshots/05-board.png) | ![Card](docs/screenshots/06-card-modal.png) |

-->

## 18. Deployment Details

| Component | Platform | Notes |
|---|---|---|
| Database + Auth | **Supabase** | Managed PostgreSQL; run `database/schema.sql` once |
| Backend API | **Render** (or Railway / Fly.io) | Root directory `backend`, build `npm install`, start `npm start` |
| Frontend | **Vercel** (or Netlify) | Root directory `frontend`, build `npm run build`, output `dist` |

**Backend on Render**

1. New → **Web Service** → connect the GitHub repo.
2. Root Directory: `backend` · Build: `npm install` · Start: `npm start`.
3. Environment: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `NODE_ENV=production`,
   `CORS_ORIGIN=https://<your-frontend-domain>`.
4. Copy the service URL, e.g. `https://flowboard-api.onrender.com`.

**Frontend on Vercel**

1. New Project → import the repo → Root Directory `frontend`.
2. Framework preset **Vite**; build `npm run build`; output `dist`.
3. Environment variable `VITE_API_URL=https://flowboard-api.onrender.com/api`.
4. Deploy, then add the Vercel domain to `CORS_ORIGIN` on Render and redeploy the API.

**Post-deployment check:** open `<api>/api/health` (expect `database: "connected"`), register a
user on the live site, create a board and refresh the page - the board must still be there, which
proves it is reading from Supabase and not from memory.

## 19. Future Enhancements

- Real-time board updates using Supabase Realtime channels (multi-user drag and drop).
- File attachments on cards via Supabase Storage.
- Labels, checklists and sub-tasks.
- Board activity feed and notifications.
- Pagination / virtual scrolling for boards with thousands of cards.
- Moving tokens from `localStorage` to `httpOnly` cookies with CSRF protection.
- Optional AI layer: a "summarise this board" or "suggest next tasks" endpoint (would move the
  project into the AI Integration category).

## 20. References and Documentation

- React documentation - <https://react.dev/>
- React Router - <https://reactrouter.com/en/main>
- Vite guide - <https://vitejs.dev/guide/>
- Express 4 API reference - <https://expressjs.com/en/4x/api.html>
- Supabase JavaScript client reference - <https://supabase.com/docs/reference/javascript/introduction>
- Supabase Auth (GoTrue) - <https://supabase.com/docs/guides/auth>
- Supabase Row Level Security guide - <https://supabase.com/docs/guides/database/postgres/row-level-security>
- PostgreSQL 15 documentation (numeric types, triggers, policies) - <https://www.postgresql.org/docs/15/>
- Zod documentation - <https://zod.dev/>
- Postman learning centre - <https://learning.postman.com/docs/getting-started/introduction/>
- OWASP Top 10 (authorization and session guidance) - <https://owasp.org/www-project-top-ten/>

---

**Author:** Uday Pannem · **Category:** Full Stack Web-Based Project · **License:** MIT
