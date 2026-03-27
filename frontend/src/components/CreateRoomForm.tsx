import React from 'react';

interface Props {
  description: string;
  name: string;
  onCreate: () => void;
  onDescriptionChange: (value: string) => void;
  onNameChange: (value: string) => void;
}

export default function CreateRoomForm({
  description,
  name,
  onCreate,
  onDescriptionChange,
  onNameChange,
}: Props) {
  return (
    <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <input
        placeholder="Room name"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        style={{ padding: '5px' }}
      />
      <input
        placeholder="Description (optional)"
        value={description}
        onChange={(event) => onDescriptionChange(event.target.value)}
        style={{ padding: '5px' }}
      />
      <button onClick={onCreate} style={{ padding: '5px', cursor: 'pointer' }}>
        Create
      </button>
    </div>
  );
}
