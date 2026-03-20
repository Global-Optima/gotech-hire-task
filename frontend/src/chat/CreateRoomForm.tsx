import React from 'react';

interface Props {
  roomName: string;
  roomDescription: string;
  onRoomNameChange: (value: string) => void;
  onRoomDescriptionChange: (value: string) => void;
  onCreate: () => void;
}

// Форма создания комнаты вынесена отдельно, чтобы разгрузить ChatPage.
export default function CreateRoomForm({
  roomName,
  roomDescription,
  onRoomNameChange,
  onRoomDescriptionChange,
  onCreate,
}: Props) {
  return (
    // Поля имени и описания управляются состоянием родительского ChatPage.
    <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <input
        placeholder="Room name"
        value={roomName}
        onChange={e => onRoomNameChange(e.target.value)}
        style={{ padding: '5px' }}
      />
      <input
        placeholder="Description (optional)"
        value={roomDescription}
        onChange={e => onRoomDescriptionChange(e.target.value)}
        style={{ padding: '5px' }}
      />
      <button onClick={onCreate} style={{ padding: '5px', cursor: 'pointer' }}>Create</button>
    </div>
  );
}
