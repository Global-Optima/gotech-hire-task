import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from './entities/room.entity';
import { Message } from './entities/message.entity';
import { User } from './entities/user.entity';

export interface PaginationOptions {
  page?: number;
  limit?: number;
}

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Room)
    private roomRepository: Repository<Room>,
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  async getRooms(): Promise<any[]> {
    return this.roomRepository.find();
  }

  async createRoom(name: string, description?: string): Promise<any> {
    const existing = await this.roomRepository.findOne({ where: { name } });
    if (existing) {
      return existing;
    }
    const room = this.roomRepository.create({ name, description });
    return this.roomRepository.save(room);
  }

  // Fixed: Single query with JOIN instead of N+1
  async getMessages(roomId: number, options: PaginationOptions = {}): Promise<any[]> {
    const { page = 1, limit = 50 } = options;
    const skip = (page - 1) * limit;

    const messages = await this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.user', 'user')
      .where('message.room_id = :roomId', { roomId })
      .orderBy('message.created_at', 'ASC')
      .skip(skip)
      .take(limit)
      .getMany();

    return messages.map(msg => ({
      ...msg,
      username: msg.user?.username || 'unknown',
    }));
  }

  async saveMessage(room_id: number, user_id: number, content: string, sender_name: string): Promise<any> {
    const message = this.messageRepository.create({
      room_id,
      user_id,
      content,
      sender_name,
    });
    return this.messageRepository.save(message);
  }

  async getUserById(id: number): Promise<any> {
    return this.userRepository.findOne({ where: { id } });
  }

  async deleteMessage(messageId: number, userId: number): Promise<boolean> {
    const msg = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!msg) return false;
    if (msg.user_id !== userId) return false;
    await this.messageRepository.delete(messageId);
    return true;
  }
}
