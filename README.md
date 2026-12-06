# Trello Clone — FlowBoard

**A full stack Kanban board: React frontend, Node/Express REST API, Supabase PostgreSQL with Row Level Security.**

<p>
  <img alt="React" src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" />
  <img alt="Node" src="https://img.shields.io/badge/Node.js-20-339933?logo=node.js&logoColor=white" />
  <img alt="Express" src="https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white" />
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-blue" />
</p>

> **Live application:** https://flow-board-two-sigma.vercel.app
> **Live API:** https://flowboard-55xk.onrender.com/api
> **API health:** https://flowboard-55xk.onrender.com/api/health
> **Project category:** Full Stack Web-Based Project

> **Free-tier note:** the API runs on Render's free plan and sleeps after ~15 minutes idle. The first
> request after that can take 30–60 seconds. Open `/api/health` once before a demo and everything is
> instant afterwards.

---

## Table of Contents

1. [Project Title](#1-project-title)
2. [Project Description](#2-project-description)
3. [Problem Statement](#3-problem-statement)
4. [Objectives](#4-objectives)
5. [Project Features](#5-project-features)
6. [Technology Stack](#6-technology-stack)
7. [Frontend Architecture](#7-frontend-architecture)
8. [Backend Architecture](#8-backend-architecture)
9. [Supabase Database Integration](#9-supabase-database-integration)
10. [Database Schema / Tables](#10-database-schema--tables)
11. [Authentication and Authorization](#11-authentication-and-authorization)
12. [API Endpoints and Documentation](#12-api-endpoints-and-documentation)
13. [Project Folder Structure](#13-project-folder-structure)
14. [Installation and Setup Instructions](#14-installation-and-setup-instructions)
15. [Environment Variables Configuration](#15-environment-variables-configuration)
16. [Application Screenshots](#16-application-screenshots)
17. [Deployment Details](#17-deployment-details)
18. [Future Enhancements](#18-future-enhancements)
19. [References and Documentation](#19-references-and-documentation)

---

## 1. Project Title

**Trello Clone — FlowBoard: a full stack Kanban project management application**

## 2. Project Description

FlowBoard is a collaborative Kanban board. A signed-in user creates boards, a board holds columns
(lists), and each column holds cards. Cards can be dragged between columns, given a priority, a due
date and an assignee, marked done, organised with colour-coded labels and broken into checklists,
and discussed through comments.

All data is stored in **Supabase PostgreSQL** and reached only through a **Node.js / Express REST
API**. The React single-page application never talks to the database directly, so every read and
write passes through server-side validation, authentication and role checks — and is additionally
protected by PostgreSQL Row Level Security.

## 3. Problem Statement

Small teams and student groups track work in spreadsheets, chat threads or notes apps. Those tools
fail because:

- **Status is invisible.** Nobody can see what is being worked on without opening five files.
- **There is no shared source of truth.** A local file lives on one machine and dies with it.
- **There is no access control.** Anyone who can open the sheet can edit or delete anything.
- **Ownership is unclear.** There is no record of who a task belongs to or who changed it.

FlowBoard solves this with a shared, online, role-aware board: one URL, one database, explicit
roles, and a server that authorises every request.

## 4. Objectives

1. Deliver a working, deployable full stack application — not a static prototype.
2. Provide real registration and login with server-verified sessions.
3. Persist all data in an **online** Supabase PostgreSQL database.
4. Implement complete CRUD for boards, columns, cards, comments, checklists and labels.
5. Implement **role-based access control** at both the API and the database layer.
6. Provide a responsive interface that works from 375 px phones to desktop.
7. Document the system so another developer can clone, configure, run and deploy it.

## 5. Project Features

**Accounts**
- Register with full name, email and password; strength rules enforced on client *and* server.
- Login, logout (revokes the refresh token server-side), silent token refresh, session restored after reload.
- Profile page: edit display name and job title.

**Boards**
- Create, rename, recolour (6 covers), archive and delete boards — delete is owner-only.
- Dashboard with search, role badges and last-updated time.
- Every new board is created with `To Do`, `In Progress` and `Done`.

**Columns (lists)**
- Create, rename, reorder and delete. Position is stored as `numeric`, so order survives a reload.

**Cards**
- Create, edit, delete, drag between columns, keyboard accessible.
- Priority (low / medium / high / urgent), due date with overdue highlighting, assignee, done flag.
- Server-side validation: an assignee must be a member of the board; a card cannot be moved to
  another board's column.

**Labels**
- Board-level labels with a name and one of six colours (red, orange, yellow, green, blue, purple).
- Attach / detach per card; chips render on the card face in the board view.

**Checklists**
- Multiple checklists per card, each with items that can be added, ticked and deleted.
- Live progress (`2 / 5`) and a progress bar per checklist.

**Collaboration**
- Invite a registered user by email and assign a role; change or remove members (owner/admin).
- Comment on cards; delete your own comment (admins and owners can delete any comment).

**Engineering**
- Zod validation on every mutating endpoint; one consistent JSON error contract.
- Rate limiting (separate budget for `/api/health`), Helmet security headers, strict CORS allow-list.
- **Password reset** by emailed link: the request never reveals whether an address is registered,
  the recovery token is single-use, and a successful reset revokes every session.
- **Light and dark themes** driven by CSS custom properties on `<html data-theme>`, with the choice
  persisted in `localStorage` and applied before first paint (no flash).
- 18 automated unit tests (`node --test`: 11 schema + 7 card-ordering) and a 47-request Postman
  collection with assertions.

## 6. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Frontend | React | 18.3 | Component UI |
| Frontend | Vite | 5.4 | Dev server, production build |
| Frontend | React Router | 6.26 | Routing, protected routes |
| Frontend | CSS custom properties (design system) | — | Tokens in `:root`, components, responsive layout |
| Frontend | Inter (Google Fonts) | — | UI typeface, system fallback |
| Frontend | @hello-pangea/dnd | 18.x | Accessible card drag and drop between columns |
| Backend | Node.js | 20 LTS | Runtime |
| Backend | Express | 4.19 | REST API, middleware |
| Backend | @supabase/supabase-js | 2.x | Auth + PostgREST client |
| Backend | Zod | 3.23 | Request validation |
| Backend | Helmet / CORS / express-rate-limit / Morgan | — | Security, CORS, throttling, logging |
| Database | Supabase PostgreSQL | 15 | Online relational database |
| Auth | Supabase Auth (GoTrue) | — | Password hashing (bcrypt) and JWT issuing |
| Tooling | Postman / Newman | — | API testing |
| Tooling | Git + GitHub, Render, Vercel | — | Version control and deployment |

> **Deliberate deviations from a "React + Tailwind + bcrypt" stack:** the styling is a hand-written
> CSS design system (no Tailwind build step), and password hashing is done by Supabase Auth, which
> uses bcrypt internally — the project never touches password hashes, so it ships no `bcrypt` or
> `jsonwebtoken` dependency and no JWT signing secret. Tokens are issued and verified by Supabase.

## 7. Frontend Architecture

**Stack:** React 18 (function components + hooks), React Router 6, Vite, hand-written responsive CSS,
native HTML5 drag and drop.

```
frontend/src/
├── main.jsx                  React root: Router + AuthProvider + ToastProvider
├── App.jsx                   Route table (public + protected)
├── styles.css                Design tokens (:root), components, layout, breakpoints
├── lib/
│   ├── api.js                The ONLY module that calls fetch()
│   └── format.js             Board colours, label colours, dates, initials
├── context/
│   ├── AuthContext.jsx       Session state, login / register / logout / refresh
│   └── ThemeContext.jsx      Light / dark theme, persisted in localStorage
├── components/
│   ├── MarketingLayout.jsx   Shared shell for the six public pages
│   ├── ThemeToggleButton.jsx Light/dark control, used in all three shells
│   ├── PasswordInput.jsx     Password field with a show/hide eye
│   ├── Navbar.jsx            Blue app bar: search, Create, avatar menu
│   ├── Sidebar.jsx           Board list, starred section, active highlight
│   ├── AppShell.jsx          Navbar + Sidebar + content frame
│   ├── ListColumn.jsx        A column: header, cards, add-card form
│   ├── Card.jsx              Card face: labels, due date, priority, checklist count
│   ├── CardDrawer.jsx        Right drawer: description, checklist, comments, side panel
│   ├── Modal.jsx  Alert.jsx  Avatar.jsx  Toast.jsx  ProtectedRoute.jsx
└── pages/                    Landing, Features, Solutions, Plans, Pricing, Resources,
                              Login, Register, Dashboard, Board, Profile, NotFound
```

**Pages**

| Route | Page | Notes |
|---|---|---|
| `/` | Landing | Public marketing page with a CSS-built product preview |
| `/login` | Login | Split layout, inline errors |
| `/register` | Register | Client-side validation mirroring the server rules |
| `/dashboard` | Dashboard | Board grid, search, skeleton loaders, empty state |
| `/boards/:id` | Board | Kanban, filters, card drawer, members dialog |
| `/profile` | Profile | Name and job title |
| `/features` | Features | What the clone implements, grouped by area |
| `/solutions` | Solutions | Audiences and a worked week on a board |
| `/plans` | Plans | Three tiers, with the gaps stated plainly |
| `/pricing` | Pricing | Feature comparison table and FAQ |
| `/resources` | Resources | Links to the API docs, Postman collection, schema, setup |
| `*` | NotFound | 404 with a route back |

**Key decisions**

1. **One HTTP layer.** `lib/api.js` attaches the `Bearer` token, parses the error contract, and on a
   `401` refreshes the session once and replays the request. Pages never build URLs.
2. **Auth in a context.** `AuthContext` restores the session on a hard refresh via `GET /api/auth/me`,
   and `<ProtectedRoute>` remembers where the user was going.
3. **Server-driven permissions.** The board payload returns `permissions: { canEdit, canManage,
   canDelete }`; the UI hides controls it cannot use, but the API and RLS remain the authority.
4. **Defensive rendering.** Every collection is defaulted (`data.lists ?? []`), `canEdit` falls back
   to the board role, and an empty board shows an explicit "add your first column" panel.
5. **Responsive layout.** Grid for the dashboard, horizontally scrolling flex row for the board,
   breakpoints at 1000 / 860 / 620 / 420 px. Below 860 px the sidebar becomes a slide-over drawer.

## 8. Backend Architecture

**Stack:** Node.js 20, Express 4 (ES modules), supabase-js, Zod, Helmet, CORS, express-rate-limit,
Morgan.

```
backend/src/
├── server.js                  Boots the HTTP server, graceful shutdown
├── app.js                     Helmet, CORS, JSON, logging, /api/health, routers, error handler
├── config/
│   ├── env.js                 Loads and validates environment variables (fails fast)
│   └── supabase.js            Anonymous client + per-request user-scoped client
├── middleware/
│   ├── auth.js                Verifies the Supabase JWT, attaches req.user / req.db
│   ├── validate.js            Zod validation middleware
│   ├── rateLimit.js           Auth, health and general API budgets
│   └── errorHandler.js        404 + central error translation
├── validators/schemas.js      Every request schema in one place
├── services/boardAccess.js    Role lookup and authorization guards
├── controllers/               auth, user, board, list, card, comment, checklist, label
├── routes/                    Thin routers composing middleware + controllers
└── utils/                     ApiError, asyncHandler, position helpers
```

**Request lifecycle**

```
request
  → Helmet / CORS / JSON body parser / Morgan
  → rate limiter
  → router
  → requireAuth ............ verifies the JWT with Supabase, builds req.db for that user
  → validate(schema) ....... Zod parse; 400 with field-level details
  → controller ............. assertBoardRole / assertCardAccess / assertListAccess
  → supabase-js query ...... executed as the calling user, so RLS applies
  → JSON response
  → errorHandler ........... ApiError or PostgREST code → consistent JSON
```

**Design notes**

- **No service-role key.** The API forwards the caller's JWT to PostgREST, so PostgreSQL evaluates
  every policy as the real user. Authorisation is defence in depth: an explicit role check in the
  controller *and* an RLS policy in the database.
- **Positions, not indexes.** `lists.position` and `cards.position` are `numeric`; moving a card
  renumbers the destination column inside one request.
- **Uniform errors:** `{ "error": { "code", "message", "details"? } }`, with PostgREST codes
  (`PGRST116`, `23505`, `22P02`, `42501`, …) translated into proper HTTP statuses. Raw database
  errors are logged, never returned.

## 9. Supabase Database Integration

| Supabase service | Used for |
|---|---|
| **PostgreSQL** | All ten tables, indexes, triggers and RLS policies |
| **Auth (GoTrue)** | Password hashing, sign-up, sign-in, JWT access + refresh tokens |
| **PostgREST** | Data access through `supabase-js`, authenticated with the user's JWT |

**How the connection works**

1. `backend/.env` holds `SUPABASE_URL` and `SUPABASE_ANON_KEY` (the publishable key).
2. `config/supabase.js` builds two clients: an **anonymous** one for sign-up / sign-in / token
   verification, and a **user-scoped** one per request
   (`global.headers.Authorization = Bearer <user token>`).
3. Every query therefore runs as the caller, and RLS decides what is visible or writable.
4. Schema changes live in `supabase/migrations/` and are applied with `supabase db push`.

**Why this satisfies the "online database" requirement:** there is no SQLite file, no local
MySQL/PostgreSQL and no browser storage of application data. Boards, columns, cards, labels,
checklists, comments and profiles exist only in the hosted Supabase instance.

## 10. Database Schema / Tables

Ten tables in the `public` schema. Full DDL: [`database/schema.sql`](database/schema.sql) and the
migrations in [`supabase/migrations/`](supabase/migrations).

| # | Table | Columns | Notes |
|---|---|---|---|
| 1 | `profiles` | `id` (PK → auth.users), `email`, `full_name`, `avatar_url`, `job_title`, `created_at`, `updated_at` | Created automatically by the `on_auth_user_created` trigger; email is not editable by clients |
| 2 | `boards` | `id`, `title`, `description`, `background`, `owner_id` (→ auth.users), `is_archived`, `created_at`, `updated_at` | `owner_id` is immutable after creation (trigger) |
| 3 | `board_members` | `id`, `board_id`, `user_id`, `role` (`owner`/`admin`/`member`/`viewer`), `created_at` | Unique on (`board_id`,`user_id`) — the RBAC table |
| 4 | `lists` | `id`, `board_id`, `title`, `position` numeric, `created_at`, `updated_at` | Ordered by `position` |
| 5 | `cards` | `id`, `list_id`, `title`, `description`, `position`, `priority` (`low`/`medium`/`high`/`urgent`), `due_date`, `assignee_id`, `created_by`, `is_done`, `created_at`, `updated_at` | Cascades from `lists` |
| 6 | `card_comments` | `id`, `card_id`, `user_id`, `body`, `created_at`, `updated_at` | Cascades from `cards` |
| 7 | `checklists` | `id`, `card_id`, `title`, `position`, `created_at` | Cascades from `cards` |
| 8 | `checklist_items` | `id`, `checklist_id`, `text`, `is_completed`, `position`, `created_at` | Cascades from `checklists` |
| 9 | `labels` | `id`, `board_id`, `name`, `color` (`red`/`orange`/`yellow`/`green`/`blue`/`purple`), `created_at`, `updated_at` | Unique per board on `lower(name)` |
| 10 | `card_labels` | `card_id`, `label_id`, `created_at` | Composite PK; both sides cascade |

**Relationships**

```
auth.users 1---1 profiles
auth.users 1---N boards                (boards.owner_id)
boards     1---N board_members N---1 auth.users     ← the role lives here
boards     1---N lists
lists      1---N cards
cards      1---N card_comments
cards      1---N checklists 1---N checklist_items
boards     1---N labels
cards     N---N labels                  (through card_labels)
auth.users 1---N cards                  (cards.assignee_id, nullable)
```

**Integrity and automation**

- `check` constraints on every title, body and colour column.
- `on delete cascade` down every parent → child path, so deleting a board leaves no orphans.
- `set_updated_at()` triggers keep `updated_at` truthful.
- Indexes on `boards.owner_id`, `board_members.user_id`, `lists(board_id, position)`,
  `cards(list_id, position)`, `cards.assignee_id`, `card_comments(card_id, created_at)`,
  `checklists(card_id, position)`, `checklist_items(checklist_id, position)`.

**Row Level Security** is enabled on all ten tables, with helper functions
`board_role_for()`, `is_board_member()`, `can_edit_board()`, `can_manage_board()`,
`board_of_list()`, `board_of_card()`, `board_of_checklist()`, `board_of_checklist_item()` — all
`security definer` so a policy lookup never re-enters RLS.

```sql
create policy "boards_select_member" on public.boards for select to authenticated
  using (owner_id = auth.uid() or public.is_board_member(id));

create policy "cards_insert_editor" on public.cards for insert to authenticated
  with check (created_by = auth.uid()
              and public.can_edit_board(public.board_of_list(list_id)));
```

## 11. Authentication and Authorization

**Authentication — who you are**

- Supabase Auth stores passwords (bcrypt) and issues a **JWT access token** (1 hour) plus a refresh token.
- `POST /api/auth/register` and `POST /api/auth/login` return
  `{ user, session: { accessToken, refreshToken, expiresIn } }`.
- The SPA sends `Authorization: Bearer <accessToken>` on every request.
- `requireAuth` verifies the token with Supabase on **every** protected request, so a revoked or
  expired token stops working immediately.
- **Session management:** on a `401` the client calls `POST /api/auth/refresh` once, stores the new
  pair and replays the request; if that fails the session is cleared and the user goes to `/login`.
  A hard refresh restores the session through `GET /api/auth/me`.
- `POST /api/auth/logout` revokes the session at GoTrue and clears local storage.

**Authorization — what you may do**

| Action | owner | admin | member | viewer |
|---|---|---|---|---|
| Read board, columns, cards, comments, labels, checklists | ✅ | ✅ | ✅ | ✅ |
| Create / edit / delete columns and cards, comment, tick checklist items | ✅ | ✅ | ✅ | ❌ |
| Delete your own comment | ✅ | ✅ | ✅ | ✅ |
| Edit board, create labels, invite / change / remove members | ✅ | ✅ | ❌ | ❌ |
| Delete board, transfer ownership | ✅ | ❌ | ❌ | ❌ (not supported) |

Enforced in three places: the UI hides unusable controls; `assertBoardRole()` in the controller
returns **403** (or **404** for non-members, so board existence is not disclosed); and the RLS
policies reject the query even if the API is bypassed. Two escalation paths found in review were
closed by `20261205130000_rls_hardening.sql`: a member with the `admin` role can no longer promote
themselves to `owner` (insert or update), and `boards.owner_id` can no longer be rewritten.

## 12. API Endpoints and Documentation

Base URL: `https://flowboard-55xk.onrender.com/api` (local: `http://localhost:5000/api`)
Full request/response reference: [`docs/API.md`](docs/API.md) · Postman collection: [`docs/postman/`](docs/postman/)

**Health**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/health` | – | Liveness + database reachability (rate limited) |

**Authentication**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | – | Create an account |
| POST | `/auth/login` | – | Sign in, returns the JWT pair |
| POST | `/auth/refresh` | – | Exchange a refresh token for a new session |
| POST | `/auth/forgot-password` | – | Email a recovery link (always 200, no enumeration) |
| POST | `/auth/reset-password` | – | Set a new password from the recovery token |
| POST | `/auth/logout` | ✅ | Revoke the session |
| GET | `/auth/me` | ✅ | Current profile |

**Users**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/users/me` | ✅ | Read own profile |
| PATCH | `/users/me` | ✅ | Update name / job title / avatar |
| GET | `/users?search=` | ✅ | Find a registered user |

**Boards**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/boards` | ✅ | Boards you belong to, with your role |
| POST | `/boards` | ✅ | Create a board (+3 default columns) |
| GET | `/boards/:id` | ✅ member | Board + columns + cards + members + labels + checklists + permissions |
| PATCH | `/boards/:id` | ✅ admin/owner | Rename, recolour, archive |
| DELETE | `/boards/:id` | ✅ owner | Delete the board and everything in it |

**Members**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/boards/:id/members` | ✅ member | Member list with roles |
| POST | `/boards/:id/members` | ✅ admin/owner | Invite by email |
| PATCH | `/boards/:id/members/:userId` | ✅ admin/owner | Change a role |
| DELETE | `/boards/:id/members/:userId` | ✅ admin/owner | Remove a member |

**Columns (lists)**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/boards/:id/lists` | ✅ editor | Create a column |
| PATCH | `/boards/:id/lists/reorder` | ✅ editor | Persist column order |
| PATCH | `/lists/:id` | ✅ editor | Rename |
| DELETE | `/lists/:id` | ✅ editor | Delete (cards cascade) |

**Cards**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/lists/:id/cards` | ✅ editor | Create a card |
| GET | `/cards/:id` | ✅ member | Single card |
| PATCH | `/cards/:id` | ✅ editor | Update any field |
| DELETE | `/cards/:id` | ✅ editor | Delete |
| PATCH | `/cards/:id/move` | ✅ editor | Drag & drop: destination column + index |

**Comments**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/cards/:id/comments` | ✅ member | List comments |
| POST | `/cards/:id/comments` | ✅ editor | Add a comment |
| DELETE | `/comments/:id` | ✅ author/manager | Delete a comment |

**Checklists**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/cards/:id/checklists` | ✅ editor | Create a checklist on a card |
| DELETE | `/checklists/:id` | ✅ editor | Delete a checklist and its items |
| POST | `/checklists/:id/items` | ✅ editor | Add an item |
| PATCH | `/checklists/:id/items/:itemId` | ✅ editor | Toggle `isCompleted` or rename |
| DELETE | `/checklists/:id/items/:itemId` | ✅ editor | Delete an item |

**Labels**

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/boards/:id/labels` | ✅ member | List the board's labels |
| POST | `/boards/:id/labels` | ✅ editor | Create a label (name + colour) |
| PUT | `/boards/:id/labels/:labelId` | ✅ editor | Rename / recolour |
| DELETE | `/boards/:id/labels/:labelId` | ✅ editor | Delete a label |
| POST | `/cards/:id/labels/:labelId` | ✅ editor | Attach a label to a card |
| DELETE | `/cards/:id/labels/:labelId` | ✅ editor | Detach a label |

**43 endpoints.** "editor" = owner, admin or member.
**Errors:** `400` validation, `401` unauthenticated, `403` wrong role, `404` missing / not a member,
`409` conflict, `429` throttled, `500` unexpected — always
`{ "error": { "code", "message", "details"? } }`.

## 13. Project Folder Structure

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
│   │   │   ├── checklist.controller.js
│   │   │   ├── comment.controller.js
│   │   │   ├── label.controller.js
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
│   │   │   ├── checklist.routes.js
│   │   │   ├── comment.routes.js
│   │   │   ├── index.js
│   │   │   ├── list.routes.js
│   │   │   └── user.routes.js
│   │   ├── services/
│   │   │   └── boardAccess.js
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   ├── asyncHandler.js
│   │   │   ├── dbError.js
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
│   ├── postman/
│   │   ├── FlowBoard.postman_collection.json
│   │   └── FlowBoard.postman_environment.json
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
│   │   │   ├── Card.jsx
│   │   │   ├── CardDrawer.jsx
│   │   │   ├── ErrorBoundary.jsx
│   │   │   ├── ListColumn.jsx
│   │   │   ├── MarketingLayout.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── PasswordInput.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── ThemeToggleButton.jsx
│   │   │   └── Toast.jsx
│   │   ├── context/
│   │   │   ├── AuthContext.jsx
│   │   │   └── ThemeContext.jsx
│   │   ├── lib/
│   │   │   ├── api.js
│   │   │   ├── boardOrder.js
│   │   │   ├── format.js
│   │   │   └── useDocumentTitle.js
│   │   ├── pages/
│   │   │   ├── Board.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Features.jsx
│   │   │   ├── Landing.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── NotFound.jsx
│   │   │   ├── Plans.jsx
│   │   │   ├── Pricing.jsx
│   │   │   ├── Profile.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Resources.jsx
│   │   │   └── Solutions.jsx
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── tests/
│   │   └── boardOrder.test.js
│   ├── .env.example
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── supabase/
│   ├── .temp/
│   │   ├── cli-latest
│   │   ├── gotrue-version
│   │   ├── linked-project.json
│   │   ├── pooler-url
│   │   ├── postgres-version
│   │   ├── project-ref
│   │   ├── rest-version
│   │   ├── storage-migration
│   │   └── storage-version
│   ├── migrations/
│   │   ├── 20261205120000_init_schema.sql
│   │   ├── 20261205130000_rls_hardening.sql
│   │   └── 20261205140000_checklists_labels.sql
│   └── config.jsonc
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
| User interface | `frontend/src/pages`, `frontend/src/components` |
| Responsive design | `frontend/src/styles.css` (breakpoints 1000 / 860 / 620 / 420 px) |
| Login + registration pages | `frontend/src/pages/Login.jsx`, `Register.jsx` |
| Backend / server-side logic | `backend/src` (controllers, services, middleware) |
| Frontend ↔ backend communication | `frontend/src/lib/api.js` |
| Authentication + authorization | `backend/src/middleware/auth.js`, `services/boardAccess.js`, RLS in `database/schema.sql` |
| CRUD operations | `backend/src/controllers/*.controller.js` |
| Online database integration | `backend/src/config/supabase.js`, `database/schema.sql`, `supabase/migrations/` |
| API tests | `docs/postman/`, `backend/tests/` |

## 14. Installation and Setup Instructions

**Prerequisites:** Node.js 18+ (20 LTS recommended), npm 9+, a free Supabase account, Git.

### Step 1 — Clone

```bash
git clone https://github.com/upannem-spec/FlowBoard.git
cd FlowBoard
```

### Step 2 — Create the Supabase project

1. <https://supabase.com/dashboard> → **New project**. Save the database password.
2. Open **SQL Editor → New query**, paste all of `database/schema.sql`, click **Run**.
   (Or, with the CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push --yes --remote`.)
3. **Settings → API Keys** → copy the **Project URL** and the **publishable** key (`sb_publishable_…`).
4. **Authentication → Providers → Email** → turn **Confirm email** off for an instant demo.

### Step 3 — Backend

```bash
cd backend
cp .env.example .env      # fill in SUPABASE_URL and SUPABASE_ANON_KEY
npm install
npm run dev               # http://localhost:5000
```

Check: `curl http://localhost:5000/api/health` → `{"status":"ok","database":"connected",...}`

### Step 4 — Frontend

```bash
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev               # http://localhost:5173
```

### Step 5 — Use it

1. **Create account** → you land on the dashboard → **New board**.
2. Add cards, drag them between columns, open a card to edit it, add labels, tick a checklist, comment.
3. To test roles: register a second account in a private window, then **Members → invite** that email
   as **viewer**. The second account sees a read-only board.

### Step 6 — Tests

```bash
cd backend && npm test

npx newman run ../docs/postman/FlowBoard.postman_collection.json \
  -e ../docs/postman/FlowBoard.postman_environment.json
```

## 15. Environment Variables Configuration

**`backend/.env`** — never commit this file (it is in `.gitignore`)

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `SUPABASE_URL` | yes | `https://abcdefgh.supabase.co` | Supabase project URL |
| `SUPABASE_ANON_KEY` | yes | `sb_publishable_...` | Publishable key (RLS protects the data) |
| `PORT` | no | `5000` | HTTP port |
| `CORS_ORIGIN` | no | `http://localhost:5173,https://your-app.vercel.app` | Comma-separated allowed browser origins |
| `NODE_ENV` | no | `development` | `production` hides stack traces |

**`frontend/.env`**

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | yes | `http://localhost:5000/api` | Base URL of the Express API |

> **Security:** the Supabase **secret** / `service_role` key is used nowhere in this project and must
> never be committed or shipped to the browser. The publishable key is designed to be public — RLS is
> what protects the data. `.env` files are git-ignored; only `.env.example` files are committed.

## 16. Application Screenshots

All screenshots live in [`docs/screenshots/`](docs/screenshots) and are captured from the **deployed
site**, not from localhost.

| # | File | What must be visible |
|---|---|---|
| 1 | [`01-landing.png`](docs/screenshots/01-landing.png) | Marketing page: nav with the blue *Get FlowBoard for free* button, announcement bar, hero headline, the email field and both CTAs, the feature cards below |
| 2 | [`02-register.png`](docs/screenshots/02-register.png) | Registration form with all four fields — full name, email, password, confirm password — and the strength meter |
| 3 | [`03-dashboard.png`](docs/screenshots/03-dashboard.png) | "Your Boards" heading, board cards in a grid, navbar showing the user avatar and Create button, sidebar with Dashboard + board list |
| 4 | [`04-board-light.png`](docs/screenshots/04-board-light.png) | A board with three lists (To Do, In Progress, Done), cards inside them, sidebar visible, light theme |
| 5 | [`05-board-dark.png`](docs/screenshots/05-board-dark.png) | The same board after clicking the moon icon — dark theme throughout |
| 6 | [`06-card-drawer.png`](docs/screenshots/06-card-drawer.png) | The card drawer open from the right: description, checklist with progress bar, comments, and the side panel with labels / due date / priority |
| 7 | [`07-github-readme.png`](docs/screenshots/07-github-readme.png) | The GitHub repository page with the rendered README below the file list — this is the screenshot the submission form asks for |

<!-- Uncomment once the images are committed:

![Landing](docs/screenshots/01-landing.png)
![Dashboard](docs/screenshots/03-dashboard.png)
![Board](docs/screenshots/04-board-light.png)
![Dark mode](docs/screenshots/05-board-dark.png)
![Card detail](docs/screenshots/06-card-drawer.png)

-->

## 17. Deployment Details

| Component | Platform | URL |
|---|---|---|
| Frontend | Vercel | https://flow-board-two-sigma.vercel.app |
| Backend API | Render | https://flowboard-55xk.onrender.com/api |
| Database + Auth | Supabase | hosted PostgreSQL, region closest to the user |

**Backend on Render**

1. New → **Web Service** → connect the GitHub repo.
2. Root Directory `backend` · Build `npm install` · Start `npm start` · Instance Free.
3. Environment: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `NODE_ENV=production`,
   `CORS_ORIGIN=https://flow-board-two-sigma.vercel.app`.
4. Health check: `GET /api/health` must report `"database": "connected"`.

**Frontend on Vercel**

1. New Project → import the repo → Root Directory `frontend`, framework **Vite**.
2. Build `npm run build`, output `dist`.
3. Environment: `VITE_API_URL=https://flowboard-55xk.onrender.com/api`.
4. `frontend/vercel.json` rewrites every path to `index.html` so deep links such as
   `/boards/<id>` survive a refresh.

**Post-deploy check:** open `/api/health`, register on the live site, create a board, add a card,
press F5 — the card must still be there, which proves the data is in Supabase and not in the browser.

## 18. Future Enhancements

- Real-time board updates using Supabase Realtime (multi-user drag and drop).
- File attachments on cards via Supabase Storage.
- Card activity feed, notifications and @mentions.
- Board templates, bulk card actions, CSV export.
- Fractional indexing for card positions instead of renumbering on each move.
- Moving tokens from `localStorage` to `httpOnly` cookies with CSRF protection.
- Automated integration tests against a disposable Supabase branch (access guards, RLS, controller
  error paths — currently only the Zod schemas are covered).

## 19. References and Documentation

- React — <https://react.dev/>
- React Router — <https://reactrouter.com/en/main>
- Vite — <https://vitejs.dev/guide/>
- Express 4 API — <https://expressjs.com/en/4x/api.html>
- Supabase JavaScript client — <https://supabase.com/docs/reference/javascript/introduction>
- Supabase Auth (GoTrue) — <https://supabase.com/docs/guides/auth>
- Supabase Row Level Security — <https://supabase.com/docs/guides/database/postgres/row-level-security>
- Supabase API keys (publishable vs secret) — <https://supabase.com/docs/guides/getting-started/api-keys>
- Supabase CLI reference — <https://supabase.com/docs/reference/cli/installation>
- PostgreSQL 15 documentation — <https://www.postgresql.org/docs/15/>
- Zod — <https://zod.dev/>
- Postman learning centre — <https://learning.postman.com/docs/getting-started/introduction/>
- OWASP Top 10 — <https://owasp.org/www-project-top-ten/>

---

**Author:** Uday Pannem · **Category:** Full Stack Web-Based Project · **License:** MIT
