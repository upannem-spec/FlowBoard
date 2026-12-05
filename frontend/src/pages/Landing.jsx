import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const NAV_LINKS = ['Features', 'Solutions', 'Plans', 'Pricing', 'Resources'];

const FEATURES = [
  {
    icon: '\u25A6',
    title: 'Boards, lists, cards',
    body: 'Organise work the way you think. Drag a card to the next column and the new order is saved.',
  },
  {
    icon: '\u2691',
    title: 'Bring your team in',
    body: 'Invite people as owner, admin, member or viewer. Permissions are enforced on the server.',
  },
  {
    icon: '\u2191',
    title: 'Never lose the thread',
    body: 'Due dates, priorities, labels and checklists with live progress — all stored in PostgreSQL.',
  },
];

export default function Landing() {
  useDocumentTitle('Log in or sign up');
  const { user, booting } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const year = new Date().getFullYear();

  if (!booting && user) return <Navigate to="/dashboard" replace />;

  const start = (event) => {
    event.preventDefault();
    const value = email.trim();

    if (!value) {
      setError('Enter your email to get started.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      setError('That does not look like an email address.');
      return;
    }

    setError('');
    navigate('/register?email=' + encodeURIComponent(value));
  };

  return (
    <div className="mk">
      <header className="mk-nav">
        <Link to="/" className="mk-logo" aria-label="FlowBoard home">
          <span className="mk-logo-mark">FB</span>
          <span className="mk-logo-text">
            <span className="mk-logo-eyebrow">FLOWBOARD</span>
            <span className="mk-logo-name">FlowBoard</span>
          </span>
        </Link>

        <nav className="mk-links" aria-label="Main">
          {NAV_LINKS.map((label) => (
            <a key={label} href="#features" className="mk-link">
              {label} <span className="caret" aria-hidden="true">&#9662;</span>
            </a>
          ))}
        </nav>

        <div className="mk-nav-right">
          <button
            type="button"
            className="theme-toggle"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Light mode' : 'Dark mode'}
            style={{ background: '#F1F2F4', color: '#172B4D', border: '1px solid #DCDFE4' }}
          >
            <span aria-hidden="true">{isDark ? '\u2600\uFE0E' : '\u263D\uFE0E'}</span>
          </button>
          <Link to="/login" className="mk-login">
            Log in
          </Link>
          <Link to="/register" className="mk-cta-nav">
            Get FlowBoard for free
          </Link>
        </div>
      </header>

      <div className="mk-announce">
        Plan, assign and track work in one place — now with checklists and colour-coded labels.{' '}
        <Link to="/register">Learn more</Link>.
      </div>

      <section className="mk-hero">
        <div className="mk-hero-copy">
          <h1>
            Capture, organize, and tackle your <span style={{ whiteSpace: 'nowrap' }}>to-dos</span>{' '}
            from anywhere.
          </h1>
          <p className="mk-hero-sub">
            Escape the clutter and chaos — unleash your productivity with boards, lists and cards
            that stay in sync.
          </p>

          <form className="mk-form" onSubmit={start} noValidate>
            <input
              className="mk-input"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email"
              aria-label="Email address"
              autoComplete="email"
            />
            <button type="submit" className="mk-submit">
              Sign up - it&apos;s free!
            </button>
          </form>
          {error ? <p className="mk-error">{error}</p> : null}

          <p className="mk-legal">
            By entering my email, I acknowledge the{' '}
            <a href="#features">Privacy Policy</a> and agree to the{' '}
            <a href="#features">Terms of Service</a>.
          </p>
        </div>

        <div className="mk-visual" aria-hidden="true">
          <div className="mk-glow" />

          <div className="mk-phone">
            <div className="mk-phone-screen">
              <div className="mk-phone-status">
                <span>9:41</span>
                <span>&#9679;&#9679;&#9679;</span>
              </div>
              <div className="mk-phone-title">
                Inbox <span className="dots">&#8943;</span>
              </div>

              <div className="mk-mini is-blue">
                Your stay in Austin
                <div className="mk-mini-meta">
                  <span>&#9993;</span>
                  <span>&#9636;</span>
                  <span>&#10697;</span>
                </div>
              </div>

              <div className="mk-mini">
                Prepare analysis of recent campaigns
                <div className="mk-mini-meta">
                  <span>&#9993;</span>
                  <span>&#9636;</span>
                </div>
              </div>

              <div className="mk-mini">
                Marketing presentation got moved up to Friday
                <div className="mk-mini-meta">
                  <span>&#9993;</span>
                  <span>&#10697;</span>
                </div>
              </div>

              <div className="mk-mini is-blue">
                Project poster
                <div className="mk-mini-meta">
                  <span>Confluence</span>
                  <span>Full screen view</span>
                </div>
                <div className="mk-mini-thumb" />
              </div>

              <div className="mk-mini-add">Add card</div>
            </div>
          </div>

          <div className="mk-apps">
            <span className="mk-app" style={{ color: '#F24E1E' }}>&#9670;</span>
            <span className="mk-app" style={{ color: '#611F69' }}>&#10035;</span>
            <span className="mk-app" style={{ color: '#EA4335' }}>&#9993;</span>
          </div>
        </div>
      </section>

      <section className="mk-section" id="features">
        <h2>Everything a small team needs to move work forward</h2>

        <div className="mk-cards">
          {FEATURES.map((feature) => (
            <article className="mk-card" key={feature.title}>
              <span className="mk-card-icon" aria-hidden="true">
                {feature.icon}
              </span>
              <h3>{feature.title}</h3>
              <p>{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="mk-banner">
        <h2>Start organizing today</h2>
        <p>Free to use, no card required. Your boards live in Supabase PostgreSQL.</p>
        <Link to="/register" className="mk-submit" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Get started — it&apos;s free
        </Link>
      </section>

      <footer className="mk-foot">
        <span>FlowBoard &copy; {year}</span>
        <span className="mk-foot-links">
          <Link to="/login">Log in</Link>
          <Link to="/register">Sign up</Link>
          <a href="https://github.com/upannem-spec/FlowBoard">GitHub</a>
        </span>
        <span>React · Express · Supabase PostgreSQL</span>
      </footer>
    </div>
  );
}
