import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatController } from '../chat.controller';
import { ChatGateway } from '../chat.gateway';
import { MessageService } from './message.service';
import { RoomService } from './room.service';
import { AuthModule } from '../auth/auth.module';
import { Message } from '../entities/message.entity';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Message, Room, User]),
    AuthModule,
  ],
  controllers: [ChatController],
  providers: [MessageService, RoomService, ChatGateway],
  exports: [MessageService, RoomService],
})
export class ChatModule {}
