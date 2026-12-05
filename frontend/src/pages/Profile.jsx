import { useState } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import Avatar from '../components/Avatar.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import useDocumentTitle from '../lib/useDocumentTitle.js';

export default function Profile() {
  useDocumentTitle('Profile');
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ fullName: user?.fullName || '', jobTitle: user?.jobTitle || '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    if (!form.fullName.trim()) {
      setError({ message: 'Your name cannot be empty.' });
      return;
    }
    setBusy(true);
    try {
      await api.updateProfile({ fullName: form.fullName.trim(), jobTitle: form.jobTitle.trim() });
      await refreshUser();
      toast.success('Profile updated');
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Profile</h1>
            <p>How your name appears on boards and comments.</p>
          </div>
        </div>

        <div className="profile-card">
          <Avatar name={user?.fullName || user?.email} size={44} />
          <div>
            <strong>{user?.fullName || 'Unnamed user'}</strong>
            <div className="small dim">{user?.email}</div>
          </div>
        </div>

        <form className="profile-panel" onSubmit={save}>
          <ErrorAlert error={error} onDismiss={() => setError(null)} />

          <label className="form-field">
            <span className="form-label">Full name</span>
            <input
              className="input"
              type="text"
              maxLength={80}
              value={form.fullName}
              onChange={(event) => setForm({ ...form, fullName: event.target.value })}
              required
            />
          </label>

          <label className="form-field">
            <span className="form-label">Job title</span>
            <input
              className="input"
              type="text"
              maxLength={80}
              placeholder="Frontend developer"
              value={form.jobTitle}
              onChange={(event) => setForm({ ...form, jobTitle: event.target.value })}
            />
          </label>

          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save changes'}
          </button>

          <dl className="meta-list">
            <dt>Account ID</dt>
            <dd className="mono" style={{ fontFamily: 'monospace', fontSize: 12 }}>{user?.id}</dd>
            <dt>Email</dt>
            <dd>{user?.email}</dd>
            <dt>Storage</dt>
            <dd>Supabase PostgreSQL</dd>
          </dl>
        </form>
      </div>
    </AppShell>
  );
}
