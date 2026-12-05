import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/Modal.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import { PRIORITIES, isOverdue, relativeTime, shortDate } from '../lib/format.js';

const EDIT_ROLES = ['owner', 'admin', 'member'];

export default function Board() {
  const { id } = useParams();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [dragCard, setDragCard] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const [activeCard, setActiveCard] = useState(null);
  const [showMembers, setShowMembers] = useState(false);

  const [addingColumn, setAddingColumn] = useState(false);
  const [columnTitle, setColumnTitle] = useState('');
  const [addingCardIn, setAddingCardIn] = useState(null);
  const [cardTitle, setCardTitle] = useState('');

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const load = useCallback(async () => {
    try {
      const payload = await api.getBoard(id);
      setData(payload);
      setError(null);
    } catch (err) {
      setError(err);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  useEffect(() => {
    api
      .listBoards()
      .then((payload) => setBoards(Array.isArray(payload.boards) ? payload.boards : []))
      .catch(() => setBoards([]));
  }, []);

  const filtering = search.trim() !== '' || priorityFilter !== 'all';
  const lists = data?.lists ?? [];
  const members = data?.members ?? [];
  const role = data?.board?.role;
  const canEdit = data?.permissions?.canEdit ?? EDIT_ROLES.includes(role);
  const canManage = data?.permissions?.canManage ?? ['owner', 'admin'].includes(role);
  const canDelete = data?.permissions?.canDelete ?? role === 'owner';

  const labels = data?.labels ?? [];
  const cardLabels = data?.cardLabels ?? [];
  const checklists = data?.checklists ?? [];

  const labelsByCard = useMemo(() => {
    const byId = new Map(labels.map((label) => [label.id, label]));
    const map = new Map();
    cardLabels.forEach((link) => {
      const label = byId.get(link.label_id);
      if (!label) return;
      if (!map.has(link.card_id)) map.set(link.card_id, []);
      map.get(link.card_id).push(label);
    });
    return map;
  }, [labels, cardLabels]);

  const checklistsByCard = useMemo(() => {
    const map = new Map();
    checklists.forEach((checklist) => {
      if (!map.has(checklist.card_id)) map.set(checklist.card_id, []);
      map.get(checklist.card_id).push(checklist);
    });
    return map;
  }, [checklists]);

  const memberById = useMemo(() => {
    const map = new Map();
    members.forEach((member) => map.set(member.userId, member));
    return map;
  }, [members]);

  const cardsByList = useMemo(() => {
    const map = new Map();
    lists.forEach((list) => map.set(list.id, []));

    const term = search.trim().toLowerCase();
    (data?.cards ?? []).forEach((card) => {
      if (priorityFilter !== 'all' && card.priority !== priorityFilter) return;
      if (term && !(card.title || '').toLowerCase().includes(term)) return;
      if (!map.has(card.list_id)) map.set(card.list_id, []);
      map.get(card.list_id).push(card);
    });

    map.forEach((cards) => cards.sort((a, b) => Number(a.position) - Number(b.position)));
    return map;
  }, [data, lists, search, priorityFilter]);

  const run = async (action, message) => {
    try {
      await action();
      if (message) toast.success(message);
      setError(null);
      await load();
      return true;
    } catch (err) {
      setError(err);
      toast.error(err.message || 'That did not work');
      return false;
    }
  };

  const onDrop = (listId, index) => {
    if (!dragCard || !canEdit) return;
    const card = dragCard;
    setDragCard(null);
    setDropTarget(null);

    const siblings = cardsByList.get(listId) ?? [];
    const currentIndex = siblings.findIndex((item) => item.id === card.id);
    if (card.list_id === listId && (currentIndex === index || currentIndex === index - 1)) return;

    run(() => api.moveCard(card.id, { listId, position: index }));
  };

  const submitColumn = async (event) => {
    event.preventDefault();
    if (!columnTitle.trim()) return;
    const ok = await run(
      () => api.createList(id, { title: columnTitle.trim() }),
      'Column added'
    );
    if (ok) {
      setColumnTitle('');
      setAddingColumn(false);
    }
  };

  const submitCard = async (event, listId) => {
    event.preventDefault();
    if (!cardTitle.trim()) return;
    const ok = await run(
      () => api.createCard(listId, { title: cardTitle.trim() }),
      'Card added'
    );
    if (ok) {
      setCardTitle('');
      setAddingCardIn(null);
    }
  };

  const renameColumn = async (list) => {
    const next = window.prompt('Rename column', list.title);
    if (!next || !next.trim() || next.trim() === list.title) return;
    await run(() => api.updateList(list.id, { title: next.trim() }), 'Column renamed');
  };

  const deleteColumn = async (list) => {
    if (!window.confirm('Delete "' + list.title + '" and every card inside it?')) return;
    await run(() => api.deleteList(list.id), 'Column deleted');
  };

  const deleteBoard = async () => {
    if (!window.confirm('Delete this board permanently? This cannot be undone.')) return;
    const ok = await run(() => api.deleteBoard(id), 'Board deleted');
    if (ok) window.location.assign('/dashboard');
  };

  if (loading) {
    return (
      <AppShell boards={boards} crumbs={<span className="topbar-title">Loading board…</span>}>
        <div className="kanban">
          {[0, 1, 2].map((index) => (
            <div className="skeleton" key={index} style={{ width: 292, height: 240 }} />
          ))}
        </div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell boards={boards} crumbs={<span className="topbar-title">Board</span>}>
        <div className="content" style={{ maxWidth: 620 }}>
          <ErrorAlert error={error || { message: 'This board could not be loaded.' }} />
          <p className="muted small" style={{ marginBottom: 14 }}>
            If you just created it, refresh the page. If someone removed you from this board, it will
            not open again.
          </p>
          <Link to="/dashboard" className="btn btn-secondary">
            Back to boards
          </Link>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      boards={boards}
      crumbs={
        <>
          <Link to="/dashboard">Boards</Link>
          <span className="crumb-sep">/</span>
          <span className="topbar-title">{data.board.title}</span>
        </>
      }
    >
      <div className="board-view">
        <header className="board-header">
          <div>
            <h1>{data.board.title}</h1>
            <div className="sub">
              {data.board.description || 'No description'} · {lists.length}{' '}
              {lists.length === 1 ? 'column' : 'columns'} · {data.cards?.length ?? 0} cards
            </div>
          </div>

          <div className="board-actions">
            <div className="avatar-stack">
              {members.slice(0, 4).map((member) => (
                <Avatar
                  key={member.userId}
                  name={member.fullName || member.email}
                  src={member.avatarUrl}
                  size={26}
                  title={(member.fullName || member.email) + ' · ' + member.role}
                />
              ))}
            </div>
            {members.length > 4 ? <span className="small dim">+{members.length - 4}</span> : null}
            <span className={'badge badge-' + (role || 'viewer')}>{role}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowMembers(true)}>
              Members
            </button>
            {canDelete ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={deleteBoard}>
                Delete
              </button>
            ) : null}
          </div>
        </header>

        <div className="toolbar" style={{ padding: '12px 20px 0', margin: 0 }}>
          <div className="search">
            <span className="search-icon" aria-hidden="true">
              &#9906;
            </span>
            <input
              className="input"
              type="search"
              placeholder="Filter cards"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Filter cards"
            />
          </div>
          <select
            className="select"
            style={{ width: 132 }}
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value)}
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            {PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {priority}
              </option>
            ))}
          </select>
        </div>

        <div style={{ padding: '10px 20px 0' }}>
          <ErrorAlert error={error} onDismiss={() => setError(null)} />
          {!canEdit ? (
            <div className="alert alert-info">
              You have <strong>viewer</strong> access. You can read everything, but not change it.
            </div>
          ) : null}
          {filtering ? (
            <div className="alert alert-info">
              Filtering is on, so dragging is paused — clear the filter to reorder cards.
            </div>
          ) : null}
        </div>

        <div className="kanban">
          {lists.map((list) => {
            const cards = cardsByList.get(list.id) ?? [];
            const isTarget = dropTarget === list.id;

            return (
              <section
                key={list.id}
                className="column"
                style={isTarget ? { borderColor: 'var(--accent)' } : undefined}
                onDragOver={(event) => {
                  if (!canEdit) return;
                  event.preventDefault();
                  setDropTarget(list.id);
                }}
                onDragLeave={() => setDropTarget((current) => (current === list.id ? null : current))}
                onDrop={(event) => {
                  event.preventDefault();
                  onDrop(list.id, cards.length);
                }}
              >
                <div className="column-head">
                  <button
                    type="button"
                    className="column-title"
                    onClick={() => canEdit && renameColumn(list)}
                    title={canEdit ? 'Rename column' : list.title}
                  >
                    {list.title}
                  </button>
                  <span className="column-count">{cards.length}</span>
                  {canEdit ? (
                    <button
                      type="button"
                      className="btn-icon"
                      onClick={() => deleteColumn(list)}
                      aria-label={'Delete column ' + list.title}
                      title="Delete column"
                    >
                      &times;
                    </button>
                  ) : null}
                </div>

                <div className="column-body">
                  {cards.length === 0 ? (
                    <div className="column-empty">
                      {canEdit ? 'Drop a card here, or add one below' : 'Nothing here yet'}
                    </div>
                  ) : null}

                  {cards.map((card, index) => {
                    const assignee = card.assignee_id ? memberById.get(card.assignee_id) : null;
                    const overdue = isOverdue(card.due_date, card.is_done);

                    return (
                      <article
                        key={card.id}
                        className={
                          'task' +
                          (card.is_done ? ' done' : '') +
                          (dragCard?.id === card.id ? ' dragging' : '')
                        }
                        draggable={canEdit && !filtering}
                        onDragStart={() => setDragCard(card)}
                        onDragEnd={() => {
                          setDragCard(null);
                          setDropTarget(null);
                        }}
                        onDragOver={(event) => {
                          if (canEdit) event.preventDefault();
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          event.stopPropagation();
                          onDrop(list.id, index);
                        }}
                        onClick={() => setActiveCard(card)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setActiveCard(card);
                          }
                        }}
                        tabIndex={0}
                        role="button"
                        aria-label={'Open card ' + card.title}
                      >
                        <div className="task-title">{card.title}</div>
                        {card.description ? <div className="task-desc">{card.description}</div> : null}

                        {(labelsByCard.get(card.id) ?? []).length > 0 ? (
                          <div className="task-labels">
                            {(labelsByCard.get(card.id) ?? []).map((label) => (
                              <span
                                key={label.id}
                                className={'label-chip lbl-' + label.color}
                                title={label.name}
                              >
                                {label.name}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        <div className="task-meta">
                          <span className={'prio-dot prio-' + card.priority} title={card.priority} />
                          {card.due_date ? (
                            <span className={'chip' + (overdue ? ' chip-overdue' : '')}>
                              {shortDate(card.due_date)}
                            </span>
                          ) : null}
                          {card.is_done ? <span className="chip">done</span> : null}
                          <span className="spacer" />
                          {assignee ? (
                            <Avatar
                              name={assignee.fullName || assignee.email}
                              size={20}
                              title={assignee.fullName || assignee.email}
                            />
                          ) : null}
                        </div>
                      </article>
                    );
                  })}

                  {canEdit ? (
                    addingCardIn === list.id ? (
                      <form onSubmit={(event) => submitCard(event, list.id)} style={{ marginTop: 6 }}>
                        <textarea
                          className="textarea"
                          rows={2}
                          autoFocus
                          placeholder="Card title"
                          value={cardTitle}
                          onChange={(event) => setCardTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter' && !event.shiftKey) {
                              event.preventDefault();
                              submitCard(event, list.id);
                            }
                            if (event.key === 'Escape') {
                              setAddingCardIn(null);
                              setCardTitle('');
                            }
                          }}
                        />
                        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                          <button type="submit" className="btn btn-primary btn-sm">
                            Add card
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setAddingCardIn(null);
                              setCardTitle('');
                            }}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        type="button"
                        className="add-task"
                        onClick={() => {
                          setAddingCardIn(list.id);
                          setCardTitle('');
                        }}
                      >
                        + Add a card
                      </button>
                    )
                  ) : null}
                </div>
              </section>
            );
          })}

          {canEdit ? (
            <div className="add-column">
              {addingColumn ? (
                <form onSubmit={submitColumn} className="column" style={{ padding: 10 }}>
                  <input
                    className="input"
                    autoFocus
                    maxLength={80}
                    placeholder="Column name"
                    value={columnTitle}
                    onChange={(event) => setColumnTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        setAddingColumn(false);
                        setColumnTitle('');
                      }
                    }}
                  />
                  <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                    <button type="submit" className="btn btn-primary btn-sm">
                      Add column
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => {
                        setAddingColumn(false);
                        setColumnTitle('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  className="add-column-trigger"
                  onClick={() => setAddingColumn(true)}
                >
                  + Add a column
                </button>
              )}
            </div>
          ) : null}

          {lists.length === 0 ? (
            <div className="empty" style={{ flex: 1, minWidth: 280 }}>
              <h3>This board has no columns yet</h3>
              <p>
                {canEdit
                  ? 'Columns are the stages your work moves through — To Do, In Progress, Done. Add your first one to start.'
                  : 'The owner has not added any columns yet.'}
              </p>
              {canEdit ? (
                <button type="button" className="btn btn-primary" onClick={() => setAddingColumn(true)}>
                  Add the first column
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {activeCard ? (
        <CardDrawer
          card={activeCard}
          members={members}
          boardId={id}
          labels={labels}
          cardLabels={cardLabels
            .filter((link) => link.card_id === activeCard.id)
            .map((link) => link.label_id)}
          checklists={checklistsByCard.get(activeCard.id) ?? []}
          canEdit={canEdit}
          onClose={() => setActiveCard(null)}
          onChanged={load}
        />
      ) : null}

      {showMembers ? (
        <MembersModal
          boardId={id}
          members={members}
          canManage={canManage}
          onClose={() => setShowMembers(false)}
          onChanged={load}
        />
      ) : null}
    </AppShell>
  );
}

/* ------------------------------------------------------------------ */

function CardDrawer({
  card,
  members,
  boardId,
  labels,
  cardLabels,
  checklists,
  canEdit,
  onClose,
  onChanged,
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    title: card.title,
    description: card.description || '',
    priority: card.priority || 'medium',
    dueDate: card.due_date || '',
    assigneeId: card.assignee_id || '',
    isDone: Boolean(card.is_done),
  });
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    api
      .listComments(card.id)
      .then((payload) => {
        if (!cancelled) setComments(payload.comments || []);
      })
      .catch(() => {
        if (!cancelled) setComments([]);
      })
      .finally(() => {
        if (!cancelled) setCommentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [card.id]);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const save = async () => {
    if (!form.title.trim()) {
      setError({ message: 'A card needs a title.' });
      return;
    }
    setBusy(true);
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
      toast.success('Card saved');
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!window.confirm('Delete this card?')) return;
    try {
      await api.deleteCard(card.id);
      await onChanged();
      toast.success('Card deleted');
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

  const removeComment = async (commentId) => {
    try {
      await api.deleteComment(commentId);
      setComments((current) => current.filter((item) => item.id !== commentId));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} role="presentation" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Card details">
        <div className="drawer-head">
          <span className="mono dim">card</span>
          <div className="spacer" />
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            &times;
          </button>
        </div>

        <div className="drawer-body">
          <ErrorAlert error={error} onDismiss={() => setError(null)} />

          <label className="field">
            <span className="field-label">Title</span>
            <input
              className="input"
              type="text"
              maxLength={200}
              value={form.title}
              disabled={!canEdit}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
            />
          </label>

          <label className="field">
            <span className="field-label">Description</span>
            <textarea
              className="textarea"
              rows={4}
              maxLength={5000}
              placeholder="Add more detail…"
              value={form.description}
              disabled={!canEdit}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
            />
          </label>

          <div className="form-row">
            <label className="field">
              <span className="field-label">Priority</span>
              <select
                className="select"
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
              <span className="field-label">Due date</span>
              <input
                className="input"
                type="date"
                value={form.dueDate}
                disabled={!canEdit}
                onChange={(event) => setForm({ ...form, dueDate: event.target.value })}
              />
            </label>
          </div>

          <div className="form-row">
            <label className="field">
              <span className="field-label">Assignee</span>
              <select
                className="select"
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

            <div className="field">
              <span className="field-label">Status</span>
              <label className="checkbox" style={{ height: 34 }}>
                <input
                  type="checkbox"
                  checked={form.isDone}
                  disabled={!canEdit}
                  onChange={(event) => setForm({ ...form, isDone: event.target.checked })}
                />
                Mark as done
              </label>
            </div>
          </div>

          <LabelsSection
            boardId={boardId}
            cardId={card.id}
            labels={labels}
            attachedIds={cardLabels}
            canEdit={canEdit}
            onChanged={onChanged}
          />

          <ChecklistsSection
            cardId={card.id}
            checklists={checklists}
            canEdit={canEdit}
            onChanged={onChanged}
          />

          <span className="section-label">Comments ({comments.length})</span>

          {commentsLoading ? (
            <div className="skeleton" style={{ height: 14, width: '60%', margin: '6px 0' }} />
          ) : comments.length === 0 ? (
            <p className="small dim">No comments yet.</p>
          ) : (
            comments.map((item) => (
              <div className="comment" key={item.id}>
                <Avatar name={item.authorName || 'Member'} size={24} />
                <div className="comment-main">
                  <div className="comment-head">
                    <span className="comment-author">{item.authorName || 'Member'}</span>
                    <span className="comment-time">{relativeTime(item.createdAt)}</span>
                    {canEdit ? (
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ marginLeft: 'auto', width: 22, height: 22 }}
                        onClick={() => removeComment(item.id)}
                        aria-label="Delete comment"
                      >
                        &times;
                      </button>
                    ) : null}
                  </div>
                  <div className="comment-body">{item.body}</div>
                </div>
              </div>
            ))
          )}

          {canEdit ? (
            <form className="comment-form" onSubmit={postComment}>
              <input
                className="input"
                type="text"
                maxLength={1000}
                placeholder="Write a comment…"
                value={comment}
                onChange={(event) => setComment(event.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm" disabled={!comment.trim()}>
                Post
              </button>
            </form>
          ) : null}
        </div>

        <div className="drawer-foot">
          {canEdit ? (
            <button type="button" className="btn btn-danger btn-sm" onClick={remove}>
              Delete card
            </button>
          ) : null}
          <div className="spacer" />
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
          {canEdit ? (
            <button type="button" className="btn btn-primary" onClick={save} disabled={busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          ) : null}
        </div>
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------ */

function MembersModal({ boardId, members, canManage, onClose, onChanged }) {
  const toast = useToast();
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
      toast.success('Member added');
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
      toast.success('Role updated');
    } catch (err) {
      setError(err);
    }
  };

  const remove = async (userId) => {
    if (!window.confirm('Remove this person from the board?')) return;
    try {
      await api.removeMember(boardId, userId);
      await onChanged();
      toast.success('Member removed');
    } catch (err) {
      setError(err);
    }
  };

  return (
    <Modal
      title="Members"
      subtitle="Owners and admins can invite people and change roles."
      onClose={onClose}
      footer={
        <button type="button" className="btn btn-secondary" onClick={onClose}>
          Done
        </button>
      }
    >
      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      {members.map((member) => (
        <div
          key={member.userId}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            padding: '8px 0',
            borderBottom: '1px solid var(--border)',
          }}
        >
          <Avatar name={member.fullName || member.email} src={member.avatarUrl} size={30} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 500 }}>
              {member.fullName || member.email}
            </div>
            <div className="small dim" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {member.email}
            </div>
          </div>

          {canManage && member.role !== 'owner' ? (
            <>
              <select
                className="select"
                style={{ width: 96 }}
                value={member.role}
                onChange={(event) => changeRole(member.userId, event.target.value)}
                aria-label={'Role for ' + (member.fullName || member.email)}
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
            <span className={'badge badge-' + member.role}>{member.role}</span>
          )}
        </div>
      ))}

      {canManage ? (
        <form onSubmit={invite} style={{ marginTop: 16 }}>
          <span className="section-label" style={{ marginTop: 0 }}>
            Invite a registered user
          </span>
          <div className="form-row">
            <label className="field">
              <span className="field-label">Email</span>
              <input
                className="input"
                type="email"
                placeholder="teammate@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Role</span>
              <select className="select" value={role} onChange={(event) => setRole(event.target.value)}>
                <option value="admin">admin</option>
                <option value="member">member</option>
                <option value="viewer">viewer</option>
              </select>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" disabled={busy}>
            {busy ? 'Adding…' : 'Add member'}
          </button>
          <p className="field-hint" style={{ marginTop: 8 }}>
            They must already have an account on FlowBoard.
          </p>
        </form>
      ) : null}
    </Modal>
  );
}

