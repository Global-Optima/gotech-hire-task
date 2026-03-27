import { UsePipes, ValidationPipe } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AuthService } from '../auth/auth.service';
import { AuthTokenPayload } from '../common/auth-token-payload.interface';
import { corsOriginDelegate } from '../common/cors';
import { getRoomChannel } from '../common/constants';
import { JoinRoomDto } from './dto/join-room.dto';
import { SendMessageDto } from './dto/send-message.dto';
import { MessagesService } from './messages.service';
import { RoomsService } from './rooms.service';

interface AuthenticatedSocket extends Socket {
  data: Socket['data'] & {
    user?: AuthTokenPayload;
  };
}

@UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
@WebSocketGateway({
  cors: {
    origin: corsOriginDelegate,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly authService: AuthService,
    private readonly roomsService: RoomsService,
    private readonly messagesService: MessagesService,
  ) {}

  handleConnection(client: AuthenticatedSocket): void {
    const token = this.extractToken(client);
    const user = token ? this.authService.verifyToken(token) : null;

    if (!user) {
      client.disconnect(true);
      return;
    }

    client.data.user = user;
  }

  handleDisconnect(_client: AuthenticatedSocket): void {}

  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: JoinRoomDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<void> {
    await this.roomsService.ensureRoomExists(data.roomId);
    client.join(getRoomChannel(data.roomId));
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: SendMessageDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getAuthenticatedUser(client);
    await this.roomsService.ensureRoomExists(data.roomId);

    const message = await this.messagesService.saveMessage(
      data.roomId,
      user.userId,
      data.content.trim(),
      user.username,
    );

    this.server.to(getRoomChannel(data.roomId)).emit('newMessage', message);

    return message;
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() data: JoinRoomDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ): void {
    client.leave(getRoomChannel(data.roomId));
  }

  private extractToken(client: AuthenticatedSocket): string | null {
    const authToken = client.handshake.auth?.token;

    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const headerValue = client.handshake.headers.authorization;

    if (typeof headerValue === 'string' && headerValue.startsWith('Bearer ')) {
      return headerValue.slice('Bearer '.length);
    }

    return null;
  }

  private getAuthenticatedUser(client: AuthenticatedSocket): AuthTokenPayload {
    const user = client.data.user;

    if (!user) {
      throw new WsException('Unauthorized socket connection');
    }

    return user;
  }
}
