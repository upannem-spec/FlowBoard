import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    title: 'Boards, columns, cards',
    body: 'Structure work the way you think about it. Drag a card and the new order is written to PostgreSQL.',
  },
  {
    title: 'Roles that mean something',
    body: 'Owner, admin, member and viewer. Enforced by the API and by row-level security in the database.',
  },
  {
    title: 'Online database',
    body: 'Every board and card lives in Supabase PostgreSQL, not in your browser. Open it on any device.',
  },
  {
    title: 'Documented REST API',
    body: '30 endpoints with JWT auth, schema validation and one consistent error format.',
  },
];

const STEPS = [
  { title: 'Create an account', body: 'Email and password, handled by Supabase Auth.' },
  { title: 'Make a board', body: 'It arrives with To Do, In Progress and Done already in place.' },
  { title: 'Invite your team', body: 'Give each person the role they need. Viewers can read but never write.' },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <>
      <nav className="landing-nav">
        <Link to="/" className="workspace">
          <span className="workspace-mark">FB</span>
          <span className="workspace-name">FlowBoard</span>
        </Link>
        <div className="landing-links">
          {user ? (
            <Link to="/dashboard" className="btn btn-primary">
              Open my boards
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost">
                Sign in
              </Link>
              <Link to="/register" className="btn btn-primary">
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="landing">
        <section className="hero">
          <div>
            <span className="eyebrow">Capstone project · Full stack</span>
            <h1>Project work, visible at a glance.</h1>
            <p>
              FlowBoard is a Kanban board for small teams: columns for stages, cards for work, and a
              database that remembers everything. React on the front, Express and Supabase
              PostgreSQL behind it.
            </p>
            <div className="hero-actions">
              <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary">
                {user ? 'Open my boards' : 'Create a free account'}
              </Link>
              <a href="#how" className="btn btn-secondary">
                How it works
              </a>
            </div>
            <p className="hero-note">No card details. One account, unlimited boards.</p>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="visual-bar">
              <span className="visual-dot" />
              <span className="visual-dot" />
              <span className="visual-dot" />
              <span className="visual-title">Capstone Sprint</span>
            </div>
            <div className="visual-body">
              <div className="visual-col">
                <span className="visual-col-title">To do</span>
                <div className="visual-card">Write the README</div>
                <div className="visual-card tall">Postman collection</div>
                <div className="visual-card">Seed the demo data</div>
              </div>
              <div className="visual-col">
                <span className="visual-col-title">In progress</span>
                <div className="visual-card tall">Wire up RLS policies</div>
                <div className="visual-card">Card drag &amp; drop</div>
              </div>
              <div className="visual-col">
                <span className="visual-col-title">Done</span>
                <div className="visual-card">Design the schema</div>
                <div className="visual-card tall">Deploy the API</div>
              </div>
            </div>
          </div>
        </section>

        <section className="features">
          {FEATURES.map((feature, index) => (
            <article className="feature" key={feature.title}>
              <span className="feature-index">{String(index + 1).padStart(2, '0')}</span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </section>

        <section className="steps" id="how">
          <h2>Three steps to a working board</h2>
          <div className="steps-grid">
            {STEPS.map((step, index) => (
              <div className="step" key={step.title}>
                <span className="step-num">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.body}</p>
              </div>
            ))}
          </div>
        </section>

        <footer className="landing-foot">
          <span>Built with React, Express and Supabase PostgreSQL.</span>
          <span className="stack-list">
            <span>react</span>
            <span>node</span>
            <span>express</span>
            <span>postgres</span>
            <span>jwt</span>
          </span>
        </footer>
      </main>
    </>
  );
}
