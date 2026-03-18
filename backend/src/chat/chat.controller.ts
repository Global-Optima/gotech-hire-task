import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../common/guards/auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { GetMessagesQueryDto } from './dto/get-messages-query.dto';
import { MessageService } from './message.service';
import { RoomService } from './room.service';
import { PaginatedMessagesResponse } from './types/paginated-messages-response.interface';

@UseGuards(AuthGuard)
@Controller('chat')
export class ChatController {
  constructor(
    private readonly roomService: RoomService,
    private readonly messageService: MessageService,
  ) {}

  @Get('rooms')
  getRooms() {
    return this.roomService.getRooms();
  }

  @Post('rooms')
  createRoom(@Body() room: CreateRoomDto) {
    return this.roomService.createRoom(room);
  }

  @Get('rooms/:roomId/messages')
  getMessages(
    @Param('roomId', ParseIntPipe) roomId: number,
    @Query() query: GetMessagesQueryDto,
  ): Promise<PaginatedMessagesResponse> {
    return this.messageService.getMessages(roomId, query);
  }
}
