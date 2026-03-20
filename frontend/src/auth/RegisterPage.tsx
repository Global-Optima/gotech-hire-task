import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { validateCredentials, ValidationErrors, getErrorMessage } from '../utils/validation';

interface Props {
  onLogin: (token: string, userId: number) => void;
  apiUrl: string;
  authMessage?: string;
}

// Экран регистрации создает пользователя и логинит его сразу после успешного ответа backend.
export default function RegisterPage({ onLogin, apiUrl, authMessage }: Props) {
  // Локальное состояние формы регистрации.
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [validationErrors, setValidationErrors] = useState<ValidationErrors>({});

  // Отправляем registration-запрос и поднимаем auth state наверх при успехе.
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Валидируем форму перед отправкой.
    const errors = validateCredentials(username, password);
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      Object.values(errors).forEach(error => toast.error(error));
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch(`${apiUrl}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Ошибка с бэкенда.
        const errMsg = data.message || data.error || 'Ошибка регистрации';
        toast.error(errMsg);
        return;
      }

      if (data.token && data.userId) {
        // Успешная регистрация.
        localStorage.setItem('token', data.token);
        localStorage.setItem('userId', String(data.userId));
        toast.success('Успешно зарегистрированы!');
        setValidationErrors({});
        setUsername('');
        setPassword('');
        onLogin(data.token, data.userId);
      } else {
        toast.error('Неожиданный ответ сервера');
      }
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Простая центрированная форма регистрации.
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '300px' }}>
        <h2>Register</h2>
        {authMessage && (
          <div style={{ padding: '8px 10px', backgroundColor: '#fff3cd', color: '#7a5d00', borderRadius: '4px', fontSize: '14px' }}>
            {authMessage}
          </div>
        )}
        <div>
          <input
            placeholder="Username"
            value={username}
            onChange={e => {
              setUsername(e.target.value);
              if (validationErrors.username) setValidationErrors(prev => ({ ...prev, username: undefined }));
            }}
            disabled={isLoading}
            style={{
              padding: '8px',
              fontSize: '16px',
              width: '100%',
              boxSizing: 'border-box',
              borderColor: validationErrors.username ? '#dc3545' : '#ccc',
              border: '1px solid',
            }}
          />
          {validationErrors.username && <span style={{ color: '#dc3545', fontSize: '12px' }}>{validationErrors.username}</span>}
        </div>
        <div>
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => {
              setPassword(e.target.value);
              if (validationErrors.password) setValidationErrors(prev => ({ ...prev, password: undefined }));
            }}
            disabled={isLoading}
            style={{
              padding: '8px',
              fontSize: '16px',
              width: '100%',
              boxSizing: 'border-box',
              borderColor: validationErrors.password ? '#dc3545' : '#ccc',
              border: '1px solid',
            }}
          />
          {validationErrors.password && <span style={{ color: '#dc3545', fontSize: '12px' }}>{validationErrors.password}</span>}
        </div>
        <button
          type="submit"
          disabled={isLoading}
          style={{
            padding: '10px',
            fontSize: '16px',
            cursor: isLoading ? 'not-allowed' : 'pointer',
            opacity: isLoading ? 0.6 : 1,
          }}
        >
          {isLoading ? 'Загружаю...' : 'Register'}
        </button>
        <a href="/login" style={{ textAlign: 'center', textDecoration: 'none', color: '#007bff' }}>
          Already have an account? Login
        </a>
      </form>
    </div>
  );
}
