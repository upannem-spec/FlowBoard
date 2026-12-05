import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  api,
  clearSession,
  getAccessToken,
  setSession,
  setSessionExpiredHandler,
} from '../lib/api.js';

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
  const [bootError, setBootError] = useState(null);

  /**
   * Restores the session on a hard refresh.
   * Only a definitive auth failure (401/403) clears the tokens. A cold start,
   * a timeout or a 5xx must NOT sign the user out - that was the bug that made
   * the app look broken whenever Render was waking up.
   */
  const restore = useCallback(async () => {
    if (!getAccessToken()) {
      setBooting(false);
      return;
    }

    setBooting(true);
    try {
      const payload = await api.me();
      setUser(normalize(payload.user));
      setBootError(null);
    } catch (error) {
      if (error?.status === 401 || error?.status === 403) {
        clearSession();
        setUser(null);
        setBootError(null);
      } else {
        setBootError(error);
      }
    } finally {
      setBooting(false);
    }
  }, []);

  useEffect(() => {
    restore();
  }, [restore]);

  // A failed refresh means the session is genuinely gone: drop the shell too.
  useEffect(() => {
    setSessionExpiredHandler(() => {
      setUser(null);
      setBootError(null);
    });
    return () => setSessionExpiredHandler(null);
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
    // Clear locally first so the button responds instantly on a cold API.
    clearSession();
    setUser(null);
    setBootError(null);
    api.logout().catch(() => {
      /* the session may already be gone; nothing to do */
    });
  }, []);

  const refreshUser = useCallback(async () => {
    const payload = await api.me();
    setUser(normalize(payload.user));
    return normalize(payload.user);
  }, []);

  const value = useMemo(
    () => ({ user, booting, bootError, retryBoot: restore, login, register, logout, refreshUser }),
    [user, booting, bootError, restore, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
