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
import { AuthService } from '../auth/auth.service';
import { AUTH_HEADER_PREFIX, ROOM_PREFIX } from '../constants';
import { JoinRoomEventDto, LeaveRoomEventDto, SendMessageEventDto, DeleteMessageEventDto } from './dto/socket-events.dto';

// Данные аутентифицированного пользователя, привязанные к сокету после верификации JWT.
interface AuthenticatedSocketData {
  userId?: number;
  username?: string;
}

// Gateway обслуживает realtime-часть чата: join/leave, отправку и удаление сообщений, presence.
@WebSocketGateway({ cors: { origin: '*' } })
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // Трекинг комнат, в которых состоит конкретный socket, нужен для корректного cleanup на disconnect.
  private socketRooms = new Map<string, Set<number>>();

  constructor(
    private chatService: ChatService,
    private authService: AuthService,
  ) {}

  // Проверяем токен на websocket-подключении и кладем user данные в socket.data.
  handleConnection(client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const authToken =
      (typeof client.handshake.auth?.token === 'string' && client.handshake.auth.token) ||
      (typeof client.handshake.headers?.authorization === 'string'
        ? client.handshake.headers.authorization.replace(AUTH_HEADER_PREFIX, '')
        : '');

    // Подключение разрешаем только с валидным JWT.
    const payload = authToken ? this.authService.verifyToken(authToken) : null;
    if (!payload) {
      client.disconnect(true);
      return;
    }

    clientData.userId = payload.userId;
    clientData.username = payload.username;
  }

  // При разрыве соединения очищаем presence и membership по всем комнатам сокета.
  handleDisconnect(client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const userId = clientData.userId;
    const trackedRooms = this.socketRooms.get(client.id);

    if (!userId || !trackedRooms) {
      this.socketRooms.delete(client.id);
      return;
    }

    // При разрыве соединения удаляем пользователя из всех комнат, где он был, и шлём обновление состава.
    trackedRooms.forEach((roomId) => {
      const activeUsers = this.chatService.trackUserLeaveRoom(roomId, userId);
      this.server.to(ROOM_PREFIX + roomId).emit('activeUsersUpdated', {
        roomId,
        users: activeUsers,
      });
    });

    this.socketRooms.delete(client.id);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(@MessageBody() data: JoinRoomEventDto, @ConnectedSocket() client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const userId = clientData.userId;
    const username = clientData.username;
    if (!userId || !username) {
      return;
    }

    // joinRoom обновляет и Socket.IO room membership, и внутренний presence-tracker.
    const roomKey = ROOM_PREFIX + data.roomId;
    client.join(roomKey);

    const trackedRooms = this.socketRooms.get(client.id) || new Set<number>();
    trackedRooms.add(data.roomId);
    this.socketRooms.set(client.id, trackedRooms);

    const activeUsers = this.chatService.trackUserJoinRoom(data.roomId, userId, username);
    this.server.to(roomKey).emit('activeUsersUpdated', {
      roomId: data.roomId,
      users: activeUsers,
    });
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(@MessageBody() data: SendMessageEventDto, @ConnectedSocket() client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const { roomId, content } = data;

    const userId = clientData.userId;
    const senderName = clientData.username;
    if (!userId || !senderName) {
      return;
    }

    // Сообщение сохраняется в БД, затем рассылается всем участникам комнаты.
    const message = await this.chatService.saveMessage(roomId, userId, content, senderName);

    const roomKey = ROOM_PREFIX + roomId;
    this.server.to(roomKey).emit('newMessage', {
      ...message,
      username: senderName,
    });
  }

  @SubscribeMessage('leaveRoom')
  handleLeaveRoom(@MessageBody() data: LeaveRoomEventDto, @ConnectedSocket() client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const userId = clientData.userId;

    const roomKey = ROOM_PREFIX + data.roomId;
    client.leave(roomKey);

    const trackedRooms = this.socketRooms.get(client.id);
    if (trackedRooms) {
      trackedRooms.delete(data.roomId);
      if (trackedRooms.size === 0) {
        this.socketRooms.delete(client.id);
      }
    }

    if (!userId) {
      return;
    }

    const activeUsers = this.chatService.trackUserLeaveRoom(data.roomId, userId);
    this.server.to(roomKey).emit('activeUsersUpdated', {
      roomId: data.roomId,
      users: activeUsers,
    });
  }

  @SubscribeMessage('deleteMessage')
  async handleDeleteMessage(@MessageBody() data: DeleteMessageEventDto, @ConnectedSocket() client: Socket) {
    const clientData = client.data as AuthenticatedSocketData;
    const userId = clientData.userId;
    if (!userId) {
      return;
    }

    // Ошибки удаления отдаем только инициатору, успешное удаление — всем в комнате.
    const result = await this.chatService.deleteMessage(data.messageId, userId);
    if (result !== 'deleted') {
      client.emit('deleteMessageError', {
        messageId: data.messageId,
        reason: result,
      });
      return;
    }

    this.server.to(ROOM_PREFIX + data.roomId).emit('messageDeleted', {
      roomId: data.roomId,
      messageId: data.messageId,
    });
  }
}
