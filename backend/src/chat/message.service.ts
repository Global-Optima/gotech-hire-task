import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from '../entities/message.entity';

export interface MessageWithUser extends Message {
  username?: string;
  user_id?: number;
}

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private messageRepository: Repository<Message>,
  ) {}

  async getMessages(roomId: number, page: number = 1, limit: number = 50): Promise<MessageWithUser[]> {
    const skip = (page - 1) * limit;
    
    const messages = await this.messageRepository.find({
      where: { room: { id: roomId } },
      relations: ['user'],
      order: { createdAt: 'ASC' },
      skip,
      take: limit,
    });

    return messages.map(msg => ({
      ...msg,
      username: msg.user ? msg.user.username : 'unknown',
      user_id: msg.user?.id,
    }));
  }

  async saveMessage(room_id: number, user_id: number, content: string, senderName: string): Promise<Message> {
    const message = this.messageRepository.create({
      room_id,
      user_id,
      content,
      senderName,
    });
    return this.messageRepository.save(message);
  }

  async deleteMessage(messageId: number, userId: number): Promise<boolean> {
    const msg = await this.messageRepository.findOne({ where: { id: messageId } });
    if (!msg) return false;
    if (msg.user_id !== userId) return false;
    await this.messageRepository.delete(messageId);
    return true;
  }
}
