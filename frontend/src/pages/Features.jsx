import { Link } from 'react-router-dom';
import MarketingLayout from '../components/MarketingLayout.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const GROUPS = [
  {
    title: 'Boards, lists and cards',
    body: 'The core of the clone. A board holds ordered lists, a list holds ordered cards. Every position is a numeric column in PostgreSQL, so the order you drag into is the order that comes back after a reload.',
    points: ['Create, rename, recolour, archive and delete boards', 'Six board colours, chosen from a swatch grid', 'Three default lists created by the API, not the browser'],
  },
  {
    title: 'Drag and drop',
    body: 'Cards move between columns with @hello-pangea/dnd. The move is applied to local state immediately, sent to the API, and rolled back with an error toast if the server refuses.',
    points: ['Reorder inside a column or across columns', 'Optimistic update, server resync, automatic rollback', 'Drag pauses while a filter is active so indexes never drift'],
  },
  {
    title: 'Cards that carry detail',
    body: 'A card is not just a title. Open it and you get a full editing surface in a drawer that slides in from the right.',
    points: ['Description, priority (low/medium/high/urgent), due date with overdue highlighting', 'Assignee chosen from the board members', 'Labels, checklists with progress, and a comment thread'],
  },
  {
    title: 'Roles and permissions',
    body: 'Four roles, enforced twice: an explicit check in the Express controller and a Row Level Security policy in PostgreSQL. Hiding a button in the UI is not the security boundary.',
    points: ['Owner: delete the board, change anyone', 'Admin: edit the board, invite and remove members', 'Member: create and move cards · Viewer: read only'],
  },
  {
    title: 'Checklists and labels',
    body: 'Break a card into steps and mark work at a glance. Both are real tables with their own policies, not fields on the card.',
    points: ['Multiple checklists per card with a progress bar', 'Six label colours, created per board, attached per card', 'Deleting a card or board cascades cleanly'],
  },
  {
    title: 'Sessions you can trust',
    body: 'Supabase Auth issues the JWT. The API verifies it on every request, refreshes it silently when it expires, and revokes it on logout.',
    points: ['Register, log in, refresh, log out', 'Session restored after a reload', 'A failed refresh signs you out; a cold server does not'],
  },
];

const ALSO = [
  'Light and dark themes, remembered per browser',
  'Responsive from 375 px phones to desktop',
  'Server-side validation with Zod on every mutation',
  'One consistent JSON error shape across 41 endpoints',
  'Rate limiting on auth and health endpoints',
  'No service-role key anywhere in the codebase',
];

export default function Features() {
  useDocumentTitle('Features');

  return (
    <MarketingLayout>
      <section className="mk-page-head">
        <span className="mk-kicker">Features</span>
        <h1>Everything this clone actually implements</h1>
        <p>
          FlowBoard is a full stack Trello clone: React on the front, an Express REST API in the
          middle, Supabase PostgreSQL behind it. Below is what is built and working — not a roadmap.
        </p>
      </section>

      <section className="mk-section">
        <div className="mk-feature-list">
          {GROUPS.map((group) => (
            <article className="mk-feature-row" key={group.title}>
              <div>
                <h2>{group.title}</h2>
                <p>{group.body}</p>
                <ul className="mk-bullets">
                  {group.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-section mk-section-tint">
        <h2>Also included</h2>
        <ul className="mk-chip-list">
          {ALSO.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="mk-banner">
        <h2>Try it against the real database</h2>
        <p>Register and you get a board with three columns in about ten seconds.</p>
        <Link to="/register" className="mk-submit" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Create a free account
        </Link>
      </section>
    </MarketingLayout>
  );
}
