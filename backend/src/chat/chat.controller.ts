import { Controller, Get, Post, Body, Param, Query, Delete, ForbiddenException, NotFoundException, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { DEFAULT_MESSAGE_LIMIT, DEFAULT_MESSAGE_OFFSET } from '../constants';
import { AuthGuard } from '../auth/auth.guard';
import { AuthTokenPayload } from '../types/auth.types';

// ChatController обслуживает REST-часть чата: комнаты, история, active users, удаление.
@Controller('chat')
export class ChatController {
  constructor(private chatService: ChatService) {}

  // Комнаты можно получить отдельным GET-запросом.
  @UseGuards(AuthGuard)
  @Get('rooms')
  async getRooms() {
    return this.chatService.getRooms();
  }

  // Создание новой комнаты требует валидный JWT.
  @UseGuards(AuthGuard)
  @Post('rooms')
  async createRoom(@Body() body: CreateRoomDto) {
    return this.chatService.createRoom(body.name, body.description);
  }

  // История сообщений поддерживает limit/offset для пагинации.
  @UseGuards(AuthGuard)
  @Get('rooms/:roomId/messages')
  async getMessages(
    @Param('roomId') roomId: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    // Пагинация приходит строками из query, приводим к number перед передачей в сервис.
    const parsedRoomId = Number.parseInt(roomId, 10);
    const parsedLimit = Number.parseInt(limit || String(DEFAULT_MESSAGE_LIMIT), 10);
    const parsedOffset = Number.parseInt(offset || String(DEFAULT_MESSAGE_OFFSET), 10);

    return this.chatService.getMessages(parsedRoomId, parsedLimit, parsedOffset);
  }

  // Active users отдаются отдельно, чтобы UI мог синхронизироваться и по HTTP, и по WS.
  @UseGuards(AuthGuard)
  @Get('rooms/:roomId/active-users')
  async getActiveUsers(@Param('roomId') roomId: string) {
    const parsedRoomId = Number.parseInt(roomId, 10);
    return this.chatService.getActiveUsers(parsedRoomId);
  }

  // REST-удаление сообщения дублирует websocket-возможность и тоже проверяет владельца.
  @UseGuards(AuthGuard)
  @Delete('messages/:messageId')
  async deleteMessage(
    @Param('messageId') messageId: string,
    @Req() req: { user: AuthTokenPayload },
  ) {
    const parsedMessageId = Number.parseInt(messageId, 10);
    const result = await this.chatService.deleteMessage(parsedMessageId, req.user.userId);

    if (result === 'not_found') {
      throw new NotFoundException('Message not found');
    }

    if (result === 'forbidden') {
      throw new ForbiddenException('You can delete only your own messages');
    }

    return { success: true };
  }
}
