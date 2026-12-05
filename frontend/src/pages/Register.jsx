import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    setNotice('');

    if (form.fullName.trim().length < 2) {
      setError({ message: 'Please enter your full name.' });
      return;
    }
    if (form.password.length < 8) {
      setError({ message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError({ message: 'Password must contain at least one letter and one number.' });
      return;
    }
    if (form.password !== form.confirm) {
      setError({ message: 'The two passwords do not match.' });
      return;
    }

    setSubmitting(true);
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
      setSubmitting(false);
    }
  };

  return (
    <main className="auth-page">
      <form className="card auth-card" onSubmit={onSubmit} noValidate>
        <h1>Create your account</h1>
        <p className="muted">Free, and your boards are saved in Supabase.</p>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        {notice ? <div className="alert alert-success">{notice}</div> : null}

        <label className="field">
          <span>Full name</span>
          <input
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
          <span>E-mail</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={onChange}
            required
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              autoComplete="new-password"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={onChange}
              required
            />
          </label>

          <label className="field">
            <span>Confirm password</span>
            <input
              type="password"
              name="confirm"
              autoComplete="new-password"
              placeholder="Repeat password"
              value={form.confirm}
              onChange={onChange}
              required
            />
          </label>
        </div>

        <p className="hint">Use at least 8 characters with one letter and one number.</p>

        <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already registered? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </main>
  );
}
