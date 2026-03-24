import React from 'react';
import type { Room } from '../types';

interface RoomListProps {
  rooms: Room[];
  selectedRoom: Room | null;
  onSelectRoom: (room: Room) => void;
}

export default function RoomList({ rooms, selectedRoom, onSelectRoom }: RoomListProps): JSX.Element {
  if (rooms.length === 0) {
    return <p style={{ color: '#999', fontSize: '14px' }}>No rooms yet. Create one!</p>;
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto' }}>
      {rooms.map((room) => (
        <RoomItem
          key={room.id}
          room={room}
          isSelected={selectedRoom?.id === room.id}
          onClick={() => onSelectRoom(room)}
        />
      ))}
    </div>
  );
}

interface RoomItemProps {
  room: Room;
  isSelected: boolean;
  onClick: () => void;
}

function RoomItem({ room, isSelected, onClick }: RoomItemProps): JSX.Element {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '8px',
        cursor: 'pointer',
        backgroundColor: isSelected ? '#ddd' : 'transparent',
        borderRadius: '4px',
        marginBottom: '2px',
      }}
    >
      <div style={{ fontWeight: 'bold' }}>#{room.name}</div>
      {room.description && (
        <div style={{ 
          fontSize: '12px', 
          color: '#666', 
          overflow: 'hidden', 
          textOverflow: 'ellipsis', 
          whiteSpace: 'nowrap' 
        }}>
          {room.description}
        </div>
      )}
    </div>
  );
}
