import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import RoomList from './RoomList';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import CreateRoomForm from './CreateRoomForm';
import Header from './Header';

interface Room {
  id: number;
  name: string;
  description?: string;
}

interface Message {
  id: number;
  roomId: number;
  content: string;
  username: string;
  senderName: string;
  createdAt: string;
  userId: number;
}

export default function ChatPage() {
  const { token, userId, username, apiUrl, logout } = useAuth();
  const { socket, isConnected } = useSocket();

  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const selectedRoomRef = useRef<Room | null>(null);

  useEffect(() => {
    selectedRoomRef.current = selectedRoom;
  }, [selectedRoom]);

  useEffect(() => {
    fetchRooms();
  }, []);

  useEffect(() => {
    const onNewMessage = (message: Message) => {
      if (selectedRoomRef.current && message.roomId === selectedRoomRef.current.id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on('newMessage', onNewMessage);

    return () => {
      socket.off('newMessage', onNewMessage);
    };
  }, [socket]);

  const fetchRooms = async () => {
    const res = await fetch(`${apiUrl}/chat/rooms`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const data: Room[] = await res.json();
    setRooms(data);
  };

  const fetchMessages = async (roomId: number, isLoadMore = false) => {
      setLoadingMessages(true);
      
      const cursor = isLoadMore && messages.length > 0 ? messages[0].id : null;
      const url = `${apiUrl}/chat/rooms/${roomId}/messages?limit=50${cursor ? `&beforeId=${cursor}` : ''}`;

      const res = await fetch(url, {
          headers: { Authorization: `Bearer ${token}` },
      });
      const data: Message[] = await res.json();
      
      if (isLoadMore) {
          setMessages((prev) => [...data, ...prev]);
      } else {
          setMessages(data); 
      }
      setLoadingMessages(false);
  };

  const handleRoomSelect = (room: Room) => {
    if (selectedRoom) {
      socket.emit('leaveRoom', { roomId: selectedRoom.id });
    }
    setSelectedRoom(room);
    socket.emit('joinRoom', { roomId: room.id });
    fetchMessages(room.id);
  };

  const handleSendMessage = useCallback((content: string) => {
    if (!selectedRoomRef.current) return;
    socket.emit('sendMessage', {
      roomId: selectedRoomRef.current.id,
      content,
      senderName: username,
    });
  }, [socket, username]);

  const handleCreateRoom = async (name: string, description: string) => {
    await fetch(`${apiUrl}/chat/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name, description }),
    });
    setShowCreateRoom(false);
    fetchRooms();
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ width: '250px', borderRight: '1px solid #ddd', display: 'flex', flexDirection: 'column', padding: '10px', backgroundColor: '#f5f5f5' }}>
        <Header username={username} isConnected={isConnected} onLogout={logout} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>Rooms</h3>
          <button onClick={() => setShowCreateRoom(!showCreateRoom)} style={{ fontSize: '20px', cursor: 'pointer', border: 'none', background: 'none' }}>+</button>
        </div>

        {showCreateRoom && <CreateRoomForm onCreateRoom={handleCreateRoom} />}

        <RoomList rooms={rooms} selectedRoom={selectedRoom} onSelectRoom={handleRoomSelect} />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedRoom ? (
          <>
            <div style={{ padding: '10px', borderBottom: '1px solid #ddd', backgroundColor: '#f9f9f9' }}>
              <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
              {selectedRoom.description && <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>{selectedRoom.description}</p>}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
              <MessageList messages={messages} currentUserId={userId!} loading={loadingMessages} />
            </div>

            <MessageInput onSendMessage={handleSendMessage} />
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
            <p style={{ color: '#666' }}>Select a room to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
