import { useState, useEffect, useCallback } from 'react';
import { api } from '../utils/api';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import type { Room, Message } from '../types';

interface UseChatReturn {
  rooms: Room[];
  selectedRoom: Room | null;
  messages: Message[];
  loadingRooms: boolean;
  loadingMessages: boolean;
  selectRoom: (room: Room) => void;
  sendMessage: (content: string) => void;
  createRoom: (name: string, description?: string) => Promise<void>;
  refreshRooms: () => Promise<void>;
}

export function useChat(): UseChatReturn {
  const { userId } = useAuth();
  const { joinRoom, leaveRoom, sendMessage: sendSocketMessage, onNewMessage } = useSocket();
  
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Загрузка комнат при монтировании
  useEffect(() => {
    const loadRooms = async () => {
      try {
        const roomsData = await api.rooms.getAll();
        setRooms(roomsData);
      } catch (error) {
        // Error handling is done in api layer
      } finally {
        setLoadingRooms(false);
      }
    };
    loadRooms();
  }, []);

  // Обработка новых сообщений через WebSocket
  useEffect(() => {
    const unsubscribe = onNewMessage((message: Message) => {
      // Добавляем сообщение только если оно для текущей комнаты
      if (selectedRoom && message.roomId === selectedRoom.id) {
        setMessages((prev) => [...prev, message]);
      }
    });
    return unsubscribe;
  }, [onNewMessage, selectedRoom]);

  const selectRoom = useCallback(async (room: Room) => {
    // Покидаем предыдущую комнату
    if (selectedRoom) {
      leaveRoom(selectedRoom.id);
    }

    setSelectedRoom(room);
    joinRoom(room.id);
    setLoadingMessages(true);

    try {
      const response = await api.messages.getByRoom(room.id, 1, 50);
      setMessages(response.data);
    } catch (error) {
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  }, [selectedRoom, joinRoom, leaveRoom]);

  const sendMessage = useCallback((content: string) => {
    if (!selectedRoom || !content.trim()) return;
    sendSocketMessage(selectedRoom.id, content);
  }, [selectedRoom, sendSocketMessage]);

  const createRoom = useCallback(async (name: string, description?: string) => {
    const newRoom = await api.rooms.create(name, description);
    setRooms((prev) => [...prev, newRoom]);
  }, []);

  const refreshRooms = useCallback(async () => {
    const roomsData = await api.rooms.getAll();
    setRooms(roomsData);
  }, []);

  return {
    rooms,
    selectedRoom,
    messages,
    loadingRooms,
    loadingMessages,
    selectRoom,
    sendMessage,
    createRoom,
    refreshRooms,
  };
}
