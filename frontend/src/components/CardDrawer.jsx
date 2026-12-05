import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import Avatar from './Avatar.jsx';
import { ErrorAlert } from './Alert.jsx';
import { LABEL_COLORS, LABEL_NAMES, PRIORITIES, relativeTime } from '../lib/format.js';

export default function CardDrawer({
  card,
  boardId,
  lists,
  members,
  labels,
  attachedLabelIds,
  checklists,
  canEdit,
  onClose,
  onChanged,
}) {
  const toast = useToast();
  const [title, setTitle] = useState(card.title);
  const [description, setDescription] = useState(card.description || '');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  const patch = async (payload, message) => {
    setBusy(true);
    try {
      await api.updateCard(card.id, payload);
      await onChanged();
      if (message) toast.success(message);
      setError(null);
    } catch (err) {
      setError(err);
      toast.error(err.message || 'Could not save');
    } finally {
      setBusy(false);
    }
  };

  const saveTitle = async () => {
    const next = title.trim();
    if (!next || next === card.title) return;
    await patch({ title: next }, 'Title saved');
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

  const move = async (listId) => {
    if (!listId || listId === card.list_id) return;
    await patch({}, null);
    try {
      await api.moveCard(card.id, { listId, position: 0 });
      await onChanged();
      toast.success('Card moved');
    } catch (err) {
      setError(err);
    }
  };

  return (
    <>
      <div className="overlay" onClick={onClose} role="presentation" />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Card details">
        <div className="drawer-head">
          <input
            className="drawer-title"
            value={title}
            disabled={!canEdit}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            aria-label="Card title"
          />
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close card">
            &times;
          </button>
        </div>

        <div className="drawer-body">
          <div className="drawer-main">
            <ErrorAlert error={error} onDismiss={() => setError(null)} />

            <section>
              <div className="section-title">
                <span className="icon" aria-hidden="true">&#9776;</span> Description
              </div>
              <textarea
                className="textarea"
                rows={4}
                placeholder="Add a more detailed description…"
                value={description}
                disabled={!canEdit}
                onChange={(event) => setDescription(event.target.value)}
              />
              {canEdit && description !== (card.description || '') ? (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ marginTop: 6 }}
                  disabled={busy}
                  onClick={() => patch({ description: description.trim() }, 'Description saved')}
                >
                  Save
                </button>
              ) : null}
            </section>

            <Checklists
              card={card}
              checklists={checklists}
              canEdit={canEdit}
              onChanged={onChanged}
            />

            <Comments card={card} canEdit={canEdit} />
          </div>

          <div className="drawer-side">
            <section>
              <div className="section-title">
                <span className="icon" aria-hidden="true">&#128100;</span> Members
              </div>
              <div className="side-box">
                <label className="form-field" style={{ margin: 0 }}>
                  <span className="form-label">Assigned to</span>
                  <select
                    className="select"
                    value={card.assignee_id || ''}
                    disabled={!canEdit}
                    onChange={(event) => patch({ assigneeId: event.target.value }, 'Assignee updated')}
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => (
                      <option key={member.userId} value={member.userId}>
                        {member.fullName || member.email}
                      </option>
                    ))}
                  </select>
                </label>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  {members.slice(0, 6).map((member) => (
                    <Avatar
                      key={member.userId}
                      name={member.fullName || member.email}
                      src={member.avatarUrl}
                      size={24}
                      title={member.fullName || member.email}
                    />
                  ))}
                </div>
              </div>
            </section>

            <Labels
              boardId={boardId}
              cardId={card.id}
              labels={labels}
              attachedLabelIds={attachedLabelIds}
              canEdit={canEdit}
              onChanged={onChanged}
            />

            <section>
              <div className="section-title">
                <span className="icon" aria-hidden="true">&#128197;</span> Due date
              </div>
              <div className="side-box">
                <input
                  className="input"
                  type="date"
                  value={card.due_date || ''}
                  disabled={!canEdit}
                  onChange={(event) => patch({ dueDate: event.target.value }, 'Due date updated')}
                  aria-label="Due date"
                />
              </div>
            </section>

            <section>
              <div className="section-title">
                <span className="icon" aria-hidden="true">&#9888;</span> Priority
              </div>
              <div className="side-box">
                <select
                  className="select"
                  value={card.priority || 'medium'}
                  disabled={!canEdit}
                  onChange={(event) => patch({ priority: event.target.value }, 'Priority updated')}
                  aria-label="Priority"
                >
                  {PRIORITIES.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
                <label className="checkbox" style={{ marginTop: 10 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(card.is_done)}
                    disabled={!canEdit}
                    onChange={(event) => patch({ isDone: event.target.checked }, null)}
                  />
                  Mark as done
                </label>
              </div>
            </section>

            <section>
              <div className="section-title">
                <span className="icon" aria-hidden="true">&#10132;</span> Move
              </div>
              <div className="side-box">
                <select
                  className="select"
                  value={card.list_id}
                  disabled={!canEdit}
                  onChange={(event) => move(event.target.value)}
                  aria-label="Move to list"
                >
                  {lists.map((list) => (
                    <option key={list.id} value={list.id}>
                      {list.title}
                    </option>
                  ))}
                </select>
              </div>
            </section>

            {canEdit ? (
              <button type="button" className="btn btn-ghost" onClick={remove} style={{ color: '#DE350B' }}>
                Delete card
              </button>
            ) : null}
          </div>
        </div>

        <div className="drawer-foot">
          <span className="small dim">
            Created {relativeTime(card.created_at)} · updated {relativeTime(card.updated_at)}
          </span>
          <div className="spacer" />
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </aside>
    </>
  );
}

