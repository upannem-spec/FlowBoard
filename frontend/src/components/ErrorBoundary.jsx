import { Component } from 'react';

/**
 * Catches render errors so a bug in one screen shows a message instead of a
 * blank white page.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[render]', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div style={{ display: 'grid', placeItems: 'center', minHeight: '100vh', padding: 24 }}>
        <div className="empty" style={{ maxWidth: 440 }}>
          <h3>Something went wrong on this screen</h3>
          <p>{this.state.error.message}</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
            <a className="btn btn-secondary" href="/dashboard">
              Back to boards
            </a>
          </div>
        </div>
      </div>
    );
  }
}
