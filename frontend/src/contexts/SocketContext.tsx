import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { WS_URL, SOCKET_EVENTS, CONNECTION_STATUS } from '../constants';
import { useAuth } from './AuthContext';
import type { Message } from '../types';

interface SocketContextValue {
  socket: Socket | null;
  connectionStatus: number;
  isConnected: boolean;
  joinRoom: (roomId: number) => void;
  leaveRoom: (roomId: number) => void;
  sendMessage: (roomId: number, content: string) => void;
  onNewMessage: (callback: (message: Message) => void) => () => void;
}

const SocketContext = createContext<SocketContextValue | undefined>(undefined);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const { token, isAuthenticated } = useAuth();
  const socketRef = useRef<Socket | null>(null);
  const [connectionStatus, setConnectionStatus] = useState(CONNECTION_STATUS.DISCONNECTED);
  const callbacksRef = useRef<Set<(message: Message) => void>>(new Set());

  useEffect(() => {
    if (!isAuthenticated || !token) {
      return;
    }

    setConnectionStatus(CONNECTION_STATUS.CONNECTING);

    const socket = io(WS_URL, {
      auth: { token },
      transports: ['websocket'],
    });

    socketRef.current = socket;

    socket.on(SOCKET_EVENTS.CONNECT, () => {
      setConnectionStatus(CONNECTION_STATUS.CONNECTED);
    });

    socket.on(SOCKET_EVENTS.DISCONNECT, () => {
      setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);
    });

    socket.on(SOCKET_EVENTS.NEW_MESSAGE, (message: Message) => {
      callbacksRef.current.forEach((callback) => callback(message));
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnectionStatus(CONNECTION_STATUS.DISCONNECTED);
    };
  }, [token, isAuthenticated]);

  const joinRoom = useCallback((roomId: number) => {
    socketRef.current?.emit(SOCKET_EVENTS.JOIN_ROOM, { roomId });
  }, []);

  const leaveRoom = useCallback((roomId: number) => {
    socketRef.current?.emit(SOCKET_EVENTS.LEAVE_ROOM, { roomId });
  }, []);

  const sendMessage = useCallback((roomId: number, content: string) => {
    socketRef.current?.emit(SOCKET_EVENTS.SEND_MESSAGE, { roomId, content });
  }, []);

  const onNewMessage = useCallback((callback: (message: Message) => void) => {
    callbacksRef.current.add(callback);
    return () => {
      callbacksRef.current.delete(callback);
    };
  }, []);

  const value: SocketContextValue = {
    socket: socketRef.current,
    connectionStatus,
    isConnected: connectionStatus === CONNECTION_STATUS.CONNECTED,
    joinRoom,
    leaveRoom,
    sendMessage,
    onNewMessage,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within SocketProvider');
  }
  return context;
}
