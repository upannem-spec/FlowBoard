import { useState } from 'react';
import Card from './Card.jsx';

export default function ListColumn({
  list,
  cards,
  canEdit,
  isTarget,
  renderLabels,
  assigneeOf,
  checklistOf,
  onOpenCard,
  onAddCard,
  onRename,
  onDelete,
  onDropCard,
  onDragOverList,
  onDragLeaveList,
  onDragStartList,
  onDropList,
  onDragStartCard,
  onDragEndCard,
  draggingCardId,
  draggingListId,
  filtering,
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (!title.trim()) return;
    setBusy(true);
    const ok = await onAddCard(title.trim(), list.id);
    setBusy(false);
    if (ok) {
      setTitle('');
      setAdding(false);
    }
  };

  return (
    <section
      className={'list' + (isTarget ? ' is-target' : '')}
      onDragOver={(event) => {
        if (!canEdit) return;
        event.preventDefault();
        onDragOverList(list.id);
      }}
      onDragLeave={() => onDragLeaveList(list.id)}
      onDrop={(event) => {
        event.preventDefault();
        onDropCard(list.id, cards.length);
      }}
      aria-label={'List ' + list.title}
    >
      <header
        className="list-head"
        draggable={canEdit && !filtering}
        onDragStart={() => onDragStartList(list.id)}
        onDragEnd={onDragEndCard}
        onDragOver={(event) => {
          if (draggingListId) event.preventDefault();
        }}
        onDrop={(event) => {
          if (!draggingListId) return;
          event.preventDefault();
          event.stopPropagation();
          onDropList(list.id);
        }}
      >
        <button
          type="button"
          className="list-title"
          onClick={() => canEdit && onRename(list)}
          title={canEdit ? 'Rename list' : list.title}
        >
          {list.title}
        </button>
        <span className="list-count">{cards.length}</span>
        {canEdit ? (
          <button
            type="button"
            className="btn-icon"
            onClick={() => onDelete(list)}
            aria-label={'Delete list ' + list.title}
            title="Delete list"
          >
            &times;
          </button>
        ) : null}
      </header>

      <div className="list-body">
        {cards.length === 0 ? (
          <div className="list-empty">
            {canEdit ? 'Drop a card here, or add one below' : 'No cards'}
          </div>
        ) : null}

        {cards.map((card) => (
          <Card
            key={card.id}
            card={card}
            labels={renderLabels(card)}
            assignee={assigneeOf(card)}
            checklistDone={checklistOf(card).done}
            checklistTotal={checklistOf(card).total}
            draggable={canEdit && !filtering}
            dragging={draggingCardId === card.id}
            onOpen={() => onOpenCard(card)}
            onDragStart={() => onDragStartCard(card)}
            onDragEnd={onDragEndCard}
          />
        ))}
      </div>

      {canEdit ? (
        <div className="list-foot">
          {adding ? (
            <form onSubmit={submit}>
              <textarea
                className="textarea"
                rows={2}
                autoFocus
                placeholder="Enter a title for this card…"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    submit(event);
                  }
                  if (event.key === 'Escape') {
                    setAdding(false);
                    setTitle('');
                  }
                }}
              />
              <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy || !title.trim()}>
                  {busy ? 'Adding…' : 'Add card'}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setAdding(false);
                    setTitle('');
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <button type="button" className="add-card-btn" onClick={() => setAdding(true)}>
              + Add a card
            </button>
          )}
        </div>
      ) : null}
    </section>
  );
}
