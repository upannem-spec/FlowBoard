import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { user, booting, bootError, retryBoot } = useAuth();
  const location = useLocation();

  if (booting) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}>
        <div className="skeleton" style={{ width: 180, height: 12 }} />
      </div>
    );
  }

  // The tokens are still valid but the API was unreachable. Do not pretend the
  // user is signed out; offer a retry instead of bouncing them to /login.
  if (!user && bootError) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24 }}>
        <div className="empty" style={{ maxWidth: 420 }}>
          <h3>Could not reach the server</h3>
          <p>{bootError.message || 'The API did not answer. It may be waking up.'}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={retryBoot}>
              Try again
            </button>
            <a className="btn btn-secondary" href="/login">
              Sign in again
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return children;
}
