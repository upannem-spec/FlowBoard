import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Avatar from '../components/Avatar.jsx';

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    jobTitle: user?.jobTitle || '',
  });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      await api.updateProfile({ fullName: form.fullName.trim(), jobTitle: form.jobTitle.trim() });
      await refreshUser();
      setNotice('Profile updated.');
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="page narrow">
      <h1>Your profile</h1>

      <div className="card profile-card">
        <Avatar name={user?.fullName || user?.email} size={64} />
        <div>
          <strong>{user?.fullName || 'Unnamed user'}</strong>
          <p className="muted small">{user?.email}</p>
        </div>
      </div>

      <form className="card form-stack" onSubmit={save}>
        <ErrorBanner error={error} onDismiss={() => setError(null)} />
        {notice ? <div className="alert alert-success">{notice}</div> : null}

        <label className="field">
          <span>Full name</span>
          <input
            type="text"
            maxLength={80}
            value={form.fullName}
            onChange={(event) => setForm({ ...form, fullName: event.target.value })}
            required
          />
        </label>

        <label className="field">
          <span>Job title</span>
          <input
            type="text"
            maxLength={80}
            placeholder="Frontend Developer"
            value={form.jobTitle}
            onChange={(event) => setForm({ ...form, jobTitle: event.target.value })}
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving...' : 'Save changes'}
        </button>
      </form>
    </main>
  );
}
