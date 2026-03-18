import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateRoomDto } from './dto/send-message.dto';
import { JwtAuthGuard } from '../auth/auth.guard';
import { GetMessagesDto } from './dto/get-messages.dto';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private chatService: ChatService) {}

  @Get('rooms')
  async getRooms(): Promise<{ id: number; name: string; description: string; createdAt: Date }[]> {
    return this.chatService.getRooms();
  }

  @Post('rooms')
  async createRoom(@Body() dto: CreateRoomDto) {
    return this.chatService.createRoom(dto.name, dto.description);
  }

  @Get('rooms/:roomId/messages')
  async getMessages(
    @Param('roomId') roomId: string,
    @Query() query: GetMessagesDto, // Используем наше новое DTO
  ) {
    return this.chatService.getMessages(
      parseInt(roomId, 10),
      query.limit,
      query.beforeId,
    );
  }
}
