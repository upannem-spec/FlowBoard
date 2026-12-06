import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { ErrorAlert } from '../components/Alert.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import ThemeToggleButton from '../components/ThemeToggleButton.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

/**
 * Supabase appends the recovery session to the redirect URL, in the hash
 * (#access_token=...&type=recovery) or, on some projects, the query string.
 * A broken or expired link arrives with error/error_description instead.
 */
function readRecovery() {
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const query = new URLSearchParams(window.location.search);

  return {
    accessToken: hash.get('access_token') || query.get('access_token') || query.get('token'),
    type: hash.get('type') || query.get('type'),
    error: hash.get('error_description') || query.get('error_description') || hash.get('error'),
  };
}

export default function ResetPassword() {
  useDocumentTitle('Reset password');

  const recovery = useMemo(readRecovery, []);
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (busy) return;

    if (form.password.length < 8) {
      return setError({ message: 'Password must be at least 8 characters.' });
    }
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return setError({ message: 'Password must contain a letter and a number.' });
    }
    if (form.password !== form.confirm) {
      return setError({ message: 'The two passwords do not match.' });
    }

    setError(null);
    setBusy(true);
    try {
      await api.resetPassword(recovery.accessToken, form.password);
      setDone(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const invalid = !recovery.accessToken;

  if (done) {
    return (
      <div className="auth-page">
        <ThemeToggleButton className="auth-theme-toggle" />
        <div className="auth-card">
          <span className="auth-check" aria-hidden="true">&#10003;</span>
          <h1>Password updated!</h1>
          <p className="sub">You can now sign in with your new password.</p>
          <Link to="/login" className="btn btn-primary btn-block">
            Sign In
          </Link>
        </div>
      </div>
    );
  }

  if (invalid) {
    return (
      <div className="auth-page">
        <ThemeToggleButton className="auth-theme-toggle" />
        <div className="auth-card">
          <h1>Invalid reset link</h1>
          <p className="sub">
            {recovery.error
              ? String(recovery.error).replace(/\+/g, ' ')
              : 'This link is missing its token. It may have expired, or already been used.'}
          </p>
          <Link to="/forgot-password" className="btn btn-primary btn-block">
            Request a new link
          </Link>
          <p className="auth-switch">
            <Link to="/login">&larr; Back to Sign In</Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">
      <ThemeToggleButton className="auth-theme-toggle" />
      <form className="auth-card" onSubmit={submit} noValidate>
        <Link to="/" className="auth-logo">
          <span className="brand-mark">FB</span>
          <span>FlowBoard</span>
        </Link>

        <h1>Set new password</h1>
        <p className="sub">Choose a password you have not used before.</p>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        <label className="form-field" htmlFor="new-password">
          <span className="form-label">New password</span>
          <PasswordInput
            id="new-password"
            name="password"
            placeholder="8+ characters, a letter and a number"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => setForm({ ...form, password: event.target.value })}
          />
        </label>

        <label className="form-field" htmlFor="confirm-password">
          <span className="form-label">Confirm password</span>
          <PasswordInput
            id="confirm-password"
            name="confirm"
            placeholder="Repeat the password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(event) => setForm({ ...form, confirm: event.target.value })}
          />
        </label>

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Updating…' : 'Update Password'}
        </button>

        <p className="auth-switch">
          <Link to="/login">&larr; Back to Sign In</Link>
        </p>
      </form>
    </div>
  );
}
