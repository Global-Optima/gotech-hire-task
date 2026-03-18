export interface Room {
  id: number;
  name: string;
  description?: string;
}

export interface ChatMessage {
  id: number;
  roomId: number;
  userId: number;
  username: string;
  content: string;
  createdAt: string;
}

export interface PaginatedMessagesResponse {
  items: ChatMessage[];
  hasMore: boolean;
  nextCursor: number | null;
}

export interface AuthSession {
  token: string;
  userId: number;
  username: string;
}
