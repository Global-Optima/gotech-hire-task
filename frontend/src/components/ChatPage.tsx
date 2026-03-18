import React, { useEffect, useState } from 'react';
import { Socket } from 'socket.io-client';
import { API_URL, MESSAGE_PAGE_LIMIT } from '../config';
import { AuthSession, ChatMessage, PaginatedMessagesResponse, Room } from '../types/chat';
import ChatRoomPanel from './ChatRoomPanel';
import RoomSidebar from './RoomSidebar';

interface Props {
  session: AuthSession;
  socket: Socket | null;
  onLogout: () => void;
}

export default function ChatPage({ session, socket, onLogout }: Props) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [nextCursor, setNextCursor] = useState<number | null>(null);

  useEffect(() => {
    void fetchRooms();
  }, []);

  useEffect(() => {
    if (!socket) {
      setIsConnected(false);
      return;
    }

    setIsConnected(socket.connected);

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    const handleNewMessage = (message: ChatMessage) => {
      setMessages((currentMessages) => {
        const exists = currentMessages.some((currentMessage) => currentMessage.id === message.id);
        return exists ? currentMessages : [...currentMessages, message];
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('newMessage', handleNewMessage);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('newMessage', handleNewMessage);
    };
  }, [socket]);

  const fetchRooms = async () => {
    const res = await fetch(`${API_URL}/chat/rooms`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    const data = await res.json();
    setRooms(data);
  };

  useEffect(() => {
    if (!selectedRoom || !socket) {
      return;
    }

    socket.emit('joinRoom', { roomId: selectedRoom.id });

    return () => {
      socket.emit('leaveRoom', { roomId: selectedRoom.id });
    };
  }, [socket, selectedRoom]);

  useEffect(() => {
    if (!selectedRoom) {
      setMessages([]);
      setNextCursor(null);
      setHasMoreMessages(false);
      return;
    }

    void fetchMessages(selectedRoom.id);
  }, [selectedRoom]);

  const fetchMessages = async (roomId: number, beforeId?: number) => {
    setLoadingMessages(true);
    const query = new URLSearchParams({ limit: String(MESSAGE_PAGE_LIMIT) });

    if (beforeId) {
      query.set('beforeId', String(beforeId));
    }

    const res = await fetch(`${API_URL}/chat/rooms/${roomId}/messages?${query.toString()}`, {
      headers: { Authorization: `Bearer ${session.token}` },
    });
    const data: PaginatedMessagesResponse = await res.json();
    setMessages((currentMessages) => (beforeId ? [...data.items, ...currentMessages] : data.items));
    setHasMoreMessages(data.hasMore);
    setNextCursor(data.nextCursor);
    setLoadingMessages(false);
  };

  const handleRoomSelect = (room: Room) => {
    setSelectedRoom(room);
  };

  const handleLoadOlderMessages = async () => {
    if (!selectedRoom || !nextCursor) {
      return;
    }

    await fetchMessages(selectedRoom.id, nextCursor);
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedRoom || !socket) {
      return;
    }

    socket.emit('sendMessage', {
      roomId: selectedRoom.id,
      content: newMessage,
    });
    setNewMessage('');
  };

  const handleCreateRoom = async (name: string, description: string) => {
    await fetch(`${API_URL}/chat/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.token}`,
      },
      body: JSON.stringify({ name, description }),
    });
    await fetchRooms();
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <RoomSidebar
        rooms={rooms}
        selectedRoom={selectedRoom}
        username={session.username}
        isConnected={isConnected}
        onLogout={onLogout}
        onSelectRoom={handleRoomSelect}
        onCreateRoom={handleCreateRoom}
      />

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <ChatRoomPanel
          selectedRoom={selectedRoom}
          messages={messages}
          loadingMessages={loadingMessages}
          hasMoreMessages={hasMoreMessages}
          currentUserId={session.userId}
          newMessage={newMessage}
          onMessageChange={setNewMessage}
          onSendMessage={handleSendMessage}
          onLoadOlderMessages={handleLoadOlderMessages}
        />
      </div>
    </div>
  );
}
