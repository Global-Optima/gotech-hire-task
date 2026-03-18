import React from 'react';
import MessageItem from './MessageItem';

interface Message {
  id: number;
  content: string;
  username: string;
  createdAt: string;
  user_id: number;
}

interface Props {
  messages: Message[];
  currentUserId: number;
  loading: boolean;
}

export default function MessageList({ messages, currentUserId, loading }: Props) {
  if (loading) {
    return <p>Loading messages...</p>;
  }

  return (
    <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
      {messages.map((msg) => (
        <MessageItem
          key={msg.id}
          message={msg}
          isOwn={msg.user_id === currentUserId}
        />
      ))}
    </div>
  );
}
