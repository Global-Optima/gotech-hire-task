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
import { AuthenticatedUser } from '../common/types/authenticated-user.interface';
import { MessageService } from './message.service';
import { RoomService } from './room.service';
import { RoomSubscriptionDto } from './dto/room-subscription.dto';
import { SendMessageDto } from './dto/send-message.dto';

interface AuthenticatedSocket extends Socket {
  data: Socket['data'] & {
    user?: AuthenticatedUser;
  };
}

@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(
    private readonly authService: AuthService,
    private readonly roomService: RoomService,
    private readonly messageService: MessageService,
  ) {}

  handleConnection(client: AuthenticatedSocket) {
    const token = this.extractToken(client);
    const user = token ? this.authService.verifyToken(token) : null;

    if (!user) {
      client.disconnect(true);
      return;
    }

    client.data.user = user;
  }

  handleDisconnect(_: AuthenticatedSocket) {}

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('joinRoom')
  async handleJoinRoom(
    @MessageBody() data: RoomSubscriptionDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.getAuthenticatedUser(client);
    const room = await this.roomService.getRoomById(data.roomId);
    client.join(this.roomService.getRoomChannel(room.id));
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: SendMessageDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    const user = this.getAuthenticatedUser(client);
    const message = await this.messageService.saveMessage(data.roomId, data.content, user);

    this.server
      .to(this.roomService.getRoomChannel(data.roomId))
      .emit('newMessage', message);

    return message;
  }

  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(
    @MessageBody() data: RoomSubscriptionDto,
    @ConnectedSocket() client: AuthenticatedSocket,
  ) {
    this.getAuthenticatedUser(client);
    client.leave(this.roomService.getRoomChannel(data.roomId));
  }

  private getAuthenticatedUser(client: AuthenticatedSocket): AuthenticatedUser {
    const user = client.data.user;

    if (!user) {
      throw new WsException('Authentication required');
    }

    return user;
  }

  private extractToken(client: AuthenticatedSocket): string | null {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken;
    }

    const authorizationHeader = client.handshake.headers.authorization;
    if (!authorizationHeader) {
      return null;
    }

    const [scheme, token] = authorizationHeader.split(' ');
    if (scheme !== 'Bearer' || !token) {
      return null;
    }

    return token;
  }
}
