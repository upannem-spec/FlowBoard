import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import Modal from '../components/Modal.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import { COVERS, relativeTime } from '../lib/format.js';

const COVER_CLASS = {
  sand: 'cover-sand',
  sage: 'cover-sage',
  mist: 'cover-mist',
  clay: 'cover-clay',
  lilac: 'cover-lilac',
  stone: 'cover-stone',
  // legacy names from earlier boards
  ocean: 'cover-mist',
  sunset: 'cover-clay',
  forest: 'cover-sage',
  grape: 'cover-lilac',
  slate: 'cover-stone',
  candy: 'cover-sand',
};

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', background: 'sage' });

  const load = async () => {
    try {
      const payload = await api.listBoards();
      setBoards(Array.isArray(payload.boards) ? payload.boards : []);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return boards;
    return boards.filter(
      (board) =>
        board.title.toLowerCase().includes(term) ||
        (board.description || '').toLowerCase().includes(term)
    );
  }, [boards, search]);

  const create = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError({ message: 'Give the board a title.' });
      return;
    }
    setBusy(true);
    try {
      await api.createBoard({
        title: form.title.trim(),
        description: form.description.trim(),
        background: form.background,
      });
      setCreating(false);
      setForm({ title: '', description: '', background: 'sage' });
      toast.success('Board created');
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      boards={boards}
      onNewBoard={() => setCreating(true)}
      crumbs={<span className="topbar-title">Boards</span>}
    >
      <div className="content">
        <div className="page-head">
          <div>
            <h1>Boards</h1>
            <p>
              Signed in as <strong>{user?.fullName || user?.email}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            New board
          </button>
        </div>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        <div className="toolbar">
          <div className="search">
            <span className="search-icon" aria-hidden="true">
              &#9906;
            </span>
            <input
              className="input"
              type="search"
              placeholder="Search boards"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search boards"
            />
          </div>
          <span className="small dim">
            {filtered.length} of {boards.length}
          </span>
        </div>

        {loading ? (
          <div className="board-grid">
            {[0, 1, 2].map((index) => (
              <div className="skeleton" key={index} style={{ height: 132 }} />
            ))}
          </div>
        ) : (
          <div className="board-grid">
            {filtered.map((board) => (
              <Link key={board.id} to={'/boards/' + board.id} className="board-card">
                <div className={'board-cover ' + (COVER_CLASS[board.background] || 'cover-stone')} />
                <div className="board-card-body">
                  <span className="board-card-title">{board.title}</span>
                  <span className="board-card-desc">{board.description || 'No description'}</span>
                  <span className="board-card-meta">
                    <span className={'badge badge-' + (board.role || 'viewer')}>
                      <span className="badge-dot" />
                      {board.role || 'member'}
                    </span>
                    <span>{relativeTime(board.updated_at)}</span>
                  </span>
                </div>
              </Link>
            ))}

            {filtered.length === 0 ? (
              <button type="button" className="new-board-tile" onClick={() => setCreating(true)}>
                <span style={{ fontSize: 18 }}>+</span>
                <span>{boards.length === 0 ? 'Create your first board' : 'No matches — clear search'}</span>
              </button>
            ) : (
              <button type="button" className="new-board-tile" onClick={() => setCreating(true)}>
                <span style={{ fontSize: 18 }}>+</span>
                <span>New board</span>
              </button>
            )}
          </div>
        )}
      </div>

      {creating ? (
        <Modal
          title="New board"
          subtitle="Boards start with To Do, In Progress and Done."
          onClose={() => setCreating(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button
                type="submit"
                form="board-form"
                className="btn btn-primary"
                disabled={busy}
              >
                {busy ? 'Creating…' : 'Create board'}
              </button>
            </>
          }
        >
          <form id="board-form" onSubmit={create}>
            <label className="field">
              <span className="field-label">Title</span>
              <input
                className="input"
                type="text"
                maxLength={120}
                autoFocus
                placeholder="Capstone Sprint"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                required
              />
            </label>

            <label className="field">
              <span className="field-label">Description (optional)</span>
              <textarea
                className="textarea"
                rows={3}
                maxLength={2000}
                placeholder="What is this board for?"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>

            <div className="field">
              <span className="field-label">Cover</span>
              <div style={{ display: 'flex', gap: 8 }}>
                {COVERS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-label={name}
                    onClick={() => setForm({ ...form, background: name })}
                    className={'board-cover ' + COVER_CLASS[name]}
                    style={{
                      width: 34,
                      height: 26,
                      borderRadius: 6,
                      border:
                        form.background === name
                          ? '2px solid var(--text)'
                          : '1px solid var(--border)',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
            </div>
          </form>
        </Modal>
      ) : null}
    </AppShell>
  );
}
