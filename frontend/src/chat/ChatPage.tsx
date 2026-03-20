import React, { useState, useEffect, useRef } from 'react';
import { Socket } from 'socket.io-client';
import toast from 'react-hot-toast';
import RoomList from './RoomList';
import Header from '../layout/Header';
import CreateRoomForm from './CreateRoomForm';
import MessageInput from './MessageInput';
import MessageList from './MessageList';

interface Room {
  id: number;
  name: string;
  description?: string;
}

interface Message {
  id: number;
  room_id: number;
  user_id: number;
  content: string;
  createdAt: string;
}

interface ActiveUser {
  id: number;
  username: string;
}

interface Props {
  token: string;
  userId: number;
  socket: Socket;
  apiUrl: string;
  onLogout: () => void;
  onSessionExpired: () => void;
}

const MESSAGE_PAGE_LIMIT = 50;

export default function ChatPage({ token, userId, socket, apiUrl, onLogout, onSessionExpired }: Props) {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [username, setUsername] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  // Active users поддерживаются в realtime через socket-событие activeUsersUpdated.
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const hasHandledAuthFailureRef = useRef(false);

  const handleExpiredSession = () => {
    if (hasHandledAuthFailureRef.current) {
      return;
    }

    hasHandledAuthFailureRef.current = true;
    socket.disconnect();
    onSessionExpired();
  };

  const fetchWithAuth = async (input: string, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${token}`);

    const response = await fetch(input, {
      ...init,
      headers,
    });

    if (response.status === 401) {
      handleExpiredSession();
      return null;
    }

    return response;
  };

  useEffect(() => {
    // При монтировании подгружаем список комнат и текущего пользователя.
    fetchRooms();
    fetchCurrentUser();

    const handleConnect = () => {
      setIsConnected(true);
    };

    const handleDisconnect = (reason: string) => {
      setIsConnected(false);

      if (reason === 'io server disconnect') {
        handleExpiredSession();
      }
    };

    const handleConnectError = () => {
      handleExpiredSession();
    };

    const handleNewMessage = (message: Message) => {
      // Добавляем сообщение локально только если оно относится к открытой комнате.
      if (selectedRoom && message.room_id === selectedRoom.id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const handleActiveUsersUpdated = (payload: { roomId: number; users: ActiveUser[] }) => {
      if (selectedRoom && payload.roomId === selectedRoom.id) {
        setActiveUsers(payload.users);
      }
    };

    const handleMessageDeleted = (payload: { roomId: number; messageId: number }) => {
      // Синхронизируем удаление сообщения в текущей комнате без полного refetch.
      if (selectedRoom && payload.roomId === selectedRoom.id) {
        setMessages((prev) => prev.filter((message) => message.id !== payload.messageId));
      }
    };

    const handleDeleteMessageError = (payload: { reason: string }) => {
      if (payload.reason === 'forbidden') {
        toast.error('Вы можете удалять только свои сообщения');
      } else {
        toast.error('Ошибка при удалении сообщения');
      }
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('connect_error', handleConnectError);
    socket.on('newMessage', handleNewMessage);
    socket.on('activeUsersUpdated', handleActiveUsersUpdated);
    socket.on('messageDeleted', handleMessageDeleted);
    socket.on('deleteMessageError', handleDeleteMessageError);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('connect_error', handleConnectError);
      socket.off('newMessage', handleNewMessage);
      socket.off('activeUsersUpdated', handleActiveUsersUpdated);
      socket.off('messageDeleted', handleMessageDeleted);
      socket.off('deleteMessageError', handleDeleteMessageError);
    };
  }, [socket, selectedRoom]);

  const fetchCurrentUser = async () => {
    // fetches all users just to find current user's username - very inefficient
    const res = await fetchWithAuth(`${apiUrl}/users`);
    if (!res) {
      return;
    }

    if (!res.ok) {
      toast.error('Ошибка при загрузке пользователя');
      return;
    }

    const users = await res.json();
    if (!Array.isArray(users)) {
      return;
    }

    const currentUser = users.find((user: { id: number; username: string }) => user.id === userId);
    if (currentUser) {
      setUsername(currentUser.username);
    }
  };

  const fetchRooms = async () => {
    const res = await fetchWithAuth(`${apiUrl}/chat/rooms`);
    if (!res) {
      toast.error('Ошибка при загрузке комнат');
      return;
    }

    if (!res.ok) {
      toast.error('Ошибка при загрузке комнат');
      return;
    }

    const data = await res.json();
    setRooms(data);
  };

  const fetchMessages = async (roomId: number) => {
    setLoadingMessages(true);
    const res = await fetchWithAuth(`${apiUrl}/chat/rooms/${roomId}/messages?limit=${MESSAGE_PAGE_LIMIT}&offset=0`);
    if (!res) {
      toast.error('Ошибка при загрузке сообщений');
      setLoadingMessages(false);
      return;
    }

    if (!res.ok) {
      toast.error('Ошибка при загрузке сообщений');
      setLoadingMessages(false);
      return;
    }

    const data = await res.json();
    setMessages(data);
    setLoadingMessages(false);
  };

  const fetchActiveUsers = async (roomId: number) => {
    // Fallback-загрузка для первичного захода в комнату до прихода realtime-обновлений.
    const res = await fetchWithAuth(`${apiUrl}/chat/rooms/${roomId}/active-users`);
    if (!res) {
      setActiveUsers([]);
      return;
    }

    if (!res.ok) {
      toast.error('Ошибка при загрузке активных пользователей');
      setActiveUsers([]);
      return;
    }

    const data = await res.json();
    setActiveUsers(Array.isArray(data) ? data : []);
  };

  const handleRoomSelect = (room: Room) => {
    // Явно покидаем прошлую комнату перед входом в новую для корректного presence-трекинга.
    if (selectedRoom) {
      socket.emit('leaveRoom', { roomId: selectedRoom.id });
    }
    setSelectedRoom(room);
    socket.emit('joinRoom', { roomId: room.id });
    fetchMessages(room.id);
    fetchActiveUsers(room.id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim()) {
      toast.error('Сообщение не может быть пустым');
      return;
    }

    if (!selectedRoom) {
      toast.error('Выберите комнату');
      return;
    }

    socket.emit('sendMessage', {
      roomId: selectedRoom.id,
      content: newMessage,
    });

    toast.success('Сообщение отправлено');
    setNewMessage('');
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      toast.error('Назовите комнату');
      return;
    }

    const res = await fetchWithAuth(`${apiUrl}/chat/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: newRoomName, description: newRoomDesc }),
    });

    if (!res) {
      return;
    }

    if (!res.ok) {
      toast.error('Ошибка при создании комнаты');
      return;
    }

    toast.success('Комната создана!');
    setNewRoomName('');
    setNewRoomDesc('');
    setShowCreateRoom(false);
    fetchRooms();
  };

  const handleDeleteMessage = (messageId: number) => {
    if (!selectedRoom) {
      toast.error('Выберите комнату');
      return;
    }

    // Удаление делаем через WS, чтобы все участники комнаты получили событие messageDeleted.
    socket.emit('deleteMessage', {
      roomId: selectedRoom.id,
      messageId,
    });

    toast.success('Сообщение удалено');
  };

  const containerStyle: React.CSSProperties = {
    display: 'flex',
    height: '100vh',
    fontFamily: 'Arial, sans-serif',
  };

  const sidebarStyle: React.CSSProperties = {
    width: '250px',
    borderRight: '1px solid #ddd',
    display: 'flex',
    flexDirection: 'column',
    padding: '10px',
    backgroundColor: '#f5f5f5',
  };

  const mainStyle: React.CSSProperties = {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  };

  const messagesStyle: React.CSSProperties = {
    flex: 1,
    overflowY: 'auto',
    padding: '10px',
  };

  return (
    <div style={containerStyle}>
      <div style={sidebarStyle}>
        <Header username={username} isConnected={isConnected} onLogout={onLogout} />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0 }}>Rooms</h3>
          <button onClick={() => setShowCreateRoom(!showCreateRoom)} style={{ fontSize: '20px', cursor: 'pointer', border: 'none', background: 'none' }}>+</button>
        </div>

        {showCreateRoom && (
          <CreateRoomForm
            roomName={newRoomName}
            roomDescription={newRoomDesc}
            onRoomNameChange={setNewRoomName}
            onRoomDescriptionChange={setNewRoomDesc}
            onCreate={handleCreateRoom}
          />
        )}

        <RoomList
          rooms={rooms}
          selectedRoom={selectedRoom}
          onSelectRoom={handleRoomSelect}
        />
      </div>

      <div style={mainStyle}>
        {selectedRoom ? (
          <>
            <div style={{ padding: '10px', borderBottom: '1px solid #ddd', backgroundColor: '#f9f9f9' }}>
              <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
              {selectedRoom.description && <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>{selectedRoom.description}</p>}
              <p style={{ margin: '6px 0 0', color: '#666', fontSize: '12px' }}>
                Active users: {activeUsers.length}
              </p>
            </div>

            <div style={messagesStyle}>
              <MessageList
                messages={messages}
                loading={loadingMessages}
                currentUserId={userId}
                onDeleteMessage={handleDeleteMessage}
              />
            </div>

            <MessageInput
              value={newMessage}
              onChange={setNewMessage}
              onSend={handleSendMessage}
            />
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
