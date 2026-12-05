import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import AppShell from '../components/AppShell.jsx';
import Avatar from '../components/Avatar.jsx';
import Card from '../components/Card.jsx';
import ListColumn from '../components/ListColumn.jsx';
import CardDrawer from '../components/CardDrawer.jsx';
import Modal from '../components/Modal.jsx';
import { ErrorAlert } from '../components/Alert.jsx';
import { LABEL_COLORS, PRIORITIES, boardColor } from '../lib/format.js';
import { checklistProgress, groupByList, moveCardInList } from '../lib/boardOrder.js';
import useDocumentTitle from '../lib/useDocumentTitle.js';

const STAR_KEY = 'flowboard.starred';
const EDIT_ROLES = ['owner', 'admin', 'member'];

export default function Board() {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [title, setTitle] = useState('');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [activeCardId, setActiveCardId] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [addingList, setAddingList] = useState(false);
  const [listTitle, setListTitle] = useState('');
  const [busy, setBusy] = useState(false);

  // Tab title follows the board once it has loaded.
  useDocumentTitle(data?.board?.title || 'Board');

  const load = useCallback(async () => {
    try {
      const payload = await api.getBoard(id);
      let starred = false;
      try {
        const raw = window.localStorage.getItem(STAR_KEY);
        starred = raw ? JSON.parse(raw).includes(id) : false;
      } catch {
        starred = false;
      }
      setData({ ...payload, starred });
      setCards(Array.isArray(payload.cards) ? payload.cards : []);
      setTitle(payload.board?.title || '');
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

  const lists = data?.lists ?? [];
  const members = data?.members ?? [];
  const labels = data?.labels ?? [];
  const cardLabels = data?.cardLabels ?? [];
  const checklists = data?.checklists ?? [];

  const role = data?.board?.role;
  const canEdit = data?.permissions?.canEdit ?? EDIT_ROLES.includes(role);
  const canManage = data?.permissions?.canManage ?? ['owner', 'admin'].includes(role);
  const canDelete = data?.permissions?.canDelete ?? role === 'owner';

  const filtering = search.trim() !== '' || priorityFilter !== 'all';

  const activeCard = useMemo(
    () => cards.find((card) => card.id === activeCardId) ?? null,
    [cards, activeCardId]
  );

  const labelById = useMemo(() => new Map(labels.map((label) => [label.id, label])), [labels]);

  const labelsByCard = useMemo(() => {
    const map = new Map();
    cardLabels.forEach((link) => {
      const label = labelById.get(link.label_id);
      if (!label) return;
      if (!map.has(link.card_id)) map.set(link.card_id, []);
      map.get(link.card_id).push({ ...label, hex: LABEL_COLORS[label.color] || '#97A0AF' });
    });
    return map;
  }, [cardLabels, labelById]);

  const checklistsByCard = useMemo(() => {
    const map = new Map();
    checklists.forEach((checklist) => {
      if (!map.has(checklist.card_id)) map.set(checklist.card_id, []);
      map.get(checklist.card_id).push(checklist);
    });
    return map;
  }, [checklists]);

  const memberById = useMemo(() => new Map(members.map((member) => [member.userId, member])), [members]);

  // Display grouping. Filters are applied here so drag indexes always refer to
  // the full list, never to a filtered subset.
  const visibleCards = useMemo(() => {
    const term = search.trim().toLowerCase();
    return cards.filter((card) => {
      if (priorityFilter !== 'all' && card.priority !== priorityFilter) return false;
      if (term && !(card.title || '').toLowerCase().includes(term)) return false;
      return true;
    });
  }, [cards, search, priorityFilter]);

  const cardsByList = useMemo(() => groupByList(visibleCards, lists), [visibleCards, lists]);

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

  /* ----------------------------- drag & drop ---------------------------- */
  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    // Dropped outside any list, or nowhere new: nothing to do.
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const previous = cards;
    setCards(moveCardInList(cards, draggableId, destination.droppableId, destination.index));

    try {
      await api.moveCard(draggableId, {
        listId: destination.droppableId,
        position: destination.index,
      });
      await load();
    } catch (err) {
      setCards(previous);
      toast.error(err.message || 'Could not move that card — put it back.');
    }
  };

  /* ------------------------------- actions ------------------------------ */
  const saveTitle = async () => {
    const next = title.trim();
    if (!next || next === data?.board?.title) return;
    await run(() => api.updateBoard(id, { title: next }), 'Board renamed');
  };

  const addList = async (event) => {
    event.preventDefault();
    const value = listTitle.trim();
    if (!value || busy) return;
    setBusy(true);
    const ok = await run(() => api.createList(id, { title: value }), 'List added');
    setBusy(false);
    if (ok) {
      setListTitle('');
      setAddingList(false);
    }
  };

  const renameList = async (list) => {
    const next = window.prompt('Rename list', list.title);
    if (!next || !next.trim() || next.trim() === list.title) return;
    await run(() => api.updateList(list.id, { title: next.trim() }), 'List renamed');
  };

  const deleteList = async (list) => {
    if (!window.confirm('Delete "' + list.title + '" and all of its cards?')) return;
    await run(() => api.deleteList(list.id), 'List deleted');
  };

  const moveList = async (listId, direction) => {
    const order = lists.map((list) => list.id);
    const index = order.indexOf(listId);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= order.length) return;

    order.splice(index, 1);
    order.splice(target, 0, listId);
    await run(() => api.reorderLists(id, order), 'List moved');
  };

  const addCard = async (cardTitle, listId) => run(() => api.createCard(listId, { title: cardTitle }), 'Card added');

  const deleteBoard = async () => {
    if (!window.confirm('Delete this board permanently?')) return;
    const ok = await run(() => api.deleteBoard(id), 'Board deleted');
    if (ok) navigate('/dashboard', { replace: true });
  };

  const toggleStar = () => {
    try {
      const raw = window.localStorage.getItem(STAR_KEY);
      const stars = raw ? JSON.parse(raw) : [];
      const next = stars.includes(id) ? stars.filter((item) => item !== id) : [...stars, id];
      window.localStorage.setItem(STAR_KEY, JSON.stringify(next));
      setData((current) => (current ? { ...current, starred: next.includes(id) } : current));
    } catch {
      /* cosmetic only */
    }
  };

  if (loading) {
    return (
      <AppShell fullBleed>
        <div style={{ padding: 16, display: 'flex', gap: 12 }}>
          {[0, 1, 2].map((index) => (
            <div className="skeleton" key={index} style={{ width: 272, height: 260 }} />
          ))}
        </div>
      </AppShell>
    );
  }

  if (!data) {
    return (
      <AppShell fullBleed>
        <div className="page" style={{ maxWidth: 620 }}>
          <ErrorAlert error={error || { message: 'This board could not be loaded.' }} />
          <p className="muted small" style={{ marginBottom: 14 }}>
            If you were removed from this board it will not open again. Otherwise, try again.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setLoading(true);
                load();
              }}
            >
              Try again
            </button>
            <Link to="/dashboard" className="btn btn-secondary">
              Back to boards
            </Link>
          </div>
        </div>
      </AppShell>
    );
  }

  const color = boardColor(data.board.background);
  const dragDisabled = !canEdit || filtering;

  return (
    <AppShell fullBleed>
      <div className="board-screen" style={{ background: color.base }}>
        <div className="board-bar">
          <Link to="/dashboard" className="crumb">
            Dashboard
          </Link>
          <span className="crumb">/</span>
          <input
            className="board-title-input"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            onBlur={saveTitle}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            disabled={!canManage}
            aria-label="Board title"
          />

          <div className="board-bar-right">
            <button
              type="button"
              className="btn-icon on-dark"
              onClick={toggleStar}
              aria-label="Star board"
              title="Star board"
            >
              {data.starred ? '\u2605' : '\u2606'}
            </button>

            <div style={{ display: 'flex' }}>
              {members.slice(0, 5).map((member) => (
                <Avatar
                  key={member.userId}
                  name={member.fullName || member.email}
                  src={member.avatarUrl}
                  size={26}
                  ring
                  title={(member.fullName || member.email) + ' · ' + member.role}
                />
              ))}
              {members.length > 5 ? (
                <span className="avatar" style={{ width: 26, height: 26, marginLeft: -6 }}>
                  +{members.length - 5}
                </span>
              ) : null}
            </div>

            <button type="button" className="btn btn-subtle" onClick={() => setShowMembers(true)}>
              Invite
            </button>

            {canDelete ? (
              <button type="button" className="btn btn-subtle" onClick={deleteBoard}>
                Delete
              </button>
            ) : null}
          </div>
        </div>

        <div className="board-toolbar">
          <input
            type="search"
            placeholder="Filter cards…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Filter cards"
          />
          <select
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

          <span className="small" style={{ color: 'rgba(255,255,255,0.85)' }}>
            {lists.length} lists · {cards.length} cards
            {filtering ? ' · filter on, dragging paused' : ''}
          </span>
        </div>

        {error ? (
          <div style={{ padding: '0 16px' }}>
            <ErrorAlert error={error} onDismiss={() => setError(null)} />
          </div>
        ) : null}

        <DragDropContext onDragEnd={onDragEnd}>
          <div className="lists">
            {lists.map((list, listIndex) => {
              const listCards = cardsByList.get(list.id) ?? [];

              return (
                <Droppable droppableId={list.id} key={list.id} isDropDisabled={dragDisabled}>
                  {(provided, snapshot) => (
                    <ListColumn
                      list={list}
                      cardCount={listCards.length}
                      canEdit={canEdit}
                      isDraggingOver={snapshot.isDraggingOver && !dragDisabled}
                      droppableRef={provided.innerRef}
                      droppableProps={provided.droppableProps}
                      placeholder={provided.placeholder}
                      onAddCard={addCard}
                      onRename={renameList}
                      onDelete={deleteList}
                      onMoveList={moveList}
                      canMoveLeft={listIndex > 0}
                      canMoveRight={listIndex < lists.length - 1}
                    >
                      {listCards.map((card, index) => {
                        const assignee = card.assignee_id ? memberById.get(card.assignee_id) : null;
                        const progress = checklistProgress(checklists, card.id);

                        return (
                          <Draggable
                            draggableId={card.id}
                            index={index}
                            key={card.id}
                            isDragDisabled={dragDisabled}
                          >
                            {(dragProvided, dragSnapshot) => (
                              <div
                                ref={dragProvided.innerRef}
                                {...dragProvided.draggableProps}
                                {...dragProvided.dragHandleProps}
                                style={dragProvided.draggableProps.style}
                              >
                                <Card
                                  card={card}
                                  labels={labelsByCard.get(card.id) ?? []}
                                  assignee={assignee}
                                  checklistDone={progress.done}
                                  checklistTotal={progress.total}
                                  dragging={dragSnapshot.isDragging}
                                  onOpen={() => setActiveCardId(card.id)}
                                />
                              </div>
                            )}
                          </Draggable>
                        );
                      })}
                    </ListColumn>
                  )}
                </Droppable>
              );
            })}

            {canEdit ? (
              <div className="add-list">
                {addingList ? (
                  <form className="add-list-form" onSubmit={addList}>
                    <input
                      className="input"
                      autoFocus
                      maxLength={80}
                      placeholder="Enter list title…"
                      value={listTitle}
                      onChange={(event) => setListTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Escape') {
                          setAddingList(false);
                          setListTitle('');
                        }
                      }}
                    />
                    <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                      <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                        {busy ? 'Adding…' : 'Add list'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => {
                          setAddingList(false);
                          setListTitle('');
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <button type="button" className="add-list-trigger" onClick={() => setAddingList(true)}>
                    + Add another list
                  </button>
                )}
              </div>
            ) : null}

            {lists.length === 0 ? (
              <div className="empty" style={{ minWidth: 280, flex: 1 }}>
                <h3>This board has no lists yet</h3>
                <p>
                  {canEdit
                    ? 'Lists are the stages your work moves through. Add To Do, In Progress and Done.'
                    : 'The owner has not added any lists yet.'}
                </p>
                {canEdit ? (
                  <button type="button" className="btn btn-primary" onClick={() => setAddingList(true)}>
                    Add the first list
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>
        </DragDropContext>
      </div>

      {activeCard ? (
        <CardDrawer
          card={activeCard}
          boardId={id}
          lists={lists}
          members={members}
          labels={labels}
          attachedLabelIds={cardLabels
            .filter((link) => link.card_id === activeCard.id)
            .map((link) => link.label_id)}
          checklists={checklistsByCard.get(activeCard.id) ?? []}
          canEdit={canEdit}
          onClose={() => setActiveCardId(null)}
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

function MembersModal({ boardId, members, canManage, onClose, onChanged }) {
  const toast = useToast();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const invite = async (event) => {
    event.preventDefault();
    if (!email.trim() || busy) return;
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
      title="Board members"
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
            <div style={{ fontSize: 13.5, fontWeight: 500 }}>{member.fullName || member.email}</div>
            <div className="small dim" style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {member.email}
            </div>
          </div>

          {canManage && member.role !== 'owner' ? (
            <>
              <select
                className="select"
                style={{ width: 100, height: 30 }}
                value={member.role}
                onChange={(event) => changeRole(member.userId, event.target.value)}
                aria-label={'Role for ' + (member.fullName || member.email)}
              >
                <option value="admin">admin</option>
                <option value="member">member</option>
                <option value="viewer">viewer</option>
              </select>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => remove(member.userId)}>
                Remove
              </button>
            </>
          ) : (
            <span className="badge-due">{member.role}</span>
          )}
        </div>
      ))}

      {canManage ? (
        <form onSubmit={invite} style={{ marginTop: 14 }}>
          <div className="form-row">
            <label className="form-field">
              <span className="form-label">Email</span>
              <input
                className="input"
                type="email"
                placeholder="teammate@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="form-field">
              <span className="form-label">Role</span>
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
          <span className="form-hint">They need an existing FlowBoard account.</span>
        </form>
      ) : null}
    </Modal>
  );
}
