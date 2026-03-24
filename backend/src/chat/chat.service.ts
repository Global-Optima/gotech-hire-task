import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../entities/room.entity';
import { Message } from '../entities/message.entity';
import { DEFAULT_MESSAGE_LIMIT, MAX_MESSAGE_LIMIT, DEFAULT_MESSAGE_OFFSET } from '../constants';

// DTO-подобный тип ответа для истории сообщений с отображаемым username.
type MessageWithUsername = Message & { username: string };

// ActiveUser хранит минимальный набор данных для presence в комнате.
type ActiveUser = { id: number; username: string };
// Статус удаления нужен, чтобы контроллер/gateway могли по-разному обработать результат.
type DeleteMessageResult = 'deleted' | 'not_found' | 'forbidden';

@Injectable()
export class ChatService {
  // In-memory индекс активных пользователей по комнатам: roomId -> (userId -> username).
  private activeUsersByRoom = new Map<number, Map<number, string>>();

  constructor(
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  // Возвращает все комнаты чата.
  async getRooms(): Promise<Room[]> {
    return this.roomRepository.find();
  }

  // Если комната с таким именем уже существует, повторно ее не создаем.
  async createRoom(name: string, description?: string): Promise<Room> {
    const existing = await this.roomRepository.findOne({ where: { name } });
    if (existing) {
      return existing;
    }
    const room = this.roomRepository.create({ name, description });
    return this.roomRepository.save(room);
  }

  async getMessages(
    roomId: number,
    limit = DEFAULT_MESSAGE_LIMIT,
    offset = DEFAULT_MESSAGE_OFFSET,
  ): Promise<MessageWithUsername[]> {
    // Нормализуем пагинацию на уровне сервиса, чтобы защититься от некорректных query-параметров.
    const safeLimit = Number.isFinite(limit) ? Math.min(Math.max(limit, 1), MAX_MESSAGE_LIMIT) : DEFAULT_MESSAGE_LIMIT;
    const safeOffset = Number.isFinite(offset) ? Math.max(offset, 0) : DEFAULT_MESSAGE_OFFSET;

    // История всегда возвращается в порядке возрастания времени создания.
    const messages = await this.messageRepository.find({
      where: { room_id: roomId },
      order: { createdAt: 'ASC' },
      take: safeLimit,
      skip: safeOffset,
    });

    if (messages.length === 0) {
      return [];
    }

    // Для фронтенда подготавливаем display-friendly username.
    return messages.map((msg) => ({
      ...msg,
      username: msg.senderName || `user_${msg.user_id}`,
    }));
  }

  async saveMessage(room_id: number, user_id: number, content: string, senderName: string): Promise<Message> {
    // senderName дублируем в сообщении как snapshot имени на момент отправки.
    const message = this.messageRepository.create({
      room_id,
      user_id,
      content,
      senderName,
    });
    return this.messageRepository.save(message);
  }

  // Добавляет пользователя в presence-комнату и возвращает обновленный список.
  trackUserJoinRoom(roomId: number, userId: number, username: string): ActiveUser[] {
    // Повторный join того же userId обновляет username и не создает дубликат.
    const roomUsers = this.activeUsersByRoom.get(roomId) || new Map<number, string>();
    roomUsers.set(userId, username);
    this.activeUsersByRoom.set(roomId, roomUsers);
    return this.getActiveUsers(roomId);
  }

  // Удаляет пользователя из presence-комнаты и возвращает новый состав.
  trackUserLeaveRoom(roomId: number, userId: number): ActiveUser[] {
    const roomUsers = this.activeUsersByRoom.get(roomId);
    if (!roomUsers) {
      return [];
    }

    roomUsers.delete(userId);
    // Если комната опустела — удаляем ключ, чтобы не копить пустые коллекции.
    if (roomUsers.size === 0) {
      this.activeUsersByRoom.delete(roomId);
      return [];
    }

    return this.getActiveUsers(roomId);
  }

  // Отдает текущее in-memory состояние пользователей в комнате.
  getActiveUsers(roomId: number): ActiveUser[] {
    const roomUsers = this.activeUsersByRoom.get(roomId);
    if (!roomUsers) {
      return [];
    }

    return Array.from(roomUsers.entries()).map(([id, username]) => ({ id, username }));
  }

  async deleteMessage(messageId: number, userId: number): Promise<DeleteMessageResult> {
    // Удалять сообщение может только его автор.
    const msg = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!msg) {
      return 'not_found';
    }

    if (msg.user_id !== userId) {
      return 'forbidden';
    }

    await this.messageRepository.delete(messageId);
    return 'deleted';
  }
}
