import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { LOCAL_STORAGE_KEYS } from '../constants';
import { api } from '../utils/api';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  token: string | null;
  userId: number | null;
  user: User | null;
  isAuthenticated: boolean;
  login: (token: string, userId: number) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => 
    localStorage.getItem(LOCAL_STORAGE_KEYS.TOKEN)
  );
  const [userId, setUserId] = useState<number | null>(() => {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEYS.USER_ID);
    return stored ? Number(stored) : null;
  });
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      if (token) {
        try {
          const currentUser = await api.users.getCurrent();
          setUser(currentUser);
        } catch (error) {
          logout();
        }
      }
      setLoading(false);
    };
    loadUser();
  }, [token]);

  const login = useCallback((newToken: string, newUserId: number) => {
    localStorage.setItem(LOCAL_STORAGE_KEYS.TOKEN, newToken);
    localStorage.setItem(LOCAL_STORAGE_KEYS.USER_ID, String(newUserId));
    setToken(newToken);
    setUserId(newUserId);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(LOCAL_STORAGE_KEYS.TOKEN);
    localStorage.removeItem(LOCAL_STORAGE_KEYS.USER_ID);
    setToken(null);
    setUserId(null);
    setUser(null);
  }, []);

  const value: AuthContextValue = {
    token,
    userId,
    user,
    isAuthenticated: !!token,
    login,
    logout,
    loading,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
