import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { MessagePageQueryDto } from './dto/message-page-query.dto';
import { MessagesService } from './messages.service';
import { RoomsService } from './rooms.service';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(
    private readonly roomsService: RoomsService,
    private readonly messagesService: MessagesService,
  ) {}

  @Get('rooms')
  getRooms() {
    return this.roomsService.getRooms();
  }

  @Post('rooms')
  createRoom(@Body() body: CreateRoomDto) {
    return this.roomsService.createRoom(body.name, body.description);
  }

  @Get('rooms/:roomId/messages')
  async getMessages(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Query() query: MessagePageQueryDto,
  ) {
    await this.roomsService.ensureRoomExists(roomId);
    return this.messagesService.getMessages(roomId, query.page, query.limit, query.beforeId);
  }
}
