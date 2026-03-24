import { useState, useCallback } from 'react';
import { api } from '../utils/api';
import { useAuth } from '../contexts/AuthContext';
import type { ApiError } from '../types';

interface UseAuthFormReturn {
  username: string;
  password: string;
  loading: boolean;
  error: string | null;
  setUsername: (value: string) => void;
  setPassword: (value: string) => void;
  handleLogin: () => Promise<boolean>;
  handleRegister: () => Promise<boolean>;
  clearError: () => void;
}

export function useAuthForm(): UseAuthFormReturn {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const handleLogin = useCallback(async (): Promise<boolean> => {
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.auth.login(username, password);
      login(response.token, response.userId);
      return true;
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.error || 'Login failed');
      return false;
    } finally {
      setLoading(false);
    }
  }, [username, password, login]);

  const handleRegister = useCallback(async (): Promise<boolean> => {
    if (!username.trim() || !password.trim()) {
      setError('Username and password are required');
      return false;
    }

    if (username.length < 3) {
      setError('Username must be at least 3 characters');
      return false;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters');
      return false;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await api.auth.register(username, password);
      login(response.token, response.userId);
      return true;
    } catch (err) {
      const apiError = err as ApiError;
      setError(apiError.error || 'Registration failed');
      return false;
    } finally {
      setLoading(false);
    }
  }, [username, password, login]);

  return {
    username,
    password,
    loading,
    error,
    setUsername,
    setPassword,
    handleLogin,
    handleRegister,
    clearError,
  };
}
