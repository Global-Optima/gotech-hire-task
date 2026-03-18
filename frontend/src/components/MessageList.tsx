import React from 'react';
import MessageItem from './MessageItem';

interface Message {
  id: number;
  content: string;
  username: string;
  senderName: string;
  createdAt: string;
  userId: number;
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
    <>
      {messages.map((msg) => (
        <MessageItem key={msg.id} message={msg} isOwn={msg.userId === currentUserId} />
      ))}
    </>
  );
}
