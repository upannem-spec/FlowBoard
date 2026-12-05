import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

export default function Login() {
  useDocumentTitle('Log in');
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ email: params.get('email') || '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (!form.email.trim() || !form.password) {
      setError({ message: 'Enter your email and password.' });
      return;
    }

    setBusy(true);
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  if (user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <Link to="/" className="auth-logo">
          <span className="brand-mark">FB</span>
          <span>FlowBoard</span>
        </Link>

        <h1>Log in to your account</h1>
        <p className="sub">Welcome back. Your boards are waiting.</p>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        <label className="form-field">
          <span className="form-label">Email</span>
          <input
            className="input"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />
        </label>

        <label className="form-field">
          <span className="form-label">Password</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              className="input"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setShowPassword((value) => !value)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>

        <p className="auth-switch">
          New to FlowBoard? <Link to="/register">Create an account</Link>
        </p>
      </form>
    </div>
  );
}
