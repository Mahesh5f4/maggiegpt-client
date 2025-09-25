import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';

export const AuthContext = createContext({
  token: null,
  isAuthenticated: false,
  setToken: () => {},
  login: async () => {},
  logout: () => {}
});

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => {
    try { return localStorage.getItem('token'); } catch { return null; }
  });

  useEffect(() => {
    try {
      if (token) localStorage.setItem('token', token);
      else localStorage.removeItem('token');
    } catch {}
  }, [token]);

  const login = useCallback((newToken) => {
    setToken(newToken || null);
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    try {
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('guestMessageCount');
    } catch {}
  }, []);

  const value = useMemo(() => ({
    token,
    isAuthenticated: Boolean(token),
    setToken,
    login,
    logout
  }), [token, login, logout]);

  return (
    <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
  );
}


