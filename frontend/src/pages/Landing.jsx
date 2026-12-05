import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

const FEATURES = [
  {
    icon: '\u25A6',
    title: 'Boards',
    body: 'Columns for every stage, cards for every task. Drag work forward and the order is saved to PostgreSQL.',
  },
  {
    icon: '\u2691',
    title: 'Collaborate',
    body: 'Invite teammates with owner, admin, member or viewer roles. Permissions are enforced in the API and the database.',
  },
  {
    icon: '\u2191',
    title: 'Track Progress',
    body: 'Due dates, priorities, labels and checklists with live progress — so nothing quietly slips.',
  },
];

export default function Landing() {
  const { user, booting } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const year = new Date().getFullYear();

  // A signed-in visitor has no use for the marketing page.
  if (!booting && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand">
          <span className="brand-mark">FB</span>
          <span>FlowBoard</span>
        </Link>
        <div className="topbar-actions">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
          >
            {isDark ? '\u2600' : '\u263D'}
          </button>

          {user ? (
            <Link to="/dashboard" className="btn btn-create">
              Your boards
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn btn-subtle">
                Log in
              </Link>
              <Link to="/register" className="btn btn-create">
                Sign up
              </Link>
            </>
          )}
        </div>
      </header>

      <section className="hero">
        <h1>Organize anything, together</h1>
        <p>FlowBoard helps teams move work forward with boards, lists, and cards.</p>
        <div className="hero-actions">
          <Link to={user ? '/dashboard' : '/register'} className="btn btn-white">
            Get started — it&apos;s free
          </Link>
          <Link to="/login" className="btn btn-outline-white">
            Log in
          </Link>
        </div>
      </section>

      <section className="features">
        {FEATURES.map((feature) => (
          <article className="feature" key={feature.title}>
            <span className="feature-icon" aria-hidden="true">
              {feature.icon}
            </span>
            <h3>{feature.title}</h3>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <footer className="landing-foot">
        <span>FlowBoard &copy; {year}</span>
        <span>React · Express · Supabase PostgreSQL</span>
      </footer>
    </div>
  );
}
