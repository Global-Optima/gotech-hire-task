import React from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
}

export default function MessageComposer({ value, onChange, onSend, disabled = false }: Props) {
  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      onSend();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        padding: '10px',
        borderTop: '1px solid #ddd',
        gap: '10px',
      }}
    >
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Type a message..."
        disabled={disabled}
        style={{ flex: 1, padding: '8px', fontSize: '16px' }}
      />
      <button
        onClick={onSend}
        disabled={disabled}
        style={{ padding: '8px 16px', fontSize: '16px', cursor: 'pointer' }}
      >
        Send
      </button>
    </div>
  );
}
