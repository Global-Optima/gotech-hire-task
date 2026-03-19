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

interface JoinRoomPayload { roomId: number; }
interface LeaveRoomPayload { roomId: number; }
interface SendMessagePayload { roomId: number; content: string; }

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
  ) {}

  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token as string | undefined;
    if (!token) return client.disconnect(true);

    const payload = this.authService.verifyToken(token);
    if (!payload) return client.disconnect(true);

    client.data.userId = payload.userId;
    client.data.username = payload.username;
    this.logger.log(`Client verified: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@MessageBody() data: JoinRoomPayload, @ConnectedSocket() client: Socket) {
    if (!client.data.userId) return client.disconnect(true);
    client.join(getRoomKey(data.roomId));
  }

@SubscribeMessage('sendMessage')
async handleMessage(@MessageBody() data: SendMessagePayload, @ConnectedSocket() client: Socket) {
  const userId = client.data.userId;
  if (!userId) return client.emit('error', { message: 'Unauthorized' });

  const message = await this.chatService.saveMessage(
    data.roomId,
    userId,
    data.content,
    client.data.username 
  );

    this.server.to(getRoomKey(data.roomId)).emit('newMessage', {
      ...message,
      username: client.data.username,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@MessageBody() data: LeaveRoomPayload, @ConnectedSocket() client: Socket) {
    client.leave(getRoomKey(data.roomId));
  }
}