export interface MessageResponse {
  id: number;
  roomId: number;
  userId: number;
  username: string;
  content: string;
  createdAt: Date;
}
