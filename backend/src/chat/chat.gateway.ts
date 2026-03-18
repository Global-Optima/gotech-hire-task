import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { ChatService } from './chat.service';
import { AuthService } from '../auth/auth.service';

function getRoomKey(roomId: number | string): string {
  return `room_${roomId}`;
}

interface JoinRoomPayload {
  roomId: number;
}

interface SendMessagePayload {
  roomId: number;
  content: string;
  senderName: string;
}

interface LeaveRoomPayload {
  roomId: number;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
  ) {}

  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token as string | undefined;
    if (token) {
      const payload = this.authService.verifyToken(token);
      if (payload) {
        client.data.userId = payload.userId;
        client.data.username = payload.username;
      }
    }
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@MessageBody() data: JoinRoomPayload, @ConnectedSocket() client: Socket) {
    client.join(getRoomKey(data.roomId));
    this.logger.log(`Client ${client.id} joined room ${data.roomId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(@MessageBody() data: SendMessagePayload, @ConnectedSocket() client: Socket) {
    const userId = client.data.userId as number | undefined;
    const username = (client.data.username as string) || data.senderName;

    if (!userId) {
      client.emit('error', { message: 'Authentication required' });
      return;
    }

    const message = await this.chatService.saveMessage(
      data.roomId,
      userId,
      data.content,
      username,
    );

    this.server.to(getRoomKey(data.roomId)).emit('newMessage', {
      ...message,
      username,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@MessageBody() data: LeaveRoomPayload, @ConnectedSocket() client: Socket) {
    client.leave(getRoomKey(data.roomId));
  }
}
