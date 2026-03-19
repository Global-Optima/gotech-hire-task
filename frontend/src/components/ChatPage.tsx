import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useSocket } from '../contexts/SocketContext';
import RoomList from './RoomList';
import MessageList from './MessageList';
import MessageInput from './MessageInput';
import CreateRoomForm from './CreateRoomForm';
import Header from './Header';

interface Room { id: number; name: string; description?: string; }
interface Message { id: number; roomId: number; content: string; username: string; senderName: string; createdAt: string; userId: number; }

export default function ChatPage() {
  const { token, userId, username, apiUrl, logout } = useAuth();
  const { socket, isConnected } = useSocket();
  
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [hasMore, setHasMore] = useState(true);

  const selectedRoomRef = useRef<Room | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => { selectedRoomRef.current = selectedRoom; }, [selectedRoom]);


  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    fetchRooms();
    const onNewMessage = (msg: Message) => {
      if (selectedRoomRef.current && msg.roomId === selectedRoomRef.current.id) {
        setMessages((prev) => {
          const newMessages = [...prev, msg];
          setTimeout(scrollToBottom, 50); 
          return newMessages;
        });
      }
    };
    socket.on('newMessage', onNewMessage);
    return () => { socket.off('newMessage', onNewMessage); };
  }, [socket]);

  const fetchRooms = async () => {
    const res = await fetch(`${apiUrl}/chat/rooms`, { headers: { Authorization: `Bearer ${token}` } });
    setRooms(await res.json());
  };

  const fetchMessages = useCallback(async (roomId: number, isLoadMore = false) => {
    if (!isLoadMore && abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    setLoadingMessages(true);
    try {

      const cursor = isLoadMore && messages.length > 0 ? messages[0].id : null;
      const limit = 50;
      const url = `${apiUrl}/chat/rooms/${roomId}/messages?limit=${limit}${cursor ? `&beforeId=${cursor}` : ''}`;

      const res = await fetch(url, { 
        headers: { Authorization: `Bearer ${token}` },
        signal: abortControllerRef.current.signal 
      });
      
      const data: Message[] = await res.json();


      if (isLoadMore) {
        setMessages((prev) => [...data, ...prev]);
        if (data.length < limit) setHasMore(false);
      } else {
        setMessages(data);
        setHasMore(data.length === limit);
        setTimeout(scrollToBottom, 50); 
      }

    } catch (error: any) {
      if (error.name !== 'AbortError') {
        console.error('Fetch error:', error);
      }
    } finally {
      setLoadingMessages(false);
    }
  }, [apiUrl, token, messages]);

  const handleRoomSelect = (room: Room) => {
    if (selectedRoom) socket.emit('leaveRoom', { roomId: selectedRoom.id });
    setSelectedRoom(room);
    socket.emit('joinRoom', { roomId: room.id });
    setMessages([]);
    fetchMessages(room.id);
  };

  const handleSendMessage = useCallback((roomId: number, content: string) => {
    socket.emit('sendMessage', { roomId, content });
  }, [socket]);

  const handleCreateRoom = async (name: string, description: string) => {
    await fetch(`${apiUrl}/chat/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name, description }),
    });
    setShowCreateRoom(false);
    fetchRooms();
  };

  return (
    <div style={{ display: 'flex', height: '100vh', fontFamily: 'Arial, sans-serif' }}>
      <div style={{ width: '250px', borderRight: '1px solid #ddd', display: 'flex', flexDirection: 'column', padding: '10px', backgroundColor: '#f5f5f5' }}>
        <Header username={username} isConnected={isConnected} onLogout={logout} />
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>Rooms</h3>
          <button onClick={() => setShowCreateRoom(!showCreateRoom)} style={{ cursor: 'pointer' }}>+</button>
        </div>
        {showCreateRoom && <CreateRoomForm onCreateRoom={handleCreateRoom} />}
        <RoomList rooms={rooms} selectedRoom={selectedRoom} onSelectRoom={handleRoomSelect} />
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {selectedRoom ? (
          <>
            <div style={{ padding: '10px', borderBottom: '1px solid #ddd', backgroundColor: '#f9f9f9' }}>
              <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
              {hasMore && (
                <button onClick={() => fetchMessages(selectedRoom.id, true)} style={{ width: '100%', marginBottom: '10px' }}>
                  {loadingMessages ? 'Loading...' : 'Load older messages'}
                </button>
              )}
              <MessageList messages={messages} currentUserId={userId!} loading={false} />
              

              <div ref={messagesEndRef} />
            </div>
            

            <MessageInput roomId={selectedRoom.id} onSendMessage={handleSendMessage} />
          </>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
            <p>Select a room to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}