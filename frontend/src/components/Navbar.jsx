import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from './Avatar.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="navbar">
      <Link to={user ? '/dashboard' : '/'} className="brand">
        <span className="brand-mark">FB</span>
        <span className="brand-name">FlowBoard</span>
      </Link>

      <nav className="nav-links">
        {user ? (
          <>
            <NavLink to="/dashboard" className="nav-link">
              Boards
            </NavLink>
            <NavLink to="/profile" className="nav-link">
              Profile
            </NavLink>
            <div className="nav-user">
              <Avatar name={user.fullName || user.email} size={30} />
              <span className="nav-email">{user.email}</span>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
              Sign out
            </button>
          </>
        ) : (
          <>
            <NavLink to="/login" className="nav-link">
              Sign in
            </NavLink>
            <Link to="/register" className="btn btn-primary btn-sm">
              Create account
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
