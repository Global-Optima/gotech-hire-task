import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { Message } from './entities/message.entity';

const DEFAULT_PAGE_LIMIT = 50;

export interface MessageWithUsername {
  id: number;
  roomId: number;
  userId: number;
  content: string;
  senderName: string;
  createdAt: Date;
  username: string;
}

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async getRooms(): Promise<Room[]> {
    return this.roomRepository.find();
  }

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
    limit: number = DEFAULT_PAGE_LIMIT,
    offset: number = 0,
  ): Promise<MessageWithUsername[]> {
    const messages = await this.messageRepository.find({
      where: { roomId },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      take: limit,
      skip: offset,
    });

    return messages.map((msg) => ({
      id: msg.id,
      roomId: msg.roomId,
      userId: msg.userId,
      content: msg.content,
      senderName: msg.senderName,
      createdAt: msg.createdAt,
      username: msg.user ? msg.user.username : 'unknown',
    }));
  }

  async saveMessage(
    roomId: number,
    userId: number,
    content: string,
    senderName: string,
  ): Promise<Message> {
    const message = this.messageRepository.create({
      roomId,
      userId,
      content,
      senderName,
    });
    return this.messageRepository.save(message);
  }

  async deleteMessage(messageId: number, userId: number): Promise<void> {
    const msg = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!msg) {
      throw new NotFoundException('Message not found');
    }
    if (msg.userId !== userId) {
      throw new ForbiddenException('Not authorized to delete this message');
    }
    await this.messageRepository.delete(messageId);
  }
}
