import React from 'react';

interface Message {
  id: number;
  content: string;
  createdAt: string;
  user_id: number;
}

// MessageItem рендерит одно сообщение и кнопку удаления для его автора.
interface Props {
  message: Message;
  isOwn: boolean;
  onDelete: (messageId: number) => void;
}

export default function MessageItem({ message, isOwn, onDelete }: Props) {
  // Форматируем timestamp в короткое локальное время для компактного UI.
  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    // Сообщения пользователя выравниваются вправо, чужие — влево.
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isOwn ? 'flex-end' : 'flex-start',
        marginBottom: '10px',
      }}
    >
      <div style={{ fontSize: '12px', color: '#666', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
        {formatTime(message.createdAt)}
        {isOwn && (
          // Кнопку удаления показываем только владельцу сообщения.
          <button
            onClick={() => onDelete(message.id)}
            style={{
              fontSize: '11px',
              border: 'none',
              background: 'transparent',
              color: '#cc0000',
              cursor: 'pointer',
              padding: 0,
            }}
          >
            Delete
          </button>
        )}
      </div>
      <div
        style={{
          // Цвет bubble зависит от того, свое это сообщение или чужое.
          maxWidth: '70%',
          padding: '8px 12px',
          borderRadius: '12px',
          backgroundColor: isOwn ? '#0084ff' : '#e4e6ea',
          color: isOwn ? 'white' : 'black',
        }}
      >
        {message.content}
      </div>
    </div>
  );
}
