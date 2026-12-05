import { Link } from 'react-router-dom';
import MarketingLayout from '../components/MarketingLayout.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const LINKS = [
  {
    title: 'API reference',
    body: 'All 41 endpoints with request and response bodies, status codes and the error contract.',
    href: 'https://github.com/upannem-spec/FlowBoard/blob/main/docs/API.md',
    cta: 'docs/API.md',
  },
  {
    title: 'Postman collection',
    body: '47 requests that capture every id automatically. Import, run, and the whole API is exercised.',
    href: 'https://github.com/upannem-spec/FlowBoard/tree/main/docs/postman',
    cta: 'docs/postman/',
  },
  {
    title: 'Database schema',
    body: 'Ten tables, their constraints, triggers and the Row Level Security policies that guard them.',
    href: 'https://github.com/upannem-spec/FlowBoard/blob/main/database/schema.sql',
    cta: 'database/schema.sql',
  },
  {
    title: 'Setup guide',
    body: 'From an empty Supabase project to a running board, in six steps, with the environment table.',
    href: 'https://github.com/upannem-spec/FlowBoard#14-installation-and-setup-instructions',
    cta: 'README §14',
  },
];

const STACK = [
  ['Frontend', 'React 18, Vite 5, React Router 6, hand-written CSS design system, @hello-pangea/dnd'],
  ['Backend', 'Node.js 20, Express 4 (ESM), Zod validation, Helmet, CORS allow-list, rate limiting'],
  ['Database', 'Supabase PostgreSQL 15 — 10 tables, triggers, indexes, RLS on every table'],
  ['Auth', 'Supabase Auth (GoTrue): bcrypt hashing, JWT access tokens, refresh tokens'],
  ['Deployment', 'Vercel (frontend), Render (API), Supabase (database)'],
  ['Testing', '18 unit tests (node --test) and a 47-request Postman collection'],
];

export default function Resources() {
  useDocumentTitle('Resources');

  return (
    <MarketingLayout>
      <section className="mk-page-head">
        <span className="mk-kicker">Resources</span>
        <h1>Read the source, not a brochure</h1>
        <p>
          Everything about this project is in the public repository: the schema, the policies, the
          controllers, the tests and the API reference.
        </p>
      </section>

      <section className="mk-section">
        <div className="mk-cards mk-cards-2">
          {LINKS.map((link) => (
            <article className="mk-card" key={link.title}>
              <h3>{link.title}</h3>
              <p>{link.body}</p>
              <a className="mk-link-arrow" href={link.href} target="_blank" rel="noreferrer">
                {link.cta} &rarr;
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-section mk-section-tint">
        <h2>The stack, in one table</h2>
        <table className="mk-table">
          <tbody>
            {STACK.map(([layer, detail]) => (
              <tr key={layer}>
                <th scope="row">{layer}</th>
                <td>{detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="mk-section">
        <h2>Check the API yourself</h2>
        <div className="mk-prose">
          <p>
            The health endpoint is public and tells you whether the API can reach the database:
          </p>
          <pre className="mk-code">
{`curl https://flowboard-55xk.onrender.com/api/health

{ "status": "ok", "database": "connected", ... }`}
          </pre>
          <p>
            If it returns <code>503</code> with <code>"status": "degraded"</code>, the free Render
            instance is waking up or Supabase is unreachable. Try again in a minute.
          </p>
        </div>
      </section>

      <section className="mk-banner">
        <h2>Clone it and run it locally</h2>
        <p>The README has the six steps, including the two SQL migrations.</p>
        <a
          className="mk-submit"
          style={{ display: 'inline-flex', alignItems: 'center' }}
          href="https://github.com/upannem-spec/FlowBoard"
          target="_blank"
          rel="noreferrer"
        >
          Open the repository
        </a>
      </section>

      <section className="mk-section" style={{ paddingTop: 0 }}>
        <p className="mk-legal">
          Back to <Link to="/features">features</Link>, <Link to="/solutions">solutions</Link> or{' '}
          <Link to="/pricing">pricing</Link>.
        </p>
      </section>
    </MarketingLayout>
  );
}
