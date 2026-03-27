export interface Room {
  id: number;
  name: string;
  description?: string;
}

export interface Message {
  id: number;
  roomId: number;
  userId: number;
  content: string;
  senderName: string;
  createdAt: string;
}

export interface PaginatedMessages {
  items: Message[];
  page: number;
  limit: number;
  hasMore: boolean;
}
