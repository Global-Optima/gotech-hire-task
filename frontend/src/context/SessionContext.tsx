import React, { createContext, useContext } from 'react';
import { Socket } from 'socket.io-client';

interface SessionContextValue {
  apiUrl: string;
  token: string;
  userId: number;
  socket: Socket;
}

const SessionContext = createContext<SessionContextValue | null>(null);

interface SessionProviderProps {
  children: React.ReactNode;
  value: SessionContextValue;
}

export function SessionProvider({ children, value }: SessionProviderProps) {
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error('useSession must be used within SessionProvider');
  }

  return context;
}
