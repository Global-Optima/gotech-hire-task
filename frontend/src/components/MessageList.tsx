import React from 'react';
import MessageItem from './MessageItem';
import { Message } from '../types/chat';

interface Props {
  hasMore: boolean;
  isLoading: boolean;
  messages: Message[];
  onLoadOlder: () => void;
  userId: number;
}

export default function MessageList({ hasMore, isLoading, messages, onLoadOlder, userId }: Props) {
  if (isLoading && messages.length === 0) {
    return <p>Loading messages...</p>;
  }

  return (
    <>
      {hasMore && (
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
          <button onClick={onLoadOlder} style={{ padding: '6px 12px', cursor: 'pointer' }}>
            Load older messages
          </button>
        </div>
      )}
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} isOwn={message.userId === userId} />
      ))}
      {isLoading && messages.length > 0 && <p>Loading more...</p>}
    </>
  );
}
