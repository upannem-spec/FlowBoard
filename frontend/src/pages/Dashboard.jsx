import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import Modal from '../components/Modal.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import Avatar from '../components/Avatar.jsx';
import { BOARD_COLORS, boardColor, relativeTime } from '../lib/format.js';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const STAR_KEY = 'flowboard.starred';

function readStars() {
  try {
    const raw = window.localStorage.getItem(STAR_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function Dashboard() {
  useDocumentTitle('Your boards');
  const { user } = useAuth();
  const toast = useToast();

  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [stars, setStars] = useState(readStars);
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', background: 'blue' });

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

  const toggleStar = (event, id) => {
    event.preventDefault();
    event.stopPropagation();
    const next = stars.includes(id) ? stars.filter((item) => item !== id) : [...stars, id];
    setStars(next);
    try {
      window.localStorage.setItem(STAR_KEY, JSON.stringify(next));
    } catch {
      /* storage may be unavailable; the star is cosmetic */
    }
  };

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
      setForm({ title: '', description: '', background: 'blue' });
      toast.success('Board created');
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const withStars = filtered.map((board) => ({ ...board, starred: stars.includes(board.id) }));

  return (
    <AppShell
      boards={boards.map((board) => ({ ...board, starred: stars.includes(board.id) }))}
      onNewBoard={() => setCreating(true)}
      search={search}
      onSearchChange={setSearch}
    >
      <div className="page">
        <div className="page-head">
          <div>
            <h1>Your Boards</h1>
            <p>
              Signed in as <strong>{user?.fullName || user?.email}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            Create board
          </button>
        </div>

        <ErrorAlert error={error} onDismiss={() => setError(null)} />

        {loading ? (
          <div className="board-grid">
            {[0, 1, 2, 3].map((index) => (
              <div className="skeleton" key={index} style={{ height: 180 }} />
            ))}
          </div>
        ) : (
          <div className="board-grid">
            {withStars.map((board) => {
              const color = boardColor(board.background);
              return (
                <Link
                  key={board.id}
                  to={'/boards/' + board.id}
                  className="board-card"
                  style={{ background: color.base }}
                >
                  <button
                    type="button"
                    className={'board-card-star' + (board.starred ? ' is-starred' : '')}
                    onClick={(event) => toggleStar(event, board.id)}
                    aria-label={board.starred ? 'Unstar board' : 'Star board'}
                    title={board.starred ? 'Unstar' : 'Star'}
                  >
                    {board.starred ? '\u2605' : '\u2606'}
                  </button>

                  <span className="board-card-name">{board.title}</span>

                  <span className="board-card-meta">
                    <span>{relativeTime(board.updated_at)}</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      {board.memberCount ? (
                        <>
                          <Avatar name={user?.fullName || 'You'} size={18} />
                          <span>{board.memberCount}</span>
                        </>
                      ) : (
                        <span className="badge-due" style={{ background: 'rgba(0,0,0,0.18)', color: '#fff' }}>
                          {board.role || 'member'}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              );
            })}

            {withStars.length === 0 ? (
              <div className="empty" style={{ gridColumn: '1 / -1' }}>
                <h3>{boards.length === 0 ? 'No boards yet' : 'No boards match that search'}</h3>
                <p>
                  {boards.length === 0
                    ? 'Create your first board. It arrives with To Do, In Progress and Done already in place.'
                    : 'Try a shorter search term.'}
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
                  Create board
                </button>
              </div>
            ) : null}

            <button type="button" className="create-tile" onClick={() => setCreating(true)}>
              <span className="plus" aria-hidden="true">+</span>
              <span>Create new board</span>
            </button>
          </div>
        )}
      </div>

      {creating ? (
        <Modal
          title="Create board"
          subtitle="Pick a colour and a name. Columns are created for you."
          onClose={() => setCreating(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setCreating(false)}>
                Cancel
              </button>
              <button type="submit" form="board-form" className="btn btn-primary" disabled={busy}>
                {busy ? 'Creating…' : 'Create'}
              </button>
            </>
          }
        >
          <form id="board-form" onSubmit={create}>
            <label className="form-field">
              <span className="form-label">Board title</span>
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

            <label className="form-field">
              <span className="form-label">Description (optional)</span>
              <textarea
                className="textarea"
                rows={2}
                maxLength={2000}
                placeholder="What is this board for?"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
              />
            </label>

            <div className="form-field">
              <span className="form-label">Background</span>
              <div className="swatch-row">
                {Object.entries(BOARD_COLORS).map(([key, value]) => (
                  <button
                    key={key}
                    type="button"
                    className={'swatch' + (form.background === key ? ' selected' : '')}
                    style={{ background: value.base }}
                    onClick={() => setForm({ ...form, background: key })}
                    aria-label={value.name}
                    title={value.name}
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
