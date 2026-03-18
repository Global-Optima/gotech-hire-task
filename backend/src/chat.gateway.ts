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
import { ChatService } from './chat.service';
import { AuthService } from './auth.service';

const ROOM_PREFIX = 'room_';

interface MessageData {
  roomId: number;
  userId: number;
  content: string;
  senderName: string;
  token?: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
  ) {}

  handleConnection(client: Socket) {
    // Authentication check performed per-message, not on connection
  }

  handleDisconnect(client: Socket) {
    // Client disconnected
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@MessageBody() data: { roomId: number }, @ConnectedSocket() client: Socket) {
    const roomKey = ROOM_PREFIX + data.roomId;
    client.join(roomKey);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(@MessageBody() data: MessageData, @ConnectedSocket() client: Socket) {
    // Server-side token verification
    if (!data.token) {
      return;
    }
    const decoded = this.authService.verifyToken(data.token);
    if (!decoded || decoded.userId !== data.userId) {
      return;
    }

    const message = await this.chatService.saveMessage(data.roomId, data.userId, data.content, data.senderName);

    const roomKey = ROOM_PREFIX + data.roomId;
    this.server.to(roomKey).emit('newMessage', {
      ...message,
      username: data.senderName,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@MessageBody() data: { roomId: number }, @ConnectedSocket() client: Socket) {
    const roomKey = ROOM_PREFIX + data.roomId;
    client.leave(roomKey);
  }
}
