import { useState } from 'react';

/**
 * Presentational list shell. The droppable ref/props and the <Draggable> cards
 * are passed in by Board.jsx, which owns the DragDropContext.
 */
export default function ListColumn({
  list,
  cardCount,
  canEdit,
  isDraggingOver,
  droppableRef,
  droppableProps,
  placeholder,
  children,
  onAddCard,
  onRename,
  onDelete,
  onMoveList,
  canMoveLeft,
  canMoveRight,
}) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const value = title.trim();
    if (!value || busy) return;

    setBusy(true);
    const ok = await onAddCard(value, list.id);
    setBusy(false);

    if (ok) {
      setTitle('');
      setAdding(false);
    }
  };

  return (
    <section
      className={'list' + (isDraggingOver ? ' is-target' : '')}
      ref={droppableRef}
      {...droppableProps}
      aria-label={'List ' + list.title}
    >
      <header className="list-head">
        <button
          type="button"
          className="list-title"
          onClick={() => canEdit && onRename(list)}
          title={canEdit ? 'Rename list' : list.title}
        >
          {list.title}
        </button>
        <span className="list-count">{cardCount}</span>

        {canEdit ? (
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="btn-icon"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={'List actions for ' + list.title}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              &hellip;
            </button>

            {menuOpen ? (
              <div
                className="menu"
                role="menu"
                style={{ position: 'absolute', right: 0, top: 30, minWidth: 190, zIndex: 20 }}
                onMouseLeave={() => setMenuOpen(false)}
              >
                <button
                  type="button"
                  className="menu-item"
                  disabled={!canMoveLeft}
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveList(list.id, -1);
                  }}
                >
                  Move left
                </button>
                <button
                  type="button"
                  className="menu-item"
                  disabled={!canMoveRight}
                  onClick={() => {
                    setMenuOpen(false);
                    onMoveList(list.id, 1);
                  }}
                >
                  Move right
                </button>
                <button
                  type="button"
                  className="menu-item"
                  onClick={() => {
                    setMenuOpen(false);
                    onRename(list);
                  }}
                >
                  Rename
                </button>
                <button
                  type="button"
                  className="menu-item"
                  style={{ color: '#DE350B' }}
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete(list);
                  }}
                >
                  Delete list
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </header>

      <div className="list-body">
        {children}
        {placeholder}
        {cardCount === 0 ? (
          <div className="list-empty">{canEdit ? 'Drop a card here' : 'No cards'}</div>
        ) : null}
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
