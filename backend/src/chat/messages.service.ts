import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from '../entities/message.entity';
import { DEFAULT_MESSAGE_PAGE_SIZE, MAX_MESSAGE_PAGE_SIZE } from '../common/constants';

export interface MessageListItem {
  id: number;
  roomId: number;
  userId: number;
  content: string;
  senderName: string;
  createdAt: Date;
}

export interface PaginatedMessages {
  items: MessageListItem[];
  page: number;
  limit: number;
  hasMore: boolean;
}

@Injectable()
export class MessagesService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
  ) {}

  async getMessages(
    roomId: number,
    page = 1,
    limit = DEFAULT_MESSAGE_PAGE_SIZE,
    beforeId?: number,
  ): Promise<PaginatedMessages> {
    const safeLimit = Math.min(Math.max(limit, 1), MAX_MESSAGE_PAGE_SIZE);
    const safePage = Math.max(page, 1);
    const hasCursor = typeof beforeId === 'number';
    let messages: Message[] = [];
    let hasMore = false;

    if (hasCursor) {
      const cursorMessages = await this.messageRepository
        .createQueryBuilder('message')
        .leftJoinAndSelect('message.user', 'user')
        .where('message.roomId = :roomId', { roomId })
        .andWhere('message.id < :beforeId', { beforeId })
        .orderBy('message.id', 'DESC')
        .take(safeLimit + 1)
        .getMany();

      hasMore = cursorMessages.length > safeLimit;
      messages = cursorMessages.slice(0, safeLimit);
    } else {
      const [pagedMessages, total] = await this.messageRepository.findAndCount({
        where: { roomId },
        relations: { user: true },
        order: { createdAt: 'DESC', id: 'DESC' },
        skip: (safePage - 1) * safeLimit,
        take: safeLimit,
      });

      messages = pagedMessages;
      hasMore = safePage * safeLimit < total;
    }

    const items = messages
      .reverse()
      .map((message) => ({
        id: message.id,
        roomId: message.roomId,
        userId: message.userId,
        content: message.content,
        senderName: message.senderName || message.user?.username || 'unknown',
        createdAt: message.createdAt,
      }));

    return {
      items,
      page: safePage,
      limit: safeLimit,
      hasMore,
    };
  }

  async saveMessage(roomId: number, userId: number, content: string, senderName: string): Promise<MessageListItem> {
    const message = this.messageRepository.create({
      roomId,
      userId,
      content,
      senderName,
    });
    const savedMessage = await this.messageRepository.save(message);

    return {
      id: savedMessage.id,
      roomId: savedMessage.roomId,
      userId: savedMessage.userId,
      content: savedMessage.content,
      senderName: savedMessage.senderName,
      createdAt: savedMessage.createdAt,
    };
  }
}
