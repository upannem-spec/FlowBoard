import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const FEATURES = [
  {
    title: 'Boards, lists, cards',
    body: 'Organise work exactly like Trello: drag cards between columns and the order is saved to PostgreSQL.',
  },
  {
    title: 'Role-based access',
    body: 'Owners, admins, members and viewers each get the right permissions - enforced by RLS in the database.',
  },
  {
    title: 'Online database',
    body: 'Every board, card and comment lives in Supabase PostgreSQL, not in the browser.',
  },
  {
    title: 'Real REST API',
    body: 'A documented Express API with JWT authentication, validation and consistent error handling.',
  },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <main className="landing">
      <section className="hero">
        <span className="pill">Capstone Project - Full Stack Web Application</span>
        <h1>
          Plan work on a board that <span className="gradient-text">actually saves</span> your progress.
        </h1>
        <p className="hero-sub">
          FlowBoard is a Kanban project management app with real authentication, a Node/Express backend
          and Supabase PostgreSQL storing every card, list and comment.
        </p>
        <div className="hero-actions">
          {user ? (
            <Link to="/dashboard" className="btn btn-primary">
              Go to my boards
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn btn-primary">
                Create a free account
              </Link>
              <Link to="/login" className="btn btn-ghost">
                Sign in
              </Link>
            </>
          )}
        </div>
      </section>

      <section className="feature-grid">
        {FEATURES.map((feature) => (
          <article className="card feature" key={feature.title}>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <section className="stack-strip">
        <span>React</span>
        <span>Node.js</span>
        <span>Express</span>
        <span>Supabase</span>
        <span>PostgreSQL</span>
        <span>JWT</span>
      </section>
    </main>
  );
}
