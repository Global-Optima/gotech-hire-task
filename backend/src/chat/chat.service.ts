import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../entities/room.entity';
import { Message } from '../entities/message.entity';
import { User } from '../entities/user.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { PaginationDto, PaginatedResponse } from './dto/pagination.dto';
import { SendMessageDto } from './dto/send-message.dto';

export interface MessageWithUser extends Message {
  username?: string;
}

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async getRooms(): Promise<Room[]> {
    return this.roomRepository.find();
  }

  async createRoom(createRoomDto: CreateRoomDto): Promise<Room> {
    const { name, description } = createRoomDto;
    const existing = await this.roomRepository.findOne({ where: { name } });
    if (existing) {
      return existing;
    }
    const room = this.roomRepository.create({ name, description });
    return this.roomRepository.save(room);
  }

  async getMessages(roomId: number, paginationDto: PaginationDto): Promise<PaginatedResponse<MessageWithUser>> {
    const { page = 1, limit = 50 } = paginationDto;
    const skip = (page - 1) * limit;

    // Используем join вместо N+1 запросов
    const [messages, total] = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.user', 'user')
      .where('message.roomId = :roomId', { roomId })
      .orderBy('message.createdAt', 'ASC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const data = messages.map((message) => ({
      ...message,
      username: message.user?.username || message.senderName || 'unknown',
    }));

    return {
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async saveMessage(
    roomId: number, 
    userId: number, 
    sendMessageDto: SendMessageDto, 
    senderName: string,
  ): Promise<Message> {
    const message = this.messageRepository.create({
      roomId,
      userId,
      content: sendMessageDto.content,
      senderName,
    });
    return this.messageRepository.save(message);
  }

  async getUserById(id: number): Promise<User | null> {
    return this.userRepository.findOne({ where: { id } });
  }

  async deleteMessage(messageId: number, userId: number): Promise<boolean> {
    const msg = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!msg) {
      return false;
    }
    if (msg.userId !== userId) {
      return false;
    }
    await this.messageRepository.delete(messageId);
    return true;
  }
}
