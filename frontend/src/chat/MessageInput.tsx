import React from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
}

// Поле ввода сообщения и кнопка отправки.
export default function MessageInput({ value, onChange, onSend }: Props) {
  // Enter дублирует клик по кнопке Send.
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onSend();
    }
  };

  return (
    // Нижняя панель чата всегда закреплена под историей сообщений.
    <div style={{ display: 'flex', padding: '10px', borderTop: '1px solid #ddd', gap: '10px' }}>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        style={{ flex: 1, padding: '8px', fontSize: '16px' }}
      />
      <button
        onClick={onSend}
        style={{ padding: '8px 16px', fontSize: '16px', cursor: 'pointer' }}
      >
        Send
      </button>
    </div>
  );
}
