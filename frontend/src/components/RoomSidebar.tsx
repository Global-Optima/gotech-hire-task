import React, { useState } from 'react';
import Header from './Header';
import RoomList from './RoomList';
import { Room } from '../types/chat';

interface Props {
  rooms: Room[];
  selectedRoom: Room | null;
  username: string;
  isConnected: boolean;
  onLogout: () => void;
  onSelectRoom: (room: Room) => void;
  onCreateRoom: (name: string, description: string) => Promise<void>;
}

export default function RoomSidebar({
  rooms,
  selectedRoom,
  username,
  isConnected,
  onLogout,
  onSelectRoom,
  onCreateRoom,
}: Props) {
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDescription, setNewRoomDescription] = useState('');

  const handleCreateRoom = async () => {
    if (!newRoomName.trim()) {
      return;
    }

    await onCreateRoom(newRoomName, newRoomDescription);
    setNewRoomName('');
    setNewRoomDescription('');
    setShowCreateRoom(false);
  };

  return (
    <div
      style={{
        width: '250px',
        borderRight: '1px solid #ddd',
        display: 'flex',
        flexDirection: 'column',
        padding: '10px',
        backgroundColor: '#f5f5f5',
      }}
    >
      <Header username={username} isConnected={isConnected} onLogout={onLogout} />

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '10px',
        }}
      >
        <h3 style={{ margin: 0 }}>Rooms</h3>
        <button
          onClick={() => setShowCreateRoom((current) => !current)}
          style={{
            fontSize: '20px',
            cursor: 'pointer',
            border: 'none',
            background: 'none',
          }}
        >
          +
        </button>
      </div>

      {showCreateRoom && (
        <div
          style={{
            marginBottom: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '5px',
          }}
        >
          <input
            placeholder="Room name"
            value={newRoomName}
            onChange={(event) => setNewRoomName(event.target.value)}
            style={{ padding: '5px' }}
          />
          <input
            placeholder="Description (optional)"
            value={newRoomDescription}
            onChange={(event) => setNewRoomDescription(event.target.value)}
            style={{ padding: '5px' }}
          />
          <button onClick={handleCreateRoom} style={{ padding: '5px', cursor: 'pointer' }}>
            Create
          </button>
        </div>
      )}

      <RoomList rooms={rooms} selectedRoom={selectedRoom} onSelectRoom={onSelectRoom} />
    </div>
  );
}
