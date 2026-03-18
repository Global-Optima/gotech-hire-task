import { Controller, Get, Post, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateRoomDto } from './dto/send-message.dto';
import { JwtAuthGuard } from '../auth/auth.guard';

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
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.chatService.getMessages(
      parseInt(roomId, 10),
      limit ? parseInt(limit, 10) : undefined,
      offset ? parseInt(offset, 10) : undefined,
    );
  }
}
