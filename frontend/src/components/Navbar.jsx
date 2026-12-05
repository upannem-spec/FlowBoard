import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import Avatar from './Avatar.jsx';

export default function Navbar({ search, onSearchChange, onCreate, onToggleSidebar }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme, isDark } = useTheme();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onDown = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenuOpen(false);
    };
    const onKey = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="topbar">
      {onToggleSidebar ? (
        <button
          type="button"
          className="btn-icon on-dark hamburger"
          onClick={onToggleSidebar}
          aria-label="Open navigation"
        >
          &#9776;
        </button>
      ) : null}

      <Link to={user ? '/dashboard' : '/'} className="brand" aria-label="FlowBoard home">
        <span className="brand-mark">FB</span>
        <span>FlowBoard</span>
      </Link>

      {onSearchChange ? (
        <div className="topbar-search">
          <span className="search-icon" aria-hidden="true">
            &#9906;
          </span>
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search boards…"
            aria-label="Search boards"
          />
        </div>
      ) : null}

      <div className="topbar-actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
          data-theme-state={theme}
        >
          {isDark ? '\u2600' : '\u263D'}
        </button>

        {!user ? (
          <>
            <Link to="/login" className="btn btn-subtle">
              Log in
            </Link>
            <Link to="/register" className="btn btn-create">
              Register
            </Link>
          </>
        ) : (
          <>
            {onCreate ? (
              <button type="button" className="btn btn-create" onClick={onCreate}>
                Create
              </button>
            ) : null}

            <button
              type="button"
              className="btn-icon on-dark"
              aria-label="Notifications"
              title="Notifications"
              onClick={() => window.alert('No new notifications.')}
            >
              &#128276;
            </button>

            <div ref={menuRef} style={{ position: 'relative' }}>
              <button
                type="button"
                className="avatar-btn"
                onClick={() => setMenuOpen((value) => !value)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-label="Account menu"
              >
                <Avatar name={user.fullName || user.email} size={28} />
              </button>

              {menuOpen ? (
                <div className="menu" role="menu" style={{ right: 0 }}>
                  <div className="menu-head">
                    <div className="menu-name">{user.fullName || 'Account'}</div>
                    <div className="menu-mail">{user.email}</div>
                  </div>
                  <button
                    type="button"
                    className="menu-item"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/dashboard');
                    }}
                  >
                    Dashboard
                  </button>
                  <button
                    type="button"
                    className="menu-item"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                  >
                    Profile
                  </button>
                  <button type="button" className="menu-item" role="menuitem" onClick={handleLogout}>
                    Log out
                  </button>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>
    </header>
  );
}
