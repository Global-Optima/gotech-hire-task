import { Controller, Get, Post, Delete, Body, Param, Query, UseGuards, ParseIntPipe } from '@nestjs/common';
import { ChatService } from './chat.service';
import { CreateRoomDto } from './dto/send-message.dto';
import { JwtAuthGuard } from '../auth/auth.guard';
import { GetMessagesDto } from './dto/get-messages.dto';
import { CurrentUser } from '../auth/current-user.decorator'; 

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
    @Param('roomId', ParseIntPipe) roomId: number,
    @Query() query: GetMessagesDto,
  ) {
    return this.chatService.getMessages(
      roomId, 
      query.limit,
      query.beforeId, 
    );
  }

  @Delete('messages/:messageId')
  async deleteMessage(
    @Param('messageId', ParseIntPipe) messageId: number, 
    @CurrentUser() user: { userId: number; username: string }, 
  ) {
    return this.chatService.deleteMessage(messageId, user.userId);
  }
}