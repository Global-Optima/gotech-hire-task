import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { Room } from './entities/room.entity';
import { Message } from './entities/message.entity';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { UsersModule } from './users/users.module';
import { LoggerMiddleware } from './logger.middleware';

// Корневой модуль приложения собирает общую БД-конфигурацию и feature-модули.
@Module({
  imports: [
    TypeOrmModule.forRoot({
      // Подключение к Postgres берется из env, с локальными fallback-значениями для dev-сценария.
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: 5432,
      username: 'postgres',
      password: 'postgres',
      database: 'chatdb',
      entities: [User, Room, Message],
      synchronize: true, // never use in production
    }),
    AuthModule,
    ChatModule,
    UsersModule,
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware).forRoutes('*');
  }
}
