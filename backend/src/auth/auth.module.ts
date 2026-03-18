import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../entities/user.entity';
import { AuthService } from './auth.service';
import { UserService } from './user.service';
import { JwtService } from './jwt.service';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [],
  providers: [AuthService, UserService, JwtService],
  exports: [AuthService, UserService, JwtService],
})
export class AuthModule {}
