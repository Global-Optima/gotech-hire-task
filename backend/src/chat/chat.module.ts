import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Message } from '../entities/message.entity';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { MessageService } from './message.service';
import { RoomService } from './room.service';

@Module({
  imports: [TypeOrmModule.forFeature([Room, Message, User]), AuthModule],
  controllers: [ChatController],
  providers: [RoomService, MessageService, ChatGateway],
})
export class ChatModule {}
