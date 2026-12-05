import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import Navbar from './Navbar.jsx';
import Sidebar from './Sidebar.jsx';

export default function AppShell({
  children,
  boards,
  onNewBoard,
  search,
  onSearchChange,
  fullBleed = false,
}) {
  const [fetched, setFetched] = useState(null);
  const [listError, setListError] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Pages that already hold the board list pass it in; pages that do not get
  // the sidebar filled from here. Checking `boards` rather than its length
  // avoids a duplicate GET /boards on every board page.
  useEffect(() => {
    if (boards) return undefined;
    let cancelled = false;
    api
      .listBoards()
      .then((payload) => {
        if (!cancelled) setFetched(Array.isArray(payload.boards) ? payload.boards : []);
      })
      .catch((error) => {
        if (!cancelled) {
          setFetched([]);
          setListError(error);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [boards]);

  const list = boards ?? fetched ?? [];

  return (
    <div className="app">
      <Navbar
        search={search}
        onSearchChange={onSearchChange}
        onCreate={onNewBoard}
        onToggleSidebar={() => setSidebarOpen(true)}
      />

      <div className="body-row">
        <Sidebar
          boards={list}
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          error={listError}
        />
        <main className="content" style={fullBleed ? { padding: 0 } : undefined}>
          {children}
        </main>
      </div>
    </div>
  );
}
