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
import { AuthService } from './auth.service';

const ROOM_PREFIX = 'room_';

interface JoinRoomData {
  roomId: number;
}

interface SendMessageData {
  roomId: number;
  content: string;
  token: string;
}

interface LeaveRoomData {
  roomId: number;
}

interface AuthenticatedSocket extends Socket {
  userId?: number;
  username?: string;
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private messageService: MessageService,
    private authService: AuthService,
  ) {}

  handleConnection(client: AuthenticatedSocket): void {
    // Authentication will be handled per-message
  }

  handleDisconnect(client: AuthenticatedSocket): void {
    // cleanup handled automatically
  }

  private async authenticateSocket(client: AuthenticatedSocket, token: string): Promise<boolean> {
    try {
      const payload = this.authService.verifyToken(token);
      if (payload) {
        client.userId = payload.userId;
        client.username = payload.username;
        return true;
      }
    } catch {
      // Invalid token
    }
    return false;
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: JoinRoomData, 
    @ConnectedSocket() client: AuthenticatedSocket
  ): Promise<void> {
    const roomKey = `${ROOM_PREFIX}${data.roomId}`;
    client.join(roomKey);
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: SendMessageData, 
    @ConnectedSocket() client: AuthenticatedSocket
  ): Promise<void> {
    // CRITICAL: Validate token and extract userId server-side
    const isAuthenticated = await this.authenticateSocket(client, data.token);
    if (!isAuthenticated || !client.userId) {
      client.emit('error', { message: 'Authentication required' });
      return;
    }

    const { roomId, content } = data;
    const userId = client.userId;
    const senderName = client.username || 'Unknown';

    const message = await this.messageService.saveMessage(roomId, userId, content, senderName);

    const roomKey = `${ROOM_PREFIX}${roomId}`;
    this.server.to(roomKey).emit('newMessage', {
      ...message,
      username: senderName,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() data: LeaveRoomData, 
    @ConnectedSocket() client: AuthenticatedSocket
  ): void {
    const roomKey = `${ROOM_PREFIX}${data.roomId}`;
    client.leave(roomKey);
  }
}
