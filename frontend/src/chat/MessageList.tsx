import React from 'react';
import MessageItem from './MessageItem';

interface Message {
  id: number;
  user_id: number;
  content: string;
  createdAt: string;
}

// MessageList отвечает только за список сообщений и состояние загрузки.
interface Props {
  messages: Message[];
  loading: boolean;
  currentUserId: number;
  onDeleteMessage: (messageId: number) => void;
}

export default function MessageList({ messages, loading, currentUserId, onDeleteMessage }: Props) {
  // Пока история грузится, не рендерим список.
  if (loading) {
    return <p>Loading messages...</p>;
  }

  return (
    <>
      {/* Каждое сообщение получает флаг isOwn для визуального различия и права на удаление. */}
      {messages.map((message) => (
        <MessageItem
          key={message.id}
          message={message}
          isOwn={message.user_id === currentUserId}
          onDelete={onDeleteMessage}
        />
      ))}
    </>
  );
}
