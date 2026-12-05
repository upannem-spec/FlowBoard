import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorAlert } from '../components/Alert.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const onChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setNotice('');

    if (form.fullName.trim().length < 2) {
      setError({ message: 'Enter your full name.' });
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      setError({ message: 'Enter a valid email address.' });
      return;
    }
    if (form.password.length < 8) {
      setError({ message: 'Password must be at least 8 characters.' });
      return;
    }
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError({ message: 'Password needs at least one letter and one number.' });
      return;
    }
    if (form.password !== form.confirm) {
      setError({ message: 'The passwords do not match.' });
      return;
    }

    setBusy(true);
    try {
      const payload = await register(form.fullName.trim(), form.email.trim(), form.password);
      if (payload.needsEmailConfirmation) {
        setNotice(payload.message);
      } else {
        navigate('/dashboard', { replace: true });
      }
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
          <h2>Start with one board. Grow from there.</h2>
          <ul>
            <li>Three columns ready the moment your board exists</li>
            <li>Invite teammates and choose their role</li>
            <li>Free, no card required</li>
          </ul>
        </div>
      </aside>

      <main className="auth-main">
        <form className="auth-card" onSubmit={onSubmit} noValidate>
          <h1>Create your account</h1>
          <p>One minute, then you have a board.</p>

          <ErrorAlert error={error} onDismiss={() => setError(null)} />
          {notice ? <div className="alert alert-success">{notice}</div> : null}

          <label className="field">
            <span className="field-label">Full name</span>
            <input
              className="input"
              type="text"
              name="fullName"
              autoComplete="name"
              placeholder="Uday Pannem"
              value={form.fullName}
              onChange={onChange}
              required
            />
          </label>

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

          <div className="form-row">
            <label className="field">
              <span className="field-label">Password</span>
              <input
                className="input"
                type="password"
                name="password"
                autoComplete="new-password"
                placeholder="8+ characters"
                value={form.password}
                onChange={onChange}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Confirm</span>
              <input
                className="input"
                type="password"
                name="confirm"
                autoComplete="new-password"
                placeholder="Repeat it"
                value={form.confirm}
                onChange={onChange}
                required
              />
            </label>
          </div>
          <span className="field-hint" style={{ marginTop: -8, marginBottom: 14, display: 'block' }}>
            At least 8 characters, one letter and one number.
          </span>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? 'Creating account…' : 'Create account'}
          </button>

          <p className="auth-switch">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
