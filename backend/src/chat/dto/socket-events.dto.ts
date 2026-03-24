// joinRoom payload приходит от клиента при входе в комнату.
export interface JoinRoomEventDto {
  roomId: number;
}

// leaveRoom payload используется при ручном выходе из комнаты.
export interface LeaveRoomEventDto {
  roomId: number;
}

// sendMessage payload содержит целевую комнату и текст сообщения.
export interface SendMessageEventDto {
  roomId: number;
  content: string;
}

// deleteMessage payload используется для realtime-удаления сообщения.
export interface DeleteMessageEventDto {
  roomId: number;
  messageId: number;
}
