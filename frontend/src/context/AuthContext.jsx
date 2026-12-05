import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, clearSession, getAccessToken, setSession } from '../lib/api.js';

const AuthContext = createContext(null);

const normalize = (row) => ({
  id: row.id,
  email: row.email,
  fullName: row.full_name || row.fullName || '',
  jobTitle: row.job_title || row.jobTitle || '',
  avatarUrl: row.avatar_url || row.avatarUrl || null,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);

  // Restore the session on a hard refresh.
  useEffect(() => {
    let cancelled = false;

    (async () => {
      if (!getAccessToken()) {
        setBooting(false);
        return;
      }
      try {
        const payload = await api.me();
        if (!cancelled) setUser(normalize(payload.user));
      } catch {
        clearSession();
      } finally {
        if (!cancelled) setBooting(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const payload = await api.login({ email, password });
    setSession(payload.session);
    setUser(normalize(payload.user));
    return payload;
  }, []);

  const register = useCallback(async (fullName, email, password) => {
    const payload = await api.register({ fullName, email, password });
    if (payload.session) {
      setSession(payload.session);
      setUser(normalize(payload.user));
    }
    return payload;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Token may already be gone - local cleanup is what matters.
    }
    clearSession();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const payload = await api.me();
    setUser(normalize(payload.user));
    return normalize(payload.user);
  }, []);

  const value = useMemo(
    () => ({ user, booting, login, register, logout, refreshUser }),
    [user, booting, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
