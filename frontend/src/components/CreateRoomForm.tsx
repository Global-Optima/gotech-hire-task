import React, { useState } from 'react';

interface CreateRoomFormProps {
  onCreate: (name: string, description?: string) => Promise<void>;
}

export default function CreateRoomForm({ onCreate }: CreateRoomFormProps): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim()) return;
    
    setLoading(true);
    try {
      await onCreate(name, description || undefined);
      setName('');
      setDescription('');
      setIsOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ marginBottom: '10px' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '10px' 
      }}>
        <h3 style={{ margin: 0 }}>Rooms</h3>
        <button 
          onClick={() => setIsOpen(!isOpen)} 
          style={{ 
            fontSize: '20px', 
            cursor: 'pointer', 
            border: 'none', 
            background: 'none' 
          }}
        >
          {isOpen ? '−' : '+'}
        </button>
      </div>

      {isOpen && (
        <div style={{ 
          marginBottom: '10px', 
          display: 'flex', 
          flexDirection: 'column', 
          gap: '5px' 
        }}>
          <input
            placeholder="Room name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ padding: '5px' }}
            disabled={loading}
          />
          <input
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            style={{ padding: '5px' }}
            disabled={loading}
          />
          <button 
            onClick={handleSubmit} 
            style={{ padding: '5px', cursor: loading ? 'not-allowed' : 'pointer' }}
            disabled={loading}
          >
            {loading ? 'Creating...' : 'Create'}
          </button>
        </div>
      )}
    </div>
  );
}
