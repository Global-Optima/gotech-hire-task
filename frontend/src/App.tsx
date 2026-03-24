import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import ChatPage from './components/ChatPage';
import { ROUTES } from './constants';

function AppRoutes(): JSX.Element {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh' 
      }}>
        Loading...
      </div>
    );
  }

  return (
    <Routes>
      <Route 
        path={ROUTES.LOGIN} 
        element={isAuthenticated ? <Navigate to={ROUTES.CHAT} /> : <LoginPage />} 
      />
      <Route 
        path={ROUTES.REGISTER} 
        element={isAuthenticated ? <Navigate to={ROUTES.CHAT} /> : <RegisterPage />} 
      />
      <Route
        path={ROUTES.CHAT}
        element={
          isAuthenticated ? (
            <SocketProvider>
              <ChatPage />
            </SocketProvider>
          ) : (
            <Navigate to={ROUTES.LOGIN} />
          )
        }
      />
      <Route 
        path="*" 
        element={<Navigate to={isAuthenticated ? ROUTES.CHAT : ROUTES.LOGIN} />} 
      />
    </Routes>
  );
}

export default function App(): JSX.Element {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
