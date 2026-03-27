import React, { useEffect, useState } from 'react';
import RoomList from './RoomList';
import Header from './Header';
import CreateRoomForm from './CreateRoomForm';
import MessageComposer from './MessageComposer';
import MessageList from './MessageList';
import { useSession } from '../context/SessionContext';
import { Message, PaginatedMessages, Room } from '../types/chat';

interface Props {
  onLogout: () => void;
}

export default function ChatPage({ onLogout }: Props) {
  const { apiUrl, socket, token, userId } = useSession();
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
  const [hasMoreMessages, setHasMoreMessages] = useState(false);

  const fetchCurrentUser = async () => {
    const response = await fetch(`${apiUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return;
    }

    const currentUser = await response.json();
    setUsername(currentUser.username);
  };

  const fetchRooms = async () => {
    const response = await fetch(`${apiUrl}/chat/rooms`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return;
    }

    const data: Room[] = await response.json();
    setRooms(data);
  };

  const fetchMessages = async (roomId: number, beforeId?: number, appendOlder = false) => {
    setLoadingMessages(true);

    const searchParams = new URLSearchParams({ limit: '50' });

    if (beforeId) {
      searchParams.set('beforeId', String(beforeId));
    }

    const response = await fetch(`${apiUrl}/chat/rooms/${roomId}/messages?${searchParams.toString()}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      setLoadingMessages(false);
      return;
    }

    const data: PaginatedMessages = await response.json();

    setMessages((currentMessages) => (appendOlder ? [...data.items, ...currentMessages] : data.items));
    setHasMoreMessages(data.hasMore);
    setLoadingMessages(false);
  };

  const handleRoomSelect = (room: Room) => {
    setSelectedRoom(room);
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() || !selectedRoom) {
      return;
    }

    socket.emit('sendMessage', {
      roomId: selectedRoom.id,
      content: newMessage,
    });

    setNewMessage('');
  };

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      return;
    }

    const response = await fetch(`${apiUrl}/chat/rooms`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ name: newRoomName, description: newRoomDesc }),
    });

    if (!response.ok) {
      return;
    }

    setNewRoomName('');
    setNewRoomDesc('');
    setShowCreateRoom(false);
    fetchRooms();
  };

  const handleLoadOlderMessages = () => {
    const oldestLoadedMessage = messages[0];

    if (!selectedRoom || !oldestLoadedMessage || loadingMessages || !hasMoreMessages) {
      return;
    }

    fetchMessages(selectedRoom.id, oldestLoadedMessage.id, true);
  };

  useEffect(() => {
    fetchRooms();
    fetchCurrentUser();
  }, [apiUrl, token]);

  useEffect(() => {
    if (!selectedRoom) {
      setMessages([]);
      setHasMoreMessages(false);
      return;
    }

    fetchMessages(selectedRoom.id);
  }, [selectedRoom?.id]);

  useEffect(() => {
    if (!selectedRoom) {
      return;
    }

    socket.emit('joinRoom', { roomId: selectedRoom.id });

    return () => {
      socket.emit('leaveRoom', { roomId: selectedRoom.id });
    };
  }, [selectedRoom?.id, socket]);

  useEffect(() => {
    const handleConnect = () => {
      setIsConnected(true);
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleNewMessage = (message: Message) => {
      if (selectedRoom && message.roomId !== selectedRoom.id) {
        return;
      }

      setMessages((currentMessages) => {
        if (currentMessages.some((existingMessage) => existingMessage.id === message.id)) {
          return currentMessages;
        }

        return [...currentMessages, message];
      });
    };

    setIsConnected(socket.connected);
    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('newMessage', handleNewMessage);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('newMessage', handleNewMessage);
    };
  }, [selectedRoom?.id, socket]);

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
          <button
            onClick={() => setShowCreateRoom(!showCreateRoom)}
            style={{ fontSize: '20px', cursor: 'pointer', border: 'none', background: 'none' }}
          >
            +
          </button>
        </div>

        {showCreateRoom && (
          <CreateRoomForm
            description={newRoomDesc}
            name={newRoomName}
            onCreate={handleCreateRoom}
            onDescriptionChange={setNewRoomDesc}
            onNameChange={setNewRoomName}
          />
        )}

        <RoomList rooms={rooms} selectedRoom={selectedRoom} onSelectRoom={handleRoomSelect} />
      </div>

      <div style={mainStyle}>
        {selectedRoom ? (
          <>
            <div style={{ padding: '10px', borderBottom: '1px solid #ddd', backgroundColor: '#f9f9f9' }}>
              <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
              {selectedRoom.description && (
                <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>{selectedRoom.description}</p>
              )}
            </div>

            <div style={messagesStyle}>
              <MessageList
                hasMore={hasMoreMessages}
                isLoading={loadingMessages}
                messages={messages}
                onLoadOlder={handleLoadOlderMessages}
                userId={userId}
              />
            </div>

            <MessageComposer value={newMessage} onChange={setNewMessage} onSend={handleSendMessage} />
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
