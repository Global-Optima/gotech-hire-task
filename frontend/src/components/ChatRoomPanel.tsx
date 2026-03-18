import React from 'react';
import MessageItem from './MessageItem';
import MessageComposer from './MessageComposer';
import { ChatMessage, Room } from '../types/chat';

interface Props {
  selectedRoom: Room | null;
  messages: ChatMessage[];
  loadingMessages: boolean;
  hasMoreMessages: boolean;
  currentUserId: number;
  newMessage: string;
  onMessageChange: (value: string) => void;
  onSendMessage: () => void;
  onLoadOlderMessages: () => void;
}

export default function ChatRoomPanel({
  selectedRoom,
  messages,
  loadingMessages,
  hasMoreMessages,
  currentUserId,
  newMessage,
  onMessageChange,
  onSendMessage,
  onLoadOlderMessages,
}: Props) {
  if (!selectedRoom) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1 }}>
        <p style={{ color: '#666' }}>Select a room to start chatting</p>
      </div>
    );
  }

  return (
    <>
      <div style={{ padding: '10px', borderBottom: '1px solid #ddd', backgroundColor: '#f9f9f9' }}>
        <h3 style={{ margin: 0 }}>#{selectedRoom.name}</h3>
        {selectedRoom.description && (
          <p style={{ margin: '5px 0 0', color: '#666', fontSize: '14px' }}>
            {selectedRoom.description}
          </p>
        )}
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '10px' }}>
        {hasMoreMessages && (
          <button
            onClick={onLoadOlderMessages}
            disabled={loadingMessages}
            style={{ marginBottom: '12px', cursor: 'pointer' }}
          >
            {loadingMessages ? 'Loading...' : 'Load older messages'}
          </button>
        )}

        {!hasMoreMessages && loadingMessages && <p>Loading messages...</p>}

        {messages.map((message) => (
          <MessageItem
            key={message.id}
            message={message}
            isOwn={message.userId === currentUserId}
          />
        ))}
      </div>

      <MessageComposer
        value={newMessage}
        onChange={onMessageChange}
        onSend={onSendMessage}
      />
    </>
  );
}
