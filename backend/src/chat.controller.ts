import { Controller, Get, Post, Body, Param, Headers, Query } from '@nestjs/common';
import { MessageService, MessageWithUser } from './chat/message.service';
import { RoomService } from './chat/room.service';
import { CreateRoomDto } from './dto/create-room.dto';
import * as jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecret';

interface JwtPayload {
  userId: number;
  username: string;
}

@Controller('chat')
export class ChatController {
  constructor(
    private messageService: MessageService,
    private roomService: RoomService,
  ) {}

  @Get('rooms')
  async getRooms() {
    return this.roomService.getRooms();
  }

  @Post('rooms')
  async createRoom(@Body() createRoomDto: CreateRoomDto, @Headers('authorization') auth: string) {
    let userId = 1;
    if (auth) {
      try {
        const token = auth.replace('Bearer ', '');
        const decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
        userId = decoded.userId;
      } catch {
        // silently ignores invalid tokens
      }
    }
    return this.roomService.createRoom(createRoomDto.name, createRoomDto.description);
  }

  @Get('rooms/:roomId/messages')
  async getMessages(
    @Param('roomId') roomId: string, 
    @Query('page') page?: string, 
    @Query('limit') limit?: string
  ): Promise<MessageWithUser[]> {
    const pageNum = page ? parseInt(page) : 1;
    const limitNum = limit ? parseInt(limit) : 50;
    return this.messageService.getMessages(parseInt(roomId), pageNum, limitNum);
  }
}
