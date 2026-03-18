import React, { useState } from 'react';

interface Props {
  onCreateRoom: (name: string, description: string) => void;
}

export default function CreateRoomForm({ onCreateRoom }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleCreate = () => {
    if (!name.trim()) return;
    onCreateRoom(name, description);
    setName('');
    setDescription('');
  };

  return (
    <div style={{ marginBottom: '10px', display: 'flex', flexDirection: 'column', gap: '5px' }}>
      <input
        placeholder="Room name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        style={{ padding: '5px' }}
      />
      <input
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        style={{ padding: '5px' }}
      />
      <button onClick={handleCreate} style={{ padding: '5px', cursor: 'pointer' }}>Create</button>
    </div>
  );
}
