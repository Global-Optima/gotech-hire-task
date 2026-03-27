import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Message } from '../entities/message.entity';
import { Room } from '../entities/room.entity';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { MessagesService } from './messages.service';
import { RoomsService } from './rooms.service';

@Module({
  imports: [AuthModule, TypeOrmModule.forFeature([Room, Message])],
  controllers: [ChatController],
  providers: [RoomsService, MessagesService, ChatGateway],
})
export class ChatModule {}
