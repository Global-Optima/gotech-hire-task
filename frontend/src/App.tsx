import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ChatPage from './components/ChatPage';

function AppRoutes() {
  const { token, login } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/chat" /> : <LoginPage onLogin={login} />} />
      <Route path="/register" element={token ? <Navigate to="/chat" /> : <RegisterPage onLogin={login} />} />
      <Route
        path="/chat"
        element={
          token ? (
            <SocketProvider>
              <ChatPage />
            </SocketProvider>
          ) : (
            <Navigate to="/login" />
          )
        }
      />
      <Route path="*" element={<Navigate to={token ? '/chat' : '/login'} />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
