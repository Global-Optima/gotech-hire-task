import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { MessageService } from './chat/message.service';

const ROOM_PREFIX = 'room_';

interface JoinRoomData {
  roomId: number;
}

interface SendMessageData {
  roomId: number;
  userId: number;
  content: string;
  senderName: string;
}

interface LeaveRoomData {
  roomId: number;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private messageService: MessageService) {}

  handleConnection(client: Socket): void {
    // no authentication check on connection
  }

  handleDisconnect(client: Socket): void {
    // cleanup handled automatically
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@MessageBody() data: JoinRoomData, @ConnectedSocket() client: Socket): void {
    const roomKey = `${ROOM_PREFIX}${data.roomId}`;
    client.join(roomKey);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(@MessageBody() data: SendMessageData, @ConnectedSocket() client: Socket): Promise<void> {
    const { roomId, userId, content, senderName } = data;

    const message = await this.messageService.saveMessage(roomId, userId, content, senderName);

    const roomKey = `${ROOM_PREFIX}${roomId}`;
    this.server.to(roomKey).emit('newMessage', {
      ...message,
      username: senderName,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@MessageBody() data: LeaveRoomData, @ConnectedSocket() client: Socket): void {
    const roomKey = `${ROOM_PREFIX}${data.roomId}`;
    client.leave(roomKey);
  }
}
