# START HERE

Everything you need to get FlowBoard running on your machine. Follow the steps in order —
each one takes a few minutes.

**What this project is:** a Trello-style Kanban board. React frontend → Express REST API →
Supabase PostgreSQL. Full documentation lives in [README.md](README.md).

---

## Checklist

- [ ] Step 1 — Supabase project created and `database/schema.sql` run
- [ ] Step 2 — Backend `.env` filled in, `npm install`, server starts
- [ ] Step 3 — Frontend `.env` filled in, `npm install`, site opens
- [ ] Step 4 — Account registered, board created, page refresh still shows it
- [ ] Step 5 — Postman collection imported and run
- [ ] Step 6 — Pushed to GitHub
- [ ] Step 7 — Deployed (Render + Vercel)

---

## Step 1 — Supabase

1. <https://supabase.com> → **New project**. Pick the region closest to you. Save the database password somewhere safe.
2. Left sidebar → **SQL Editor** → **New query**.
3. Paste the whole of `database/schema.sql` → **Run**. Expect *"Success. No rows returned"*.
4. Left sidebar → **Table Editor**. Confirm six tables exist:
   `profiles`, `boards`, `board_members`, `lists`, `cards`, `card_comments`.
5. Left sidebar → **Settings** → **API Keys**. Copy:
   - **Project URL** → looks like `https://abcdefgh.supabase.co`
   - **Publishable key** → starts with `sb_publishable_` (older projects: the `anon` key starting with `eyJ`)

> Never use the **secret** key (`sb_secret_...`) or the legacy `service_role` key anywhere.
> This project does not need them, and they bypass all database security.

6. Left sidebar → **Authentication** → **Providers** → **Email** → turn **Confirm email** off → Save.
   Without this, every new account must click an e-mail link before it can sign in.

---

## Step 2 — Backend

```bash
cd backend
cp .env.example .env
```

Open `backend/.env` and fill in:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=sb_publishable_your_key_here
PORT=5000
CORS_ORIGIN=http://localhost:5173
NODE_ENV=development
```

`SUPABASE_ANON_KEY` is the variable name used in the code — paste the **publishable** key into it.
It is the modern replacement for the old `anon` key and behaves identically.

```bash
npm install
npm run dev
```

Check it: open <http://localhost:5000/api/health>

```json
{ "status": "ok", "database": "connected" }
```

If `database` shows an error, the URL or key in `.env` is wrong.

---

## Step 3 — Frontend

Open a **second terminal**:

```bash
cd frontend
cp .env.example .env
```

`frontend/.env` should contain:

```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm install
npm run dev
```

Open <http://localhost:5173>.

---

## Step 4 — Prove it works

1. **Create account** with any e-mail and a password of 8+ characters containing a letter and a number.
2. You land on the dashboard → **+ New board** → give it a title.
3. The board opens with `To Do`, `In Progress`, `Done`. Add a card, drag it across a column.
4. **Refresh the page (F5).** The card must still be there — that proves the data is in Supabase,
   not in the browser.
5. Open Supabase → **Table Editor** → `cards`. Your card is in the table.

**Test the roles (this is what evaluators ask about):**

1. Open an incognito window, register a second account.
2. In the first window, open the board → **Members** → invite the second e-mail as **viewer**.
3. Log in as the second account. The board is read-only: no add buttons, and the API returns
   `403 FORBIDDEN` if you try to write.

---

## Step 5 — API tests

```bash
cd backend && npm test
```

Expect `# pass 11`.

Then import both files from `postman/` into Postman, select the **FlowBoard - Local** environment,
and run the folders top to bottom. See [docs/POSTMAN_TESTING.md](docs/POSTMAN_TESTING.md).

---

## Step 6 — GitHub

```bash
git init
git add .
git commit -m "FlowBoard: full stack Kanban board (React + Express + Supabase)"
git branch -M main
git remote add origin https://github.com/<your-username>/trello-clone-capstone.git
git push -u origin main
```

`.env` files are git-ignored — check the repo on GitHub: there must be **no** `.env`, only
`.env.example`. This is an explicit requirement of the brief.

---

## Step 7 — Deploy

Full walkthrough in [README.md → 18. Deployment Details](README.md#18-deployment-details).

| Piece | Platform | Key settings |
|---|---|---|
| API | Render → New **Web Service** | Root Directory `backend`, Build `npm install`, Start `npm start`, env vars `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `NODE_ENV=production`, `CORS_ORIGIN` |
| Site | Vercel → import repo | Root Directory `frontend`, Build `npm run build`, Output `dist`, env var `VITE_API_URL=https://<your-api>.onrender.com/api` |

After the frontend is live, put its exact URL into `CORS_ORIGIN` on Render and redeploy the API.
Mismatched `CORS_ORIGIN` is the single most common reason the deployed site cannot reach the API.

---

## Password reset setup (one-time)

Password reset sends an email through Supabase, so two things must be configured:

1. **Supabase → Authentication → URL Configuration → Redirect URLs** — add
   `https://your-app.vercel.app/reset-password` and `http://localhost:5173/reset-password`
2. **Render → Environment** — set `APP_URL` to your frontend URL (no trailing slash)

If no SMTP is configured, Supabase's built-in mailer is limited to a few messages per hour. That is
enough to test, not to run a demo for a room.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| `Missing required environment variables` on start | `backend/.env` not created or empty — copy `.env.example` again |
| `/api/health` shows `database: "error: Invalid API key"` | Wrong key. Use the **publishable** key, not the secret key |
| `Failed to fetch` in the browser console | Backend not running, or `VITE_API_URL` wrong, or `CORS_ORIGIN` doesn't match the frontend URL exactly |
| Login says *E-mail not confirmed* | Turn **Confirm email** off in Supabase → Authentication → Providers → Email |
| Board is empty after refresh | `database/schema.sql` was not run, or you are pointing at a different Supabase project |
| `relation "public.boards" does not exist` | The SQL file was never run in that project |
| Render deploy fails | Root Directory must be `backend`, start command `npm start` |
| First request after idle takes ~50s | Normal on Render's free tier — the service sleeps. Open `/api/health` before demoing |

---

## Where things live

| I want to… | Go to |
|---|---|
| Change the API logic | `backend/src/controllers/` |
| Change validation rules | `backend/src/validators/schemas.js` |
| Change roles / permissions | `backend/src/services/boardAccess.js` and the RLS policies in `database/schema.sql` |
| Change the look | `frontend/src/styles.css` |
| Add a page | `frontend/src/pages/` + a route in `frontend/src/App.jsx` |
| Read the API reference | `docs/API.md` |
| Understand the database | `database/README.md` |
