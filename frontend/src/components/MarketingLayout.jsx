import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';

export const NAV = [
  { label: 'Features', to: '/features' },
  { label: 'Solutions', to: '/solutions' },
  { label: 'Plans', to: '/plans' },
  { label: 'Pricing', to: '/pricing' },
  { label: 'Resources', to: '/resources' },
];

/**
 * Shared shell for every public marketing page: the white nav, the blue
 * announcement bar and the footer. Keeps the five content pages consistent
 * without duplicating the header six times.
 */
export default function MarketingLayout({ children }) {
  const { user } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const year = new Date().getFullYear();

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
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => 'mk-link' + (isActive ? ' is-active' : '')}
            >
              {item.label}
            </NavLink>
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

          {user ? (
            <Link to="/dashboard" className="mk-cta-nav">
              Open my boards
            </Link>
          ) : (
            <>
              <Link to="/login" className="mk-login">
                Log in
              </Link>
              <Link to="/register" className="mk-cta-nav">
                Get FlowBoard for free
              </Link>
            </>
          )}
        </div>
      </header>

      <div className="mk-announce">
        Plan, assign and track work in one place — now with checklists and colour-coded labels.{' '}
        <Link to="/features">See what is included</Link>.
      </div>

      {children}

      <footer className="mk-foot">
        <span>FlowBoard &copy; {year}</span>
        <span className="mk-foot-links">
          <Link to="/features">Features</Link>
          <Link to="/solutions">Solutions</Link>
          <Link to="/plans">Plans</Link>
          <Link to="/pricing">Pricing</Link>
          <Link to="/resources">Resources</Link>
          <a href="https://github.com/upannem-spec/FlowBoard">GitHub</a>
        </span>
        <span>React · Express · Supabase PostgreSQL</span>
      </footer>
    </div>
  );
}
