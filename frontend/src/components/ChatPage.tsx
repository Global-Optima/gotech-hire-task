import React, { useState, useCallback } from 'react';
import Header from './Header';
import RoomList from './RoomList';
import MessageItem from './MessageItem';
import CreateRoomForm from './CreateRoomForm';
import { useChat } from '../hooks/useChat';
import { useAuth } from '../contexts/AuthContext';
import type { Room } from '../types';

export default function ChatPage(): JSX.Element {
  const { userId } = useAuth();
  const {
    rooms,
    selectedRoom,
    messages,
    loadingMessages,
    selectRoom,
    sendMessage,
    createRoom,
    refreshRooms,
  } = useChat();

  const [newMessage, setNewMessage] = useState('');

  const handleSendMessage = useCallback(() => {
    if (!newMessage.trim()) return;
    sendMessage(newMessage);
    setNewMessage('');
  }, [newMessage, sendMessage]);

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  }, [handleSendMessage]);

  const handleSelectRoom = useCallback((room: Room) => {
    selectRoom(room);
  }, [selectRoom]);

  return (
    <div style={containerStyle}>
      <Sidebar
        rooms={rooms}
        selectedRoom={selectedRoom}
        onSelectRoom={handleSelectRoom}
        onCreateRoom={createRoom}
      />

      <MainContent
        selectedRoom={selectedRoom}
        messages={messages}
        loadingMessages={loadingMessages}
        currentUserId={userId}
        newMessage={newMessage}
        onMessageChange={setNewMessage}
        onSendMessage={handleSendMessage}
        onKeyPress={handleKeyPress}
      />
    </div>
  );
}

// Sub-components

interface SidebarProps {
  rooms: Room[];
  selectedRoom: Room | null;
  onSelectRoom: (room: Room) => void;
  onCreateRoom: (name: string, description?: string) => Promise<void>;
}

function Sidebar({ rooms, selectedRoom, onSelectRoom, onCreateRoom }: SidebarProps): JSX.Element {
  return (
    <div style={sidebarStyle}>
      <Header />
      <CreateRoomForm onCreate={onCreateRoom} />
      <RoomList
        rooms={rooms}
        selectedRoom={selectedRoom}
        onSelectRoom={onSelectRoom}
      />
    </div>
  );
}

interface MainContentProps {
  selectedRoom: Room | null;
  messages: import('../types').Message[];
  loadingMessages: boolean;
  currentUserId: number | null;
  newMessage: string;
  onMessageChange: (value: string) => void;
  onSendMessage: () => void;
  onKeyPress: (e: React.KeyboardEvent) => void;
}

function MainContent({
  selectedRoom,
  messages,
  loadingMessages,
  currentUserId,
  newMessage,
  onMessageChange,
  onSendMessage,
  onKeyPress,
}: MainContentProps): JSX.Element {
  if (!selectedRoom) {
    return (
      <div style={mainStyle}>
        <div style={emptyStateStyle}>
          <p style={{ color: '#666' }}>Select a room to start chatting</p>
        </div>
      </div>
    );
  }

  return (
    <div style={mainStyle}>
      <div style={roomHeaderStyle}>
        <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
        {selectedRoom.description && (
          <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>
            {selectedRoom.description}
          </p>
        )}
      </div>

      <div style={messagesStyle}>
        {loadingMessages ? (
          <p>Loading messages...</p>
        ) : (
          messages.map((msg) => (
            <MessageItem
              key={msg.id}
              message={msg}
              isOwn={msg.userId === currentUserId}
            />
          ))
        )}
      </div>

      <div style={inputAreaStyle}>
        <input
          value={newMessage}
          onChange={(e) => onMessageChange(e.target.value)}
          onKeyPress={onKeyPress}
          placeholder="Type a message..."
          style={{ flex: 1, padding: '8px', fontSize: '16px' }}
        />
        <button
          onClick={onSendMessage}
          style={{ padding: '8px 16px', fontSize: '16px', cursor: 'pointer' }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

// Styles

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

const roomHeaderStyle: React.CSSProperties = {
  padding: '10px',
  borderBottom: '1px solid #ddd',
  backgroundColor: '#f9f9f9',
};

const messagesStyle: React.CSSProperties = {
  flex: 1,
  overflowY: 'auto',
  padding: '10px',
};

const inputAreaStyle: React.CSSProperties = {
  display: 'flex',
  padding: '10px',
  borderTop: '1px solid #ddd',
  gap: '10px',
};

const emptyStateStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'center',
  alignItems: 'center',
  flex: 1,
};
