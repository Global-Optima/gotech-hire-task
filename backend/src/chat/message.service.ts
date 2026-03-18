import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../common/types/authenticated-user.interface';
import { Message } from '../entities/message.entity';
import { User } from '../entities/user.entity';
import { GetMessagesQueryDto } from './dto/get-messages-query.dto';
import { MessageResponse } from './types/message-response.interface';
import { PaginatedMessagesResponse } from './types/paginated-messages-response.interface';
import { RoomService } from './room.service';

@Injectable()
export class MessageService {
  constructor(
    @InjectRepository(Message)
    private readonly messageRepository: Repository<Message>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly roomService: RoomService,
  ) {}

  async getMessages(roomId: number, query: GetMessagesQueryDto): Promise<PaginatedMessagesResponse> {
    await this.roomService.getRoomById(roomId);

    const messagesQuery = this.messageRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.user', 'user')
      .where('message.roomId = :roomId', { roomId })
      .orderBy('message.id', 'DESC')
      .take(query.limit + 1);

    if (query.beforeId) {
      messagesQuery.andWhere('message.id < :beforeId', { beforeId: query.beforeId });
    }

    const results = await messagesQuery.getMany();
    const hasMore = results.length > query.limit;
    const page = (hasMore ? results.slice(0, query.limit) : results).reverse();

    return {
      items: page.map((message) => this.toMessageResponse(message)),
      hasMore,
      nextCursor: hasMore && page.length > 0 ? page[0].id : null,
    };
  }

  async saveMessage(roomId: number, content: string, user: AuthenticatedUser): Promise<MessageResponse> {
    const [room, author] = await Promise.all([
      this.roomService.getRoomById(roomId),
      this.userRepository.findOne({
        where: { id: user.userId },
        select: ['id', 'username'],
      }),
    ]);

    if (!author) {
      throw new NotFoundException('User not found');
    }

    const message = this.messageRepository.create({
      roomId: room.id,
      room,
      userId: author.id,
      user: author,
      content: content.trim(),
    });
    const savedMessage = await this.messageRepository.save(message);

    return this.toMessageResponse({
      ...savedMessage,
      user: author,
    });
  }

  private toMessageResponse(message: Message): MessageResponse {
    return {
      id: message.id,
      roomId: message.roomId,
      userId: message.userId,
      username: message.user?.username ?? 'unknown',
      content: message.content,
      createdAt: message.createdAt,
    };
  }
}
