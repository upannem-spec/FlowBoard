import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import Avatar from './Avatar.jsx';

const COVER_CLASS = {
  sand: 'cover-sand',
  sage: 'cover-sage',
  mist: 'cover-mist',
  clay: 'cover-clay',
  lilac: 'cover-lilac',
  stone: 'cover-stone',
  // legacy names from earlier boards
  ocean: 'cover-mist',
  sunset: 'cover-clay',
  forest: 'cover-sage',
  grape: 'cover-lilac',
  slate: 'cover-stone',
  candy: 'cover-sand',
};

export default function AppShell({ children, crumbs, boards, onNewBoard }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [fetched, setFetched] = useState([]);

  // Pages that already have the board list pass it in; pages that do not
  // (Profile) get the sidebar filled from here.
  useEffect(() => {
    if (boards && boards.length > 0) return;
    let cancelled = false;
    api
      .listBoards()
      .then((payload) => {
        if (!cancelled) setFetched(Array.isArray(payload.boards) ? payload.boards : []);
      })
      .catch(() => {
        if (!cancelled) setFetched([]);
      });
    return () => {
      cancelled = true;
    };
  }, [boards]);

  const sidebarBoards = boards && boards.length > 0 ? boards : fetched;

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="shell">
      {open ? <div className="sidebar-scrim" onClick={() => setOpen(false)} role="presentation" /> : null}

      <aside className={'sidebar' + (open ? ' open' : '')}>
        <Link to="/dashboard" className="workspace">
          <span className="workspace-mark">FB</span>
          <span className="workspace-name">FlowBoard</span>
        </Link>

        <NavLink to="/dashboard" className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
          Boards
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
          Profile
        </NavLink>

        <div className="nav-label">Your boards</div>
        {sidebarBoards.length === 0 ? (
          <div className="nav-item dim" style={{ cursor: 'default' }}>
            No boards yet
          </div>
        ) : (
          sidebarBoards.slice(0, 12).map((board) => (
            <Link
              key={board.id}
              to={'/boards/' + board.id}
              className={
                'nav-item' +
                (location.pathname === '/boards/' + board.id ? ' active' : '')
              }
            >
              <span className={'nav-dot ' + (COVER_CLASS[board.background] || 'cover-stone')} />
              <span>{board.title}</span>
            </Link>
          ))
        )}

        {onNewBoard ? (
          <button type="button" className="nav-item" onClick={onNewBoard}>
            <span className="dim">+</span> New board
          </button>
        ) : null}

        <div className="sidebar-foot">
          <button type="button" className="user-chip" onClick={() => navigate('/profile')}>
            <Avatar name={user?.fullName || user?.email} size={26} />
            <span className="user-chip-text">
              <span className="user-chip-name">{user?.fullName || 'Account'}</span>
              <span className="user-chip-mail">{user?.email}</span>
            </span>
          </button>
          <button type="button" className="nav-item" onClick={handleLogout}>
            Sign out
          </button>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <button
            type="button"
            className="btn btn-ghost btn-icon mobile-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-label="Toggle navigation"
          >
            &#9776;
          </button>
          <div className="topbar-crumbs">{crumbs}</div>
          <div className="spacer" />
        </header>
        {children}
      </div>
    </div>
  );
}