/* ------------------------------------------------------------------ */

function Labels({ boardId, cardId, labels, attachedLabelIds, canEdit, onChanged }) {
  const toast = useToast();
  const [error, setError] = useState(null);
  const [name, setName] = useState('');
  const [color, setColor] = useState('blue');
  const [busy, setBusy] = useState(false);

  const attached = new Set(attachedLabelIds);

  const toggle = async (label) => {
    try {
      if (attached.has(label.id)) await api.removeCardLabel(cardId, label.id);
      else await api.addCardLabel(cardId, label.id);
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
      await onChanged();
      toast.success('Label created');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="section-title">
        <span className="icon" aria-hidden="true">&#127991;</span> Labels
      </div>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      <div className="label-grid">
        {LABEL_NAMES.map((option) => {
          const existing = labels.find((label) => label.color === option);
          const on = existing ? attached.has(existing.id) : false;

          return (
            <button
              key={option}
              type="button"
              className={'label-option' + (on ? ' selected' : '')}
              disabled={!canEdit || !existing}
              title={existing ? 'Toggle ' + existing.name : 'Create a ' + option + ' label below'}
              onClick={() => existing && toggle(existing)}
            >
              <span className="label-swatch" style={{ background: LABEL_COLORS[option] }} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {existing ? existing.name : option}
              </span>
              {on ? <span className="check">&#10003;</span> : null}
            </button>
          );
        })}
      </div>

      {canEdit ? (
        <form onSubmit={create} style={{ marginTop: 8, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <input
            className="input"
            style={{ height: 32, flex: '1 1 120px' }}
            type="text"
            maxLength={40}
            placeholder="New label name"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <select
            className="select"
            style={{ height: 32, width: 100 }}
            value={color}
            onChange={(event) => setColor(event.target.value)}
            aria-label="Label colour"
          >
            {LABEL_NAMES.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <button type="submit" className="btn btn-secondary btn-sm" disabled={busy || !name.trim()}>
            Add
          </button>
        </form>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Checklists({ card, checklists, canEdit, onChanged }) {
  const toast = useToast();
  const [error, setError] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(false);

  const addChecklist = async () => {
    setBusy(true);
    try {
      await api.createChecklist(card.id, { title: 'Checklist' });
      await onChanged();
      toast.success('Checklist added');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const removeChecklist = async (checklist) => {
    if (!window.confirm('Delete this checklist and its items?')) return;
    try {
      await api.deleteChecklist(checklist.id);
      await onChanged();
    } catch (err) {
      setError(err);
    }
  };

  const addItem = async (event, checklist) => {
    event.preventDefault();
    const text = (drafts[checklist.id] || '').trim();
    if (!text) return;
    try {
      await api.addChecklistItem(checklist.id, text);
      setDrafts((current) => ({ ...current, [checklist.id]: '' }));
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

  return (
    <section>
      <div className="section-title">
        <span className="icon" aria-hidden="true">&#9745;</span> Checklists
        {canEdit ? (
          <button type="button" className="section-action" onClick={addChecklist} disabled={busy}>
            Add checklist
          </button>
        ) : null}
      </div>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      {checklists.length === 0 ? <p className="small dim">No checklist yet.</p> : null}

      {checklists.map((checklist) => {
        const items = checklist.items || [];
        const done = items.filter((item) => item.is_completed).length;
        const percent = items.length ? Math.round((done / items.length) * 100) : 0;

        return (
          <div className="checklist" key={checklist.id}>
            <div className="checklist-head">
              <span style={{ flex: 1 }}>{checklist.title}</span>
              {canEdit ? (
                <button
                  type="button"
                  className="btn-icon"
                  onClick={() => removeChecklist(checklist)}
                  aria-label="Delete checklist"
                >
                  &times;
                </button>
              ) : null}
            </div>

            <div className="progress">
              <div className="progress-bar" style={{ width: percent + '%' }} />
            </div>
            <div className="progress-text">
              {done} of {items.length} items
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
                  value={drafts[checklist.id] || ''}
                  onChange={(event) =>
                    setDrafts((current) => ({ ...current, [checklist.id]: event.target.value }))
                  }
                />
                <button
                  type="submit"
                  className="btn btn-secondary btn-sm"
                  disabled={!(drafts[checklist.id] || '').trim()}
                >
                  Add
                </button>
              </form>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function Comments({ card, canEdit }) {
  const toast = useToast();
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    api
      .listComments(card.id)
      .then((payload) => {
        if (!cancelled) setComments(payload.comments || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [card.id]);

  const post = async (event) => {
    event.preventDefault();
    if (!text.trim()) return;
    try {
      const payload = await api.addComment(card.id, text.trim());
      setComments((current) => [
        ...current,
        {
          id: payload.comment.id,
          body: payload.comment.body,
          createdAt: payload.comment.created_at,
          authorName: 'You',
        },
      ]);
      setText('');
    } catch (err) {
      setError(err);
      toast.error(err.message || 'Could not post the comment');
    }
  };

  const remove = async (id) => {
    try {
      await api.deleteComment(id);
      setComments((current) => current.filter((item) => item.id !== id));
    } catch (err) {
      setError(err);
    }
  };

  return (
    <section>
      <div className="section-title">
        <span className="icon" aria-hidden="true">&#128172;</span> Comments
        {comments.length > 0 ? <span className="small dim">{comments.length}</span> : null}
      </div>

      <ErrorAlert error={error} onDismiss={() => setError(null)} />

      {loading ? (
        <div className="skeleton" style={{ height: 14, width: '55%', margin: '8px 0' }} />
      ) : comments.length === 0 ? (
        <p className="small dim">No comments yet.</p>
      ) : (
        comments.map((item) => (
          <div className="comment" key={item.id}>
            <Avatar name={item.authorName || 'Member'} size={26} />
            <div className="comment-main">
              <div className="comment-head">
                <span className="comment-author">{item.authorName || 'Member'}</span>
                <span className="comment-time">{relativeTime(item.createdAt)}</span>
                {canEdit ? (
                  <button
                    type="button"
                    className="btn-icon"
                    style={{ marginLeft: 'auto', width: 22, height: 22 }}
                    onClick={() => remove(item.id)}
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
        <form className="comment-form" onSubmit={post}>
          <input
            className="input"
            type="text"
            maxLength={1000}
            placeholder="Write a comment…"
            value={text}
            onChange={(event) => setText(event.target.value)}
            aria-label="New comment"
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={!text.trim()}>
            Post
          </button>
        </form>
      ) : null}
    </section>
  );
}
