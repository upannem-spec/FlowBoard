import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import Modal from '../components/Modal.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';

const BACKGROUNDS = ['ocean', 'sunset', 'forest', 'grape', 'slate', 'candy'];

export default function Dashboard() {
  const { user } = useAuth();
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', background: 'ocean' });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const payload = await api.listBoards();
      setBoards(payload.boards);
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

  const onCreate = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError({ message: 'Give your board a title.' });
      return;
    }
    setCreating(true);
    try {
      await api.createBoard({
        title: form.title.trim(),
        description: form.description.trim(),
        background: form.background,
      });
      setShowCreate(false);
      setForm({ title: '', description: '', background: 'ocean' });
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1>Your boards</h1>
          <p className="muted">
            Signed in as <strong>{user?.fullName || user?.email}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
          + New board
        </button>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="toolbar">
        <input
          type="search"
          className="search"
          placeholder="Search boards by title or description"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <span className="muted small">
          {filtered.length} of {boards.length} board{boards.length === 1 ? '' : 's'}
        </span>
      </div>

      {loading ? (
        <div className="page-loader">
          <span className="spinner" />
          <p>Loading boards...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state card">
          <h3>{boards.length === 0 ? 'No boards yet' : 'No boards match your search'}</h3>
          <p className="muted">
            {boards.length === 0
              ? 'Create your first board - it comes with To Do, In Progress and Done columns.'
              : 'Try a different search term.'}
          </p>
          {boards.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={() => setShowCreate(true)}>
              Create a board
            </button>
          )}
        </div>
      ) : (
        <div className="board-grid">
          {filtered.map((board) => (
            <Link
              key={board.id}
              to={`/boards/${board.id}`}
              className={`board-tile bg-${board.background || 'ocean'}`}
            >
              <div className="board-tile-top">
                <span className={`badge role-${board.role}`}>{board.role}</span>
                {board.is_archived ? <span className="badge badge-muted">archived</span> : null}
              </div>
              <h3>{board.title}</h3>
              <p className="board-desc">{board.description || 'No description yet.'}</p>
              <span className="board-meta">
                Updated {new Date(board.updated_at).toLocaleDateString('en-IN')}
              </span>
            </Link>
          ))}
        </div>
      )}

      {showCreate && (
        <Modal
          title="Create a board"
          subtitle="Boards hold your lists and cards."
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setShowCreate(false)}>
                Cancel
              </button>
              <button
                type="submit"
                form="create-board-form"
                className="btn btn-primary"
                disabled={creating}
              >
                {creating ? 'Creating...' : 'Create board'}
              </button>
            </>
          }
        >
          <form id="create-board-form" onSubmit={onCreate} className="form-stack">
            <label className="field">
              <span>Board title</span>
              <input
                type="text"
                maxLength={120}
                placeholder="Capstone Sprint"
                value={form.title}
                onChange={(event) => setForm({ ...form, title: event.target.value })}
                autoFocus
                required
              />
            </label>

            <label className="field">
              <span>Description (optional)</span>
              <textarea
                rows={3}
                maxLength={2000}
                placeholder="What is this board for?"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>

            <div className="field">
              <span>Colour</span>
              <div className="swatches">
                {BACKGROUNDS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`swatch bg-${name} ${form.background === name ? 'active' : ''}`}
                    onClick={() => setForm({ ...form, background: name })}
                    aria-label={name}
                  />
                ))}
              </div>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}
