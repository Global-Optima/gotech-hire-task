import React, { useState } from 'react';

interface Props {
  onSendMessage: (content: string) => void;
  disabled?: boolean;
}

export default function MessageInput({ onSendMessage, disabled = false }: Props) {
  const [message, setMessage] = useState('');

  const handleSubmit = () => {
    if (message.trim() && !disabled) {
      onSendMessage(message);
      setMessage('');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSubmit();
    }
  };

  return (
    <div style={{ display: 'flex', padding: '10px', borderTop: '1px solid #ddd', gap: '10px' }}>
      <input
        value={message}
        onChange={e => setMessage(e.target.value)}
        onKeyPress={handleKeyPress}
        placeholder="Type a message..."
        disabled={disabled}
        style={{ 
          flex: 1, 
          padding: '8px', 
          fontSize: '16px',
          opacity: disabled ? 0.5 : 1
        }}
      />
      <button
        onClick={handleSubmit}
        disabled={disabled}
        style={{ 
          padding: '8px 16px', 
          fontSize: '16px', 
          cursor: disabled ? 'not-allowed' : 'pointer',
          opacity: disabled ? 0.5 : 1
        }}
      >
        Send
      </button>
    </div>
  );
}
