import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import ThemeToggleButton from '../components/ThemeToggleButton.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

export default function Register() {
  useDocumentTitle('Create your account');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({
    fullName: '',
    email: params.get('email') || '',
    password: '',
    confirm: '',
  });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const strength = (() => {
    const value = form.password;
    if (!value) return null;
    let score = 0;
    if (value.length >= 8) score += 1;
    if (value.length >= 12) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/[0-9]/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;
    if (score <= 2) return { label: 'Weak', color: 'var(--color-danger)', width: '33%' };
    if (score <= 3) return { label: 'Medium', color: 'var(--color-warning)', width: '66%' };
    return { label: 'Strong', color: 'var(--color-success)', width: '100%' };
  })();

  const validate = () => {
    if (form.fullName.trim().length < 2) return 'Enter your full name.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) return 'Enter a valid email address.';
    if (form.password.length < 8) return 'Password must be at least 8 characters.';
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return 'Password needs at least one letter and one number.';
    }
    if (form.password !== form.confirm) return 'The passwords do not match.';
    return null;
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setNotice('');

    const problem = validate();
    if (problem) {
      setError({ message: problem });
      return;
    }

    setBusy(true);
    try {
      const payload = await register(form.fullName.trim(), form.email.trim(), form.password);
      if (payload.needsEmailConfirmation) setNotice(payload.message);
      else navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <ThemeToggleButton className="auth-theme-toggle" />
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <Link to="/" className="auth-logo">
          <span className="brand-mark">FB</span>
          <span>FlowBoard</span>
        </Link>

        <h1>Create your account</h1>
        <p className="sub">It takes a minute, then you have a board.</p>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />
        {notice ? <div className="alert alert-success">{notice}</div> : null}

        <label className="form-field">
          <span className="form-label">Full name</span>
          <input
            className="input"
            type="text"
            autoComplete="name"
            placeholder="Uday Pannem"
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            required
          />
        </label>

        <label className="form-field">
          <span className="form-label">Email</span>
          <input
            className="input"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
            required
          />
        </label>

        <div className="form-row">
          <label className="form-field" htmlFor="register-password">
            <span className="form-label">Password</span>
            <PasswordInput
              id="register-password"
              name="password"
              placeholder="8+ characters"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </label>
          <label className="form-field" htmlFor="register-confirm">
            <span className="form-label">Confirm</span>
            <PasswordInput
              id="register-confirm"
              name="confirm"
              placeholder="Repeat password"
              autoComplete="new-password"
              value={form.confirm}
              onChange={(event) => setForm({ ...form, confirm: event.target.value })}
            />
          </label>
        </div>
        {strength ? (
          <div style={{ marginTop: -8, marginBottom: 12 }}>
            <div className="progress" style={{ margin: '0 0 4px' }}>
              <div
                className="progress-bar"
                style={{ width: strength.width, background: strength.color }}
              />
            </div>
            <span className="form-hint" style={{ margin: 0, color: strength.color }}>
              Password strength: {strength.label}
            </span>
          </div>
        ) : (
          <span className="form-hint" style={{ marginTop: -8, marginBottom: 14, display: 'block' }}>
            At least 8 characters, one letter and one number.
          </span>
        )}

        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already registered? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  );
}
