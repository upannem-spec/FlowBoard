import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import Modal from '../components/Modal.jsx';
import ErrorBanner from '../components/ErrorBanner.jsx';
import Avatar from '../components/Avatar.jsx';

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];

export default function BoardView() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [activeCard, setActiveCard] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [addingList, setAddingList] = useState(false);
  const [newListTitle, setNewListTitle] = useState('');
  const [addingCardIn, setAddingCardIn] = useState(null);
  const [newCardTitle, setNewCardTitle] = useState('');

  const load = useCallback(async () => {
    try {
      const payload = await api.getBoard(id);
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const cardsByList = useMemo(() => {
    const map = new Map();
    (data?.lists ?? []).forEach((list) => map.set(list.id, []));
    (data?.cards ?? []).forEach((card) => {
      if (!map.has(card.list_id)) map.set(card.list_id, []);
      map.get(card.list_id).push(card);
    });
    map.forEach((cards) => cards.sort((a, b) => Number(a.position) - Number(b.position)));
    return map;
  }, [data]);

  const memberById = useMemo(() => {
    const map = new Map();
    (data?.members ?? []).forEach((member) => map.set(member.userId, member));
    return map;
  }, [data]);

  const canEdit = data?.permissions?.canEdit ?? false;
  const canManage = data?.permissions?.canManage ?? false;
  const canDelete = data?.permissions?.canDelete ?? false;

  const guard = async (action) => {
    try {
      await action();
      setError(null);
      await load();
    } catch (err) {
      setError(err);
    }
  };

  const onDropCard = (targetListId, index) => {
    if (!dragging || !canEdit) return;
    const { card, fromListId } = dragging;
    setDragging(null);
    if (card.list_id === targetListId) {
      const siblings = cardsByList.get(targetListId) ?? [];
      const currentIndex = siblings.findIndex((item) => item.id === card.id);
      if (currentIndex === index || currentIndex === index - 1) return;
    }
    guard(() => api.moveCard(card.id, { listId: targetListId, position: index }));
  };

  const addList = async (event) => {
    event.preventDefault();
    if (!newListTitle.trim()) return;
    await guard(() => api.createList(id, { title: newListTitle.trim() }));
    setNewListTitle('');
    setAddingList(false);
  };

  const addCard = async (event, listId) => {
    event.preventDefault();
    if (!newCardTitle.trim()) return;
    await guard(() => api.createCard(listId, { title: newCardTitle.trim() }));
    setNewCardTitle('');
    setAddingCardIn(null);
  };

  const renameList = async (list) => {
    const title = window.prompt('Rename list', list.title);
    if (!title || title.trim() === list.title) return;
    await guard(() => api.updateList(list.id, { title: title.trim() }));
  };

  const removeList = async (list) => {
    if (!window.confirm(`Delete the list "${list.title}" and all of its cards?`)) return;
    await guard(() => api.deleteList(list.id));
  };

  const removeBoard = async () => {
    if (!window.confirm('Delete this board permanently? This cannot be undone.')) return;
    await guard(async () => {
      await api.deleteBoard(id);
      window.location.href = '/dashboard';
    });
  };

  if (loading) {
    return (
      <div className="page-loader">
        <span className="spinner" />
        <p>Loading board...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <main className="page">
        <ErrorBanner error={error || { message: 'Board could not be loaded.' }} />
        <Link to="/dashboard" className="btn btn-ghost">
          Back to boards
        </Link>
      </main>
    );
  }

  return (
    <main className="board-page">
      <div className="board-head">
        <div className="board-head-left">
          <Link to="/dashboard" className="back-link">
            &larr; Boards
          </Link>
          <h1>{data.board.title}</h1>
          {data.board.description ? <p className="muted small">{data.board.description}</p> : null}
        </div>

        <div className="board-head-right">
          <div className="avatar-stack">
            {data.members.slice(0, 5).map((member) => (
              <Avatar
                key={member.userId}
                name={member.fullName || member.email}
                src={member.avatarUrl}
                size={32}
                title={`${member.fullName || member.email} (${member.role})`}
              />
            ))}
            {data.members.length > 5 ? (
              <span className="avatar avatar-more">+{data.members.length - 5}</span>
            ) : null}
          </div>

          <span className={`badge role-${data.board.role}`}>you: {data.board.role}</span>

          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowMembers(true)}>
            Members
          </button>
          {canDelete ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={removeBoard}>
              Delete board
            </button>
          ) : null}
        </div>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {!canEdit ? (
        <div className="alert alert-info">
          You have <strong>viewer</strong> access to this board, so it is read-only.
        </div>
      ) : null}

      <div className="kanban">
        {data.lists.map((list) => {
          const cards = cardsByList.get(list.id) ?? [];
          return (
            <section
              key={list.id}
              className="kanban-list"
              onDragOver={(event) => {
                if (canEdit) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                onDropCard(list.id, cards.length);
              }}
            >
              <header className="kanban-list-head">
                <button
                  type="button"
                  className="list-title"
                  onClick={() => canEdit && renameList(list)}
                  title={canEdit ? 'Click to rename' : list.title}
                >
                  {list.title}
                </button>
                <span className="count">{cards.length}</span>
                {canEdit ? (
                  <button
                    type="button"
                    className="icon-btn subtle"
                    onClick={() => removeList(list)}
                    aria-label={`Delete list ${list.title}`}
                  >
                    &times;
                  </button>
                ) : null}
              </header>

              <div className="kanban-cards">
                {cards.map((card, index) => (
                  <article
                    key={card.id}
                    className={`kanban-card priority-${card.priority} ${card.is_done ? 'done' : ''}`}
                    draggable={canEdit}
                    onDragStart={() => setDragging({ card, fromListId: list.id })}
                    onDragEnd={() => setDragging(null)}
                    onDragOver={(event) => {
                      if (canEdit) event.preventDefault();
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      event.stopPropagation();
                      onDropCard(list.id, index);
                    }}
                    onClick={() => setActiveCard(card)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') setActiveCard(card);
                    }}
                  >
                    <div className="kanban-card-top">
                      <span className={`dot priority-${card.priority}`} title={`${card.priority} priority`} />
                      <h4>{card.title}</h4>
                    </div>

                    {card.description ? <p className="card-desc">{card.description}</p> : null}

                    <div className="kanban-card-foot">
                      <span className={`chip chip-${card.priority}`}>{card.priority}</span>
                      {card.due_date ? (
                        <span className="chip chip-date">
                          {new Date(card.due_date).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                          })}
                        </span>
                      ) : null}
                      {card.assignee_id && memberById.get(card.assignee_id) ? (
                        <Avatar
                          name={memberById.get(card.assignee_id).fullName || 'Member'}
                          size={24}
                          title={`Assigned to ${memberById.get(card.assignee_id).fullName}`}
                        />
                      ) : null}
                      {card.is_done ? <span className="chip chip-done">done</span> : null}
                    </div>
                  </article>
                ))}

                {cards.length === 0 ? <p className="kanban-empty">Drop cards here</p> : null}
              </div>

              {canEdit ? (
                addingCardIn === list.id ? (
                  <form className="add-card-form" onSubmit={(event) => addCard(event, list.id)}>
                    <textarea
                      rows={2}
                      autoFocus
                      placeholder="Card title"
                      value={newCardTitle}
                      onChange={(event) => setNewCardTitle(event.target.value)}
                    />
                    <div className="add-card-actions">
                      <button type="submit" className="btn btn-primary btn-sm">
                        Add card
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setAddingCardIn(null);
                          setNewCardTitle('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="add-card-btn"
                    onClick={() => {
                      setAddingCardIn(list.id);
                      setNewCardTitle('');
                    }}
                  >
                    + Add a card
                  </button>
                )
              ) : null}
            </section>
          );
        })}

        {canEdit ? (
          <div className="kanban-add-list">
            {addingList ? (
              <form onSubmit={addList}>
                <input
                  type="text"
                  autoFocus
                  maxLength={80}
                  placeholder="List title"
                  value={newListTitle}
                  onChange={(event) => setNewListTitle(event.target.value)}
                />
                <div className="add-card-actions">
                  <button type="submit" className="btn btn-primary btn-sm">
                    Add list
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      setAddingList(false);
                      setNewListTitle('');
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            ) : (
              <button type="button" className="add-list-btn" onClick={() => setAddingList(true)}>
                + Add another list
              </button>
            )}
          </div>
        ) : null}
      </div>

      {activeCard ? (
        <CardModal
          card={activeCard}
          members={data.members}
          canEdit={canEdit}
          onClose={() => setActiveCard(null)}
          onChanged={load}
        />
      ) : null}

      {showMembers ? (
        <MembersModal
          boardId={id}
          members={data.members}
          canManage={canManage}
          onClose={() => setShowMembers(false)}
          onChanged={load}
        />
      ) : null}
    </main>
  );
}

