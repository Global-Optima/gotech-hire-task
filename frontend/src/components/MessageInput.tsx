import React, { useState } from 'react';

interface Props {
  roomId: number; 
  onSendMessage: (roomId: number, content: string) => void;
}

export default function MessageInput({ roomId, onSendMessage }: Props) {
  const [text, setText] = useState('');

  const handleSend = () => {
    if (!text.trim()) return;
    onSendMessage(roomId, text);
    setText('');
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  return (
    <div style={{ display: 'flex', padding: '10px', borderTop: '1px solid #ddd', gap: '10px' }}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyPress}
        placeholder="Type a message..."
        style={{ flex: 1, padding: '8px', fontSize: '16px' }}
      />
      <button
        onClick={handleSend}
        style={{ padding: '8px 16px', fontSize: '16px', cursor: 'pointer' }}
      >
        Send
      </button>
    </div>
  );
}