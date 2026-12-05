import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorAlert } from '../components/Alert.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const onChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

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

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link to="/" className="workspace">
          <span className="workspace-mark">FB</span>
          <span className="workspace-name">FlowBoard</span>
        </Link>
        <div>
          <h2>Every task, every stage, one board.</h2>
          <ul>
            <li>Role-based access enforced in the API and the database</li>
            <li>Cards, priorities, due dates and comments</li>
            <li>Your data stored in Supabase PostgreSQL</li>
          </ul>
        </div>
      </aside>

      <main className="auth-main">
        <form className="auth-card" onSubmit={onSubmit} noValidate>
          <h1>Sign in</h1>
          <p>Welcome back. Enter your details to open your boards.</p>

          <ErrorAlert error={error} onDismiss={() => setError(null)} />

          <label className="field">
            <span className="field-label">Email</span>
            <input
              className="input"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={onChange}
              required
            />
          </label>

          <label className="field">
            <span className="field-label">Password</span>
            <input
              className="input"
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={form.password}
              onChange={onChange}
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </button>

          <p className="auth-switch">
            No account yet? <Link to="/register">Create one</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
