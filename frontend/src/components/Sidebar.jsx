import { Link, useLocation } from 'react-router-dom';
import { boardColor } from '../lib/format.js';

export default function Sidebar({ boards = [], open, onClose, error }) {
  const location = useLocation();
  const starred = boards.filter((board) => board.starred);
  const rest = boards.filter((board) => !board.starred);

  const renderBoard = (board) => {
    const active = location.pathname === '/boards/' + board.id;
    return (
      <Link
        key={board.id}
        to={'/boards/' + board.id}
        className={'board-link' + (active ? ' active' : '')}
        onClick={onClose}
      >
        <span className="board-dot" style={{ background: boardColor(board.background).base }} />
        <span className="name">{board.title}</span>
      </Link>
    );
  };

  return (
    <>
      {open ? <div className="sidebar-scrim" onClick={onClose} role="presentation" /> : null}
      <aside className={'sidebar' + (open ? ' open' : '')} aria-label="Boards navigation">
        <Link
          to="/dashboard"
          className={'board-link' + (location.pathname === '/dashboard' ? ' active' : '')}
          onClick={onClose}
        >
          <span className="board-dot" style={{ background: 'transparent', fontSize: 12 }}>
            &#8962;
          </span>
          <span className="name">Dashboard</span>
        </Link>

        <div className="sidebar-head" style={{ paddingTop: 14 }}>
          <span className="sidebar-title">Your boards</span>
        </div>

        {error ? (
          <p className="sidebar-empty" title={error.message}>
            Could not load boards.
          </p>
        ) : boards.length === 0 ? (
          <p className="sidebar-empty">No boards yet.</p>
        ) : (
          rest.map(renderBoard)
        )}

        {starred.length > 0 ? (
          <div className="sidebar-section">
            <div className="sidebar-head">
              <span className="sidebar-title">Starred</span>
            </div>
            {starred.map(renderBoard)}
          </div>
        ) : null}

        <div className="sidebar-section">
          <div className="sidebar-head">
            <span className="sidebar-title">Account</span>
          </div>
          <Link
            to="/profile"
            className={'board-link' + (location.pathname === '/profile' ? ' active' : '')}
            onClick={onClose}
          >
            <span className="board-dot" style={{ background: '#97A0AF' }} />
            <span className="name">Profile</span>
          </Link>
        </div>
      </aside>
    </>
  );
}