/* ------------------------------------------------------------------ */

const LABEL_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple'];

function LabelsSection({ boardId, cardId, labels, attachedIds, canEdit, onChanged }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('blue');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const attached = new Set(attachedIds);

  const toggle = async (label) => {
    try {
      if (attached.has(label.id)) {
        await api.removeCardLabel(cardId, label.id);
      } else {
        await api.addCardLabel(cardId, label.id);
      }
      await onChanged();
    } catch (err) {
      setError(err);
      toast.error(err.message || 'Could not change the label');
    }
  };

  const create = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const payload = await api.createLabel(boardId, { name: name.trim(), color });
      await api.addCardLabel(cardId, payload.label.id);
      setName('');
      setOpen(false);
      setError(null);
      toast.success('Label created');
      await onChanged();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const removeLabel = async (label) => {
    if (!window.confirm('Delete the label "' + label.name + '" from this board?')) return;
    try {
      await api.deleteLabel(boardId, label.id);
      await onChanged();
      toast.success('Label deleted');
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <span className="section-label">
        Labels
        {canEdit ? (
          <button
            type="button"
            className="link-btn"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? 'close' : '+ new'}
          </button>
        ) : null}
      </span>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      <div className="label-row">
        {labels.length === 0 ? <span className="small dim">No labels on this board yet.</span> : null}
        {labels.map((label) => (
          <span key={label.id} className="label-wrap">
            <button
              type="button"
              className={
                'label-chip lbl-' + label.color + (attached.has(label.id) ? ' is-on' : ' is-off')
              }
              onClick={() => canEdit && toggle(label)}
              disabled={!canEdit}
              aria-pressed={attached.has(label.id)}
              title={canEdit ? 'Click to toggle on this card' : label.name}
            >
              {label.name}
            </button>
            {canEdit ? (
              <button
                type="button"
                className="label-del"
                onClick={() => removeLabel(label)}
                aria-label={'Delete label ' + label.name}
                title="Delete from board"
              >
                &times;
              </button>
            ) : null}
          </span>
        ))}
      </div>

      {open && canEdit ? (
        <form className="label-create" onSubmit={create}>
          <input
            className="input"
            type="text"
            maxLength={40}
            placeholder="Label name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            autoFocus
          />
          <div className="color-row">
            {LABEL_COLORS.map((option) => (
              <button
                key={option}
                type="button"
                className={'color-dot lbl-' + option + (color === option ? ' selected' : '')}
                onClick={() => setColor(option)}
                aria-label={option}
                title={option}
              />
            ))}
          </div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !name.trim()}>
            {busy ? 'Adding…' : 'Create'}
          </button>
        </form>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */

function ChecklistsSection({ cardId, checklists, canEdit, onChanged }) {
  const toast = useToast();
  const [error, setError] = useState(null);
  const [newItem, setNewItem] = useState({});
  const [busy, setBusy] = useState(false);

  const addChecklist = async () => {
    setBusy(true);
    try {
      await api.createChecklist(cardId, { title: 'Checklist' });
      await onChanged();
      toast.success('Checklist added');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const removeChecklist = async (checklist) => {
    if (!window.confirm('Delete this checklist and all of its items?')) return;
    try {
      await api.deleteChecklist(checklist.id);
      await onChanged();
      toast.success('Checklist deleted');
    } catch (err) {
      setError(err);
    }
  };

  const addItem = async (event, checklist) => {
    event.preventDefault();
    const text = (newItem[checklist.id] || '').trim();
    if (!text) return;
    try {
      await api.addChecklistItem(checklist.id, text);
      setNewItem((current) => ({ ...current, [checklist.id]: '' }));
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  const toggleItem = async (checklist, item) => {
    try {
      await api.updateChecklistItem(checklist.id, item.id, { isCompleted: !item.is_completed });
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  const removeItem = async (checklist, item) => {
    try {
      await api.deleteChecklistItem(checklist.id, item.id);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  const totalDone = checklists.reduce(
    (sum, checklist) => sum + (checklist.items || []).filter((item) => item.is_completed).length,
    0
  );
  const totalItems = checklists.reduce((sum, checklist) => sum + (checklist.items || []).length, 0);

  return (
    <>
      <span className="section-label">
        Checklists{totalItems > 0 ? ' · ' + totalDone + ' / ' + totalItems : ''}
        {canEdit ? (
          <button type="button" className="link-btn" onClick={addChecklist} disabled={busy}>
            + add
          </button>
        ) : null}
      </span>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      {checklists.length === 0 ? (
        <p className="small dim">No checklist on this card yet.</p>
      ) : null}

      {checklists.map((checklist) => {
        const items = checklist.items || [];
        const done = items.filter((item) => item.is_completed).length;
        const percent = items.length ? Math.round((done / items.length) * 100) : 0;

        return (
          <div className="checklist" key={checklist.id}>
            <div className="checklist-head">
              <strong>{checklist.title}</strong>
              <span className="small dim">
                {done} / {items.length}
              </span>
              <div className="spacer" />
              {canEdit ? (
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => removeChecklist(checklist)}
                  aria-label="Delete checklist"
                  title="Delete checklist"
                >
                  &times;
                </button>
              ) : null}
            </div>

            <div className="progress" aria-hidden="true">
              <div className="progress-fill" style={{ width: percent + '%' }} />
            </div>

            {items.map((item) => (
              <div className={'checklist-item' + (item.is_completed ? ' done' : '')} key={item.id}>
                <input
                  type="checkbox"
                  checked={item.is_completed}
                  disabled={!canEdit}
                  onChange={() => toggleItem(checklist, item)}
                  aria-label={'Toggle ' + item.text}
                />
                <span>{item.text}</span>
                {canEdit ? (
                  <button
                    type="button"
                    className="btn-icon"
                    onClick={() => removeItem(checklist, item)}
                    aria-label={'Delete ' + item.text}
                  >
                    &times;
                  </button>
                ) : null}
              </div>
            ))}

            {canEdit ? (
              <form className="checklist-add" onSubmit={(event) => addItem(event, checklist)}>
                <input
                  className="input"
                  type="text"
                  maxLength={300}
                  placeholder="Add an item…"
                  value={newItem[checklist.id] || ''}
                  onChange={(event) =>
                    setNewItem((current) => ({ ...current, [checklist.id]: event.target.value }))
                  }
                />
                <button
                  type="submit"
                  className="btn btn-secondary btn-sm"
                  disabled={!(newItem[checklist.id] || '').trim()}
                >
                  Add
                </button>
              </form>
            ) : null}
          </div>
        );
      })}
    </>
  );
}
