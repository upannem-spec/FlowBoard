export default function ErrorBanner({ error, onDismiss }) {
  if (!error) return null;

  const details = Array.isArray(error.details) ? error.details : [];

  return (
    <div className="alert alert-error" role="alert">
      <div>
        <strong>{error.message || 'Something went wrong.'}</strong>
        {details.length > 0 && (
          <ul className="alert-list">
            {details.map((item) => (
              <li key={`${item.field}-${item.message}`}>
                {item.field ? <code>{item.field}</code> : null} {item.message}
              </li>
            ))}
          </ul>
        )}
      </div>
      {onDismiss ? (
        <button type="button" className="icon-btn" onClick={onDismiss} aria-label="Dismiss">
          &times;
        </button>
      ) : null}
    </div>
  );
}
