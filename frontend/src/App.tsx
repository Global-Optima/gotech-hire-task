import React, { useEffect, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { Toaster } from 'react-hot-toast';
import LoginPage from './auth/LoginPage';
import RegisterPage from './auth/RegisterPage';
import ChatPage from './chat/ChatPage';

// Базовый URL API может переопределяться через Vite env.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const SESSION_EXPIRED_MESSAGE = 'Session expired. Please log in again.';

// Корневой компонент фронтенда управляет авторизацией и маршрутизацией.
export default function App() {
  // Токен и userId восстанавливаются из localStorage, чтобы сохранять сессию после refresh.
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [userId, setUserId] = useState<number | null>(
    localStorage.getItem('userId') ? parseInt(localStorage.getItem('userId')!) : null
  );
  const [authMessage, setAuthMessage] = useState<string>('');

  // Один socket-инстанс создается на текущий токен и передается в ChatPage.
  const socket = useMemo(
    () =>
      io(API_URL, {
        autoConnect: Boolean(token),
        auth: {
          token: token || '',
        },
      }),
    [token],
  );

  useEffect(() => {
    return () => {
      socket.disconnect();
    };
  }, [socket]);

  // Логин обновляет persisted auth state и локальное состояние приложения.
  const handleLogin = (newToken: string, newUserId: number) => {
    localStorage.setItem('token', newToken);
    localStorage.setItem('userId', String(newUserId));
    setToken(newToken);
    setUserId(newUserId);
    setAuthMessage('');
  };

  // Logout полностью очищает клиентскую сессию.
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    setToken(null);
    setUserId(null);
    setAuthMessage('');
  };

  // Истекшая сессия очищает auth state и показывает сообщение на auth-странице.
  const handleSessionExpired = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('userId');
    setToken(null);
    setUserId(null);
    setAuthMessage(SESSION_EXPIRED_MESSAGE);
  };

  return (
    <>
      <Toaster position="top-right" />
      {/* BrowserRouter переключает пользователя между auth-страницами и чат-экраном. */}
      <BrowserRouter>
        <Routes>
          {/* Неавторизованный пользователь попадает на login/register, авторизованный перенаправляется в chat. */}
          <Route path="/login" element={token ? <Navigate to="/chat" /> : <LoginPage onLogin={handleLogin} apiUrl={API_URL} authMessage={authMessage} />} />
          <Route path="/register" element={token ? <Navigate to="/chat" /> : <RegisterPage onLogin={handleLogin} apiUrl={API_URL} authMessage={authMessage} />} />
          <Route
            path="/chat"
            element={token ? <ChatPage token={token} userId={userId!} socket={socket} apiUrl={API_URL} onLogout={handleLogout} onSessionExpired={handleSessionExpired} /> : <Navigate to="/login" />}
          />
          {/* Любой неизвестный путь ведет либо в чат, либо на страницу логина. */}
          <Route path="*" element={<Navigate to={token ? '/chat' : '/login'} />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}
