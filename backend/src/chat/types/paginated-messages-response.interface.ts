import { MessageResponse } from './message-response.interface';

export interface PaginatedMessagesResponse {
  items: MessageResponse[];
  hasMore: boolean;
  nextCursor: number | null;
}
