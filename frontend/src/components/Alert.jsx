export default function Alert({ tone = 'error', title, children, onDismiss }) {
  return (
    <div className={'alert alert-' + tone} role={tone === 'error' ? 'alert' : 'status'}>
      <div style={{ flex: 1 }}>
        {title ? <strong>{title}</strong> : null}
        {title && children ? ' ' : null}
        {children}
      </div>
      {onDismiss ? (
        <button type="button" className="btn-icon" onClick={onDismiss} aria-label="Dismiss">
          &times;
        </button>
      ) : null}
    </div>
  );
}

export function ErrorAlert({ error, onDismiss }) {
  if (!error) return null;
  const details = Array.isArray(error.details) ? error.details : [];

  return (
    <Alert tone="error" title={error.message || 'Something went wrong.'} onDismiss={onDismiss}>
      {details.length > 0 ? (
        <ul>
          {details.map((item, index) => (
            <li key={index}>
              {item.field ? <code>{item.field}</code> : null} {item.message}
            </li>
          ))}
        </ul>
      ) : null}
      {error.status ? <span className="small dim"> ({error.status})</span> : null}
    </Alert>
  );
}
