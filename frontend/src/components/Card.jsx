import Avatar from './Avatar.jsx';
import { isOverdue, shortDate } from '../lib/format.js';

/**
 * Presentational card. Drag behaviour is supplied by <Draggable> in Board.jsx,
 * which wraps this component.
 */
export default function Card({
  card,
  labels = [],
  assignee,
  checklistDone = 0,
  checklistTotal = 0,
  dragging = false,
  onOpen,
}) {
  const overdue = isOverdue(card.due_date, card.is_done);
  const visibleLabels = labels.slice(0, 3);
  const extraLabels = labels.length - visibleLabels.length;

  return (
    <article
      className={'card' + (card.is_done ? ' is-done' : '') + (dragging ? ' dragging' : '')}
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
      {visibleLabels.length > 0 ? (
        <div className="card-labels">
          {visibleLabels.map((label) => (
            <span
              key={label.id}
              className="card-label"
              style={{ background: label.hex }}
              title={label.name}
            />
          ))}
          {extraLabels > 0 ? <span className="card-label-more">+{extraLabels}</span> : null}
        </div>
      ) : null}

      <div className="card-title">{card.title}</div>

      <div className="card-foot">
        {card.due_date ? (
          <span className={'badge-due' + (overdue ? ' overdue' : '')} title={'Due ' + card.due_date}>
            &#128197; {shortDate(card.due_date)}
          </span>
        ) : null}

        <span className={'badge-prio prio-' + (card.priority || 'medium')}>
          {card.priority || 'medium'}
        </span>

        {card.description ? (
          <span className="card-meta-icon" title="Has a description">
            &#128196;
          </span>
        ) : null}

        {checklistTotal > 0 ? (
          <span className="card-meta-icon" title={checklistDone + ' of ' + checklistTotal + ' done'}>
            &#9745; {checklistDone}/{checklistTotal}
          </span>
        ) : null}

        {card.is_done ? (
          <span className="card-meta-icon" style={{ color: '#36B37E' }} title="Done">
            &#10003;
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