/* ------------------------------------------------------------------ */

function CardModal({ card, members, canEdit, onClose, onChanged }) {
  const [form, setForm] = useState({
    title: card.title,
    description: card.description || '',
    priority: card.priority,
    dueDate: card.due_date || '',
    assigneeId: card.assignee_id || '',
    isDone: card.is_done,
  });
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .listComments(card.id)
      .then((payload) => {
        if (!cancelled) setComments(payload.comments);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [card.id]);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateCard(card.id, {
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority,
        dueDate: form.dueDate,
        assigneeId: form.assigneeId,
        isDone: form.isDone,
      });
      await onChanged();
      setError(null);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this card?')) return;
    try {
      await api.deleteCard(card.id);
      await onChanged();
      onClose();
    } catch (err) {
      setError(err);
    }
  };

  const postComment = async (event) => {
    event.preventDefault();
    if (!comment.trim()) return;
    try {
      const payload = await api.addComment(card.id, comment.trim());
      setComments((current) => [
        ...current,
        {
          id: payload.comment.id,
          body: payload.comment.body,
          userId: payload.comment.user_id,
          createdAt: payload.comment.created_at,
          authorName: 'You',
        },
      ]);
      setComment('');
    } catch (err) {
      setError(err);
    }
  };

  const removeComment = async (id) => {
    try {
      await api.deleteComment(id);
      setComments((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Modal
      title={canEdit ? 'Edit card' : 'Card details'}
      subtitle={card.id}
      onClose={onClose}
      wide
      footer={
        canEdit ? (
          <>
            <button type="button" className="btn btn-danger" onClick={remove}>
              Delete card
            </button>
            <div className="spacer" />
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" onClick={save} disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </>
        ) : (
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <label className="field">
        <span>Title</span>
        <input
          type="text"
          maxLength={200}
          value={form.title}
          disabled={!canEdit}
          onChange={(event) => setForm({ ...form, title: event.target.value })}
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          rows={4}
          maxLength={5000}
          disabled={!canEdit}
          value={form.description}
          onChange={(event) => setForm({ ...form, description: event.target.value })}
        />
      </label>

      <div className="field-row">
        <label className="field">
          <span>Priority</span>
          <select
            value={form.priority}
            disabled={!canEdit}
            onChange={(event) => setForm({ ...form, priority: event.target.value })}
          >
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Due date</span>
          <input
            type="date"
            value={form.dueDate}
            disabled={!canEdit}
            onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
          />
        </label>
      </div>

      <div className="field-row">
        <label className="field">
          <span>Assignee</span>
          <select
            value={form.assigneeId}
            disabled={!canEdit}
            onChange={(event) => setForm({ ...form, assigneeId: event.target.value })}
          >
            <option value="">Unassigned</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.fullName || member.email}
              </option>
            ))}
          </select>
        </label>

        <label className="field checkbox-field">
          <input
            type="checkbox"
            checked={form.isDone}
            disabled={!canEdit}
            onChange={(event) => setForm({ ...form, isDone: event.target.checked })}
          />
          <span>Mark as done</span>
        </label>
      </div>

      <hr className="divider" />

      <h3 className="section-title">Comments ({comments.length})</h3>

      <div className="comment-list">
        {comments.length === 0 ? <p className="muted small">No comments yet.</p> : null}
        {comments.map((item) => (
          <div className="comment" key={item.id}>
            <Avatar name={item.authorName || 'User'} size={28} />
            <div className="comment-body">
              <div className="comment-meta">
                <strong>{item.authorName || 'Member'}</strong>
                <span className="muted small">
                  {new Date(item.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
              <p>{item.body}</p>
            </div>
            {canEdit ? (
              <button
                type="button"
                className="icon-btn subtle"
                onClick={() => removeComment(item.id)}
                aria-label="Delete comment"
              >
                &times;
              </button>
            ) : null}
          </div>
        ))}
      </div>

      {canEdit ? (
        <form className="comment-form" onSubmit={postComment}>
          <input
            type="text"
            maxLength={1000}
            placeholder="Write a comment..."
            value={comment}
            onChange={(event) => setComment(event.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!comment.trim()}>
            Post
          </button>
        </form>
      ) : null}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

function MembersModal({ boardId, members, canManage, onClose, onChanged }) {
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const invite = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    try {
      await api.addMember(boardId, { email: email.trim(), role });
      setEmail('');
      setError(null);
      await onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const changeRole = async (userId, nextRole) => {
    try {
      await api.updateMemberRole(boardId, userId, nextRole);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  const remove = async (userId) => {
    if (!window.confirm('Remove this member from the board?')) return;
    try {
      await api.removeMember(boardId, userId);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Modal
      title="Board members"
      subtitle="Owners and admins can invite people and change roles."
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Done
        </button>
      }
    >
      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="member-list">
        {members.map((member) => (
          <div className="member-row" key={member.userId}>
            <Avatar name={member.fullName || member.email} src={member.avatarUrl} size={34} />
            <div className="member-info">
              <strong>{member.fullName || member.email}</strong>
              <span className="muted small">{member.email}</span>
            </div>

            {canManage && member.role !== 'owner' ? (
              <>
                <select
                  value={member.role}
                  onChange={(event) => changeRole(member.userId, event.target.value)}
                  className="role-select"
                >
                  <option value="admin">admin</option>
                  <option value="member">member</option>
                  <option value="viewer">viewer</option>
                </select>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => remove(member.userId)}
                >
                  Remove
                </button>
              </>
            ) : (
              <span className={`badge role-${member.role}`}>{member.role}</span>
            )}
          </div>
        ))}
      </div>

      {canManage ? (
        <form className="invite-form" onSubmit={invite}>
          <h3 className="section-title">Invite a registered user</h3>
          <div className="field-row">
            <label className="field">
              <span>E-mail</span>
              <input
                type="email"
                placeholder="teammate@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span>Role</span>
              <select value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="admin">admin</option>
                <option value="member">member</option>
                <option value="viewer">viewer</option>
              </select>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Adding...' : 'Add member'}
          </button>
        </form>
      ) : null}
    </Modal>
  );
}
