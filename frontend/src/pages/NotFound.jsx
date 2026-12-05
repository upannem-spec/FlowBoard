import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <main className="page narrow center">
      <h1>404</h1>
      <p className="muted">That page does not exist.</p>
      <Link to="/dashboard" className="btn btn-primary">
        Back to my boards
      </Link>
    </main>
  );
}
