import Avatar from './Avatar.jsx';
import { isOverdue, shortDate } from '../lib/format.js';

export default function Card({
  card,
  labels = [],
  assignee,
  checklistDone = 0,
  checklistTotal = 0,
  draggable = false,
  dragging = false,
  onOpen,
  onDragStart,
  onDragEnd,
}) {
  const overdue = isOverdue(card.due_date, card.is_done);

  return (
    <article
      className={'card' + (card.is_done ? ' is-done' : '') + (dragging ? ' dragging' : '')}
      draggable={draggable}
      onDragStart={(event) => {
        // Firefox refuses to start a drag unless some data is set.
        event.dataTransfer.setData('text/plain', card.id);
        event.dataTransfer.effectAllowed = 'move';
        onDragStart?.();
      }}
      onDragEnd={onDragEnd}
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen?.();
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={'Open card ' + card.title}
    >
      {labels.length > 0 ? (
        <div className="card-labels">
          {labels.map((label) => (
            <span
              key={label.id}
              className="card-label"
              style={{ background: label.hex }}
              title={label.name}
            />
          ))}
        </div>
      ) : null}

      <div className="card-title">{card.title}</div>

      <div className="card-foot">
        {card.due_date ? (
          <span className={'badge-due' + (overdue ? ' overdue' : '')} title={'Due ' + card.due_date}>
            &#128197; {shortDate(card.due_date)}
          </span>
        ) : null}

        <span className={'badge-prio prio-' + (card.priority || 'medium')}>{card.priority}</span>

        {card.description ? (
          <span className="card-meta-icon" title="Has a description">
            &#128221;
          </span>
        ) : null}

        {checklistTotal > 0 ? (
          <span className="card-meta-icon" title={checklistDone + ' of ' + checklistTotal + ' done'}>
            &#9745; {checklistDone}/{checklistTotal}
          </span>
        ) : null}

        <span className="spacer" />

        {assignee ? (
          <Avatar
            name={assignee.fullName || assignee.email}
            src={assignee.avatarUrl}
            size={22}
            title={'Assigned to ' + (assignee.fullName || assignee.email)}
          />
        ) : null}
      </div>
    </article>
  );
}
