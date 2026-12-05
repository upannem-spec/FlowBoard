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
  const [fetched, setFetched] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Pages that already hold the board list pass it in; pages that do not get
  // the sidebar filled from here.
  useEffect(() => {
    if (boards && boards.length > 0) return undefined;
    let cancelled = false;
    api
      .listBoards()
      .then((payload) => {
        if (!cancelled) setFetched(Array.isArray(payload.boards) ? payload.boards : []);
      })
      .catch(() => {
        if (!cancelled) setFetched([]);
      });
    return () => {
      cancelled = true;
    };
  }, [boards]);

  const list = boards && boards.length > 0 ? boards : fetched;

  return (
    <div className="app">
      <Navbar
        search={search}
        onSearchChange={onSearchChange}
        onCreate={onNewBoard}
        onToggleSidebar={() => setSidebarOpen(true)}
      />

      <div className="body-row">
        <Sidebar boards={list} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="content" style={fullBleed ? { padding: 0 } : undefined}>
          {children}
        </main>
      </div>
    </div>
  );
}
