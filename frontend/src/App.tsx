import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { io, Socket } from 'socket.io-client';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ChatPage from './components/ChatPage';
import { SOCKET_URL, STORAGE_KEYS } from './config';
import { AuthSession } from './types/chat';

function readStoredSession(): AuthSession | null {
  const token = localStorage.getItem(STORAGE_KEYS.token);
  const userId = localStorage.getItem(STORAGE_KEYS.userId);
  const username = localStorage.getItem(STORAGE_KEYS.username);

  if (!token || !userId || !username) {
    return null;
  }

  return {
    token,
    userId: Number.parseInt(userId, 10),
    username,
  };
}

export default function App() {
  const [session, setSession] = useState<AuthSession | null>(() => readStoredSession());
  const [socket, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!session) {
      setSocket((currentSocket) => {
        currentSocket?.disconnect();
        return null;
      });
      return;
    }

    const nextSocket = io(SOCKET_URL, {
      autoConnect: false,
      auth: {
        token: session.token,
      },
    });

    nextSocket.connect();
    setSocket(nextSocket);

    return () => {
      nextSocket.disconnect();
      setSocket((currentSocket) => (currentSocket === nextSocket ? null : currentSocket));
    };
  }, [session]);

  const handleLogin = (nextSession: AuthSession) => {
    localStorage.setItem(STORAGE_KEYS.token, nextSession.token);
    localStorage.setItem(STORAGE_KEYS.userId, String(nextSession.userId));
    localStorage.setItem(STORAGE_KEYS.username, nextSession.username);
    setSession(nextSession);
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.userId);
    localStorage.removeItem(STORAGE_KEYS.username);
    setSession(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={session ? <Navigate to="/chat" /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/register" element={session ? <Navigate to="/chat" /> : <RegisterPage onLogin={handleLogin} />} />
        <Route
          path="/chat"
          element={
            session ? (
              <ChatPage session={session} socket={socket} onLogout={handleLogout} />
            ) : (
              <Navigate to="/login" />
            )
          }
        />
        <Route path="*" element={<Navigate to={session ? '/chat' : '/login'} />} />
      </Routes>
    </BrowserRouter>
  );
}
