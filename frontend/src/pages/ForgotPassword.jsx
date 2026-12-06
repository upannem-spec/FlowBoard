import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { ErrorAlert } from '../components/Alert.jsx';
import ThemeToggleButton from '../components/ThemeToggleButton.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

export default function ForgotPassword() {
  useDocumentTitle('Forgot password');

  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [sent, setSent] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;

    const value = email.trim();
    if (!value) return setError({ message: 'Enter your email address.' });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
      return setError({ message: 'That does not look like an email address.' });
    }

    setError(null);
    setBusy(true);
    try {
      await api.forgotPassword(value);
      setSent(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <ThemeToggleButton className="auth-theme-toggle" />

      {sent ? (
        <div className="auth-card">
          <span className="auth-check" aria-hidden="true">&#10003;</span>
          <h1>Check your email</h1>
          <p className="sub">
            We sent a reset link to <strong>{email.trim()}</strong>. The link expires in one hour and
            can only be used once.
          </p>

          <Link to="/login" className="btn btn-primary btn-block">
            Back to sign in
          </Link>

          <p className="auth-switch">
            Did not get it?{' '}
            <button
              type="button"
              className="link-button"
              onClick={(event) => submit(event)}
              disabled={busy}
            >
              {busy ? 'Sending…' : 'Resend email'}
            </button>
          </p>
        </div>
      ) : (
        <form className="auth-card" onSubmit={submit} noValidate>
          <Link to="/" className="auth-logo">
            <span className="brand-mark">FB</span>
            <span>FlowBoard</span>
          </Link>

          <h1>Forgot your password?</h1>
          <p className="sub">Enter your email and we will send you a reset link.</p>

          <ErrorAlert error={error} onDismiss={() => setError(null)} />

          <label className="form-field">
            <span className="form-label">Email</span>
            <input
              className="input"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoFocus
              required
            />
          </label>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Sending…' : 'Send Reset Link'}
          </button>

          <p className="auth-switch">
            <Link to="/login">&larr; Back to Sign In</Link>
          </p>
        </form>
      )}
    </div>
  );
}
