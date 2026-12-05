import { Link } from 'react-router-dom';
import useDocumentTitle from '../lib/useDocumentTitle.js';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24 }}>
      <div style={{ textAlign: 'center' }}>
        <p className="dim" style={{ fontFamily: 'monospace' }}>404</p>
        <h1 style={{ marginTop: 6 }}>This page does not exist</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          The link may be old, or the board may have been deleted.
        </p>
        <div style={{ marginTop: 18 }}>
          <Link to="/dashboard" className="btn btn-primary">
            Back to boards
          </Link>
        </div>
      </div>
    </div>
  );
}
