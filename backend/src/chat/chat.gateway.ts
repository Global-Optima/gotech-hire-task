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
import { UsePipes, ValidationPipe, UnauthorizedException } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JoinRoomDto, LeaveRoomDto } from './dto/join-room.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { ROOM_KEY_PREFIX } from '../common/constants';
import * as jwt from 'jsonwebtoken';
import { JWT_CONFIG } from '../common/constants';
import { TokenPayload } from '../auth/dto/auth-response.dto';

interface AuthenticatedSocket extends Socket {
  user?: TokenPayload;
}

@WebSocketGateway({ cors: { origin: process.env.FRONTEND_URL || 'http://localhost:5173' } })
@UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly chatService: ChatService) {}

  handleConnection(client: AuthenticatedSocket) {
    // Аутентификация при подключении
    const token = this.extractTokenFromSocket(client);
    if (!token) {
      client.disconnect();
      return;
    }

    try {
      const decoded = jwt.verify(token, JWT_CONFIG.SECRET) as TokenPayload;
      client.user = decoded;
    } catch (error) {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    // Cleanup при отключении
  }

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: JoinRoomDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.user) {
      return { error: 'Unauthorized' };
    }

    const roomKey = `${ROOM_KEY_PREFIX}${data.roomId}`;
    await client.join(roomKey);
    
    return { success: true, roomId: data.roomId };
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: SendMessageDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.user) {
      return { error: 'Unauthorized' };
    }

    const { roomId, content } = data;
    const userId = client.user.userId;
    const senderName = client.user.username;

    // Проверяем, существует ли комната
    const rooms = await this.chatService.getRooms();
    const roomExists = rooms.some((room) => room.id === roomId);
    if (!roomExists) {
      return { error: 'Room not found' };
    }

    const message = await this.chatService.saveMessage(
      roomId,
      userId,
      { roomId, content },
      senderName,
    );

    const roomKey = `${ROOM_KEY_PREFIX}${roomId}`;
    this.server.to(roomKey).emit('newMessage', {
      ...message,
      username: senderName,
    });

    return { success: true };
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() data: LeaveRoomDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    if (!client.user) {
      return { error: 'Unauthorized' };
    }

    const roomKey = `${ROOM_KEY_PREFIX}${data.roomId}`;
    client.leave(roomKey);
    
    return { success: true, roomId: data.roomId };
  }

  private extractTokenFromSocket(client: Socket): string | null {
    const auth = client.handshake.auth.token || client.handshake.headers.authorization;
    if (!auth) {
      return null;
    }
    if (typeof auth === 'string' && auth.startsWith('Bearer ')) {
      return auth.substring(7);
    }
    return auth;
  }
}
